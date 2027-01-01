import { describe, expect, it } from 'vitest';
import { collectionOf, speciesAt } from '../core/collecting';
import { DIRECTIONS, type Direction, type GearKind, type Place } from '../core/place';
import { createInitialState, step } from '../core/simulation';
import type { GameState, PlayerCommand } from '../core/state';
import { BALANCING } from './balancing';
import { SPECIES, WATERS, waterOf, type Habitat, type SpeciesCard } from './species';
import { catchFrames } from './tilesets/z4kids';
import { MAPS, PLACES, START } from './world';
import { explore } from './world/journey';
import { center, shoresOf, type Journey } from './world/solver';

const everything = explore();
const others = [...everything.gear].filter((kind): kind is GearKind => kind !== 'sword' && kind !== 'rod');
/** Right after the feast, with nothing but the sword and what villagers give. */
const early = explore({ ignored: others });
const species: readonly SpeciesCard[] = SPECIES;
const waters = Object.keys(WATERS) as Habitat[];
const livingIn = (water: Habitat): SpeciesCard[] => species.filter(({ habitats }) => habitats.includes(water));

const scenes = Object.entries(PLACES).flatMap(([id, place]) =>
  (place?.catches ?? []).flatMap((table, index) => (place ? [{ id, place, index, table, scene: MAPS[id]?.scenes[index]?.id ?? '' }] : [])),
);

/** Casts for real from every shore until the line is in the water. */
function canFish({ id, place, index }: { id: string; place: Place; index: number }, { reached }: Journey): boolean {
  const command: PlayerCommand = { moveX: 0, moveY: 0, use: 'item' };
  return shoresOf(place, index, reached.get(id) ?? new Set()).some(({ tile, facing }) => {
    const config = { ...BALANCING, places: PLACES, start: { place: id, position: center(place, tile), facing } };
    const state = createInitialState(config);
    const gear = { ...state.gear, owned: [...state.gear.owned, 'rod' as const], item: 'rod' as const };
    return step({ ...state, gear, monsters: [] }, command, config, 1 / 60).events.some(({ type }) => type === 'rod-cast');
  });
}

describe('Waters', () => {
  it.each(waters)('%s has a few species, one of them nowhere else', (water) => {
    const living = livingIn(water);
    expect(living.length).toBeGreaterThanOrEqual(3);
    expect(living.length).toBeLessThanOrEqual(5);
    expect(living.some(({ habitats }) => habitats.length === 1)).toBe(true);
  });

  it('bite in every scene with a shore, and only there', () => {
    const wrong = scenes.filter(({ place, id, index, table }) => {
      const hasShore = shoresOf(place, index, everything.reached.get(id) ?? new Set()).length > 0;
      return hasShore !== table.length > 0;
    });
    expect(wrong.map(({ scene }) => scene)).toEqual([]);
  });

  it.each(scenes.filter(({ table }) => table.length > 0))('$scene: the line gets into the water', (scene) => {
    expect(waterOf(scene.scene)).toBeDefined();
    expect(canFish(scene, everything)).toBe(true);
  });
});

describe('The pond in the meadows', () => {
  const place = PLACES.overworld;
  /** The float after a cast from this tile of the overworld. */
  const castFrom = (column: number, row: number, facing: Direction) => {
    if (!place) throw new Error('There is no overworld.');
    const config = { ...BALANCING, places: PLACES, start: { place: 'overworld', position: center(place, [column, row]), facing } };
    const state = createInitialState(config);
    const gear = { ...state.gear, item: 'rod' as const };
    const { fishing } = step({ ...state, gear, monsters: [] }, { moveX: 0, moveY: 0, use: 'item' }, config, 1 / 60).state;
    return fishing && { fishing, species: speciesAt(place, state.scene, fishing).map(({ id }) => id) };
  };
  const idsOf = (water: Habitat): string[] => livingIn(water).map(({ id }) => id);

  it('can be fished from the pier to every side, and is a lake', () => {
    const casts = [68, 69].flatMap((column) => [81, 82].flatMap((row) => (['left', 'right', 'down'] as const).map((facing) => ({ column, row, facing }))))
      // Finn stands there.
      .filter(({ column, row }) => column !== 69 || row !== 82);
    for (const { column, row, facing } of casts) {
      expect(castFrom(column, row, facing)?.species, [column, row, facing].join(' ')).toEqual(idsOf('lake'));
    }
  });

  it('has the line of everybody who fishes in the water', () => {
    const anglers = Object.entries(MAPS).flatMap(([id, map]) =>
      (map?.figures ?? []).flatMap(({ person, column, row, facing, stays, casts }) =>
        casts === undefined ? [] : [{ id, person, stays, column: column + DIRECTIONS[facing].x * casts, row: row + DIRECTIONS[facing].y * casts }],
      ),
    );
    expect(anglers.map(({ person }) => person).sort()).toEqual(['finn', 'ole']);
    for (const { id, person, stays, column, row } of anglers) {
      expect(stays, person).toBe(true);
      expect(PLACES[id]?.water[row]?.[column], person).toBe(true);
    }
  });

  it('leaves the river beside it to the fish of the river', () => {
    expect(castFrom(57, 77, 'left')?.species).toEqual(idsOf('river'));
  });
});

describe('Collection', () => {
  it('has every species and every picture once', () => {
    expect(new Set(species.map(({ id }) => id)).size).toBe(species.length);
    expect(new Set(SPECIES.map(({ id }) => catchFrames(id).picture)).size).toBe(species.length);
  });

  it('can be completed', () => {
    const found = new Set(scenes.filter((scene) => canFish(scene, everything)).flatMap(({ table }) => table.map(({ id }) => id)));
    expect([...found].sort()).toEqual(species.map(({ id }) => id).sort());
  });

  it('starts in three waters that take no other gear', () => {
    const open = scenes.filter((scene) => scene.table.length > 0 && canFish(scene, early)).map(({ scene }) => waterOf(scene));
    expect(open).toEqual(expect.arrayContaining(['river', 'lake', 'sea']));
  });
});

describe('Rod', () => {
  const people = Object.entries(PLACES).flatMap(([id, place]) => (place?.villagers ?? []).map((villager) => ({ id, place, villager })));
  const givers = people.filter(({ villager: { quest } }) => quest?.reward.kind === 'gear' && quest.reward.gear === 'rod');
  const buyers = people.filter(({ villager: { trade } }) => trade && collectionOf(trade) === 'fish');

  const talkTo = (who: (typeof people)[number], prepare: (state: GameState) => GameState) => {
    const { x, y } = who.villager.position;
    const config = { ...BALANCING, places: PLACES, start: { ...START, place: who.id, position: { x, y: y - 16 }, facing: 'down' as const } };
    let state = prepare(createInitialState(config));
    const parts = new Set<string>();
    for (let i = 0; i < 400; i++) {
      const isPressed = i % 40 === 0 && i < 200;
      state = step(state, { moveX: 0, moveY: 0, ...(isPressed && { use: 'weapon' }) }, config, 1 / 60).state;
      if (state.talk) parts.add(state.talk.part);
    }
    return { state, parts };
  };

  it('is there right after the feast, without any other gear', () => {
    expect([...early.gear].sort()).toEqual(['rod', 'sword']);
  });

  it('opens nothing, so nobody needs it to go on', () => {
    const without = explore({ ignored: ['rod'] });
    expect(without.gear.has('rod')).toBe(false);
    expect([...without.gear].sort()).toEqual([...everything.gear].filter((kind) => kind !== 'rod').sort());
    expect(without.deeds).toEqual(everything.deeds);
    expect(without.goods).toEqual(everything.goods);
    expect(without.reached).toEqual(everything.reached);
  });

  it('comes from one person and one other buys the catch, both always awake', () => {
    expect(givers).toHaveLength(1);
    expect(buyers).toHaveLength(1);
    [...givers, ...buyers].forEach(({ villager }) => {
      expect(villager.stone ?? villager.stays).toBeUndefined();
    });
  });

  it('leads to a buyer that can be reached at once', () => {
    buyers.forEach(({ id, place, villager: { position } }) => {
      const [column, row] = [Math.floor(position.x / 16), Math.floor(position.y / 16)];
      expect(place).toBeDefined();
      expect([-1, 1].some((side) => early.reached.get(id)?.has(`${String(column + side)},${String(row)}`))).toBe(true);
    });
  });

  it('is followed by a present that is worth something even in full health', () => {
    const [buyer] = buyers;
    if (!buyer) throw new Error('Nobody buys.');
    const { state, parts } = talkTo(buyer, (start) => ({ ...start, catches: species.map(({ id }) => id) }));
    expect(parts.has('present')).toBe(true);
    expect(state.player.health).toBe(state.player.maxHealth);
    expect(state.deeds).toContain('angler');
    expect(state.score).toBeGreaterThanOrEqual(30);
  });

  it('is given for the lost float, and the catch is sold once', () => {
    const [giver, buyer] = [givers[0], buyers[0]];
    if (!giver || !buyer) throw new Error('Nobody fishes.');
    const given = talkTo(giver, (state) => ({ ...state, bag: { float: 1 } }));
    expect(given.state.gear).toMatchObject({ item: 'rod' });
    const sold = talkTo(buyer, (state) => ({ ...state, catches: ['trout', 'pike'], basket: { trout: 2, pike: 1 } }));
    const { common, rare } = BALANCING.collecting.prices;
    expect(sold.parts.has('sale')).toBe(true);
    expect(sold.state).toMatchObject({ score: 2 * common + rare, basket: {}, catches: ['trout', 'pike'] });
  });
});
