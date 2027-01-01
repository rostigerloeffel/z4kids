import { describe, expect, it } from 'vitest';
import { collectionOf } from '../core/collecting';
import type { GearKind, Place } from '../core/place';
import { restoreGame, toSavedGame } from '../core/save';
import { createInitialState, step } from '../core/simulation';
import type { GameState } from '../core/state';
import { BALANCING } from './balancing';
import { INSECTS, insectOf, insectsIn, LANDSCAPES, landscapeOf, type InsectCard, type Landscape } from './insects';
import { SPECIES } from './species';
import { catchFrames, insectFrames, LANDSCAPE_FRAMES } from './tilesets/z4kids';
import { MAPS, PLACES, spotInScene, START } from './world';
import { explore } from './world/journey';
import { groundOf, key, tileOf, type Journey } from './world/solver';

const everything = explore();
const others = [...everything.gear].filter((kind): kind is GearKind => kind !== 'sword' && kind !== 'net');
/** Right after the feast, with nothing but the sword and what villagers give. */
const early = explore({ ignored: others });
const insects: readonly InsectCard[] = INSECTS;
const landscapes = Object.keys(LANDSCAPES) as Landscape[];
const livingIn = (landscape: Landscape): InsectCard[] => insects.filter(({ habitats }) => habitats.includes(landscape));

const scenes = Object.entries(PLACES).flatMap(([id, place]) =>
  (place?.insects ?? []).flatMap((table, index) => (place ? [{ id, place, index, table, scene: MAPS[id]?.scenes[index]?.id ?? '' }] : [])),
);
const inhabited = scenes.filter(({ table }) => table.length > 0);
const OUTSIDE = ['overworld', 'desert', 'autumn'];
const reachedIn = ({ id, place, index }: { id: string; place: Place; index: number }, { reached }: Journey): Set<string> =>
  new Set(groundOf(place, index, reached.get(id) ?? new Set()).map(key));

describe('Landscapes', () => {
  it.each(landscapes)('%s has a few insects, one of them nowhere else', (landscape) => {
    const living = livingIn(landscape);
    expect(living.length).toBeGreaterThanOrEqual(3);
    expect(living.length).toBeLessThanOrEqual(5);
    expect(living.some(({ habitats }) => habitats.length === 1)).toBe(true);
    // Something that never flees, so that nobody goes away with an empty net.
    expect(living.some(({ rarity }) => rarity === 'common')).toBe(true);
  });

  it('cover every scene outside except in the snow', () => {
    const empty = scenes.filter(({ id, table }) => OUTSIDE.includes(id) && table.length === 0);
    expect(empty.map(({ scene }) => scene)).toEqual([]);
    expect(inhabited.filter(({ id }) => id === 'snow')).toEqual([]);
  });

  it('leave out every room with a boss and every dark one', () => {
    const wrong = inhabited.filter(({ place, index }) => {
      const area = place.scenes[index];
      const hasBoss = place.monsters.some(
        ({ deed, position: { x, y } }) => deed !== undefined && area && x >= area.x && x < area.x + area.width && y >= area.y && y < area.y + area.height,
      );
      return hasBoss || place.dark.includes(index);
    });
    expect(wrong.map(({ scene }) => scene)).toEqual([]);
  });

  it.each(inhabited)('$scene: two to four insects are there at once, where the player gets to', (where) => {
    const { place, scene, index, table } = where;
    const spot = spotInScene(scene);
    if (!spot) throw new Error(`Nobody can stand in "${scene}".`);
    const config = { ...BALANCING, places: PLACES, start: spot };
    const state = createInitialState(config);
    const swarm = step({ ...state, monsters: [] }, { moveX: 0, moveY: 0 }, config, 1 / 60).state.swarm;
    const reached = reachedIn(where, everything);
    expect(swarm?.scene).toBe(index);
    expect(swarm?.insects.length).toBeGreaterThanOrEqual(2);
    expect(swarm?.insects.length).toBeLessThanOrEqual(4);
    for (const insect of swarm?.insects ?? []) {
      expect(table).toContain(insect.species);
      expect(reached.has(key(tileOf(place, insect)))).toBe(true);
    }
  });

  it.each(inhabited)('$scene has something to sit on', (where) => {
    const { place } = where;
    const reached = reachedIn(where, everything);
    const plants = place.breakables.flatMap(({ kind, position }) => (kind === 'bush' || kind === 'grass' ? [position] : []));
    const seats = [...place.perches, ...plants].filter((seat) => reached.has(key(tileOf(place, seat))));
    expect(seats.length).toBeGreaterThanOrEqual(4);
  });

  it('only offer seats on open ground', () => {
    const wrong = Object.entries(PLACES).flatMap(([id, place]) =>
      (place?.perches ?? []).flatMap((perch) => {
        if (!place) return [];
        const [column, row] = tileOf(place, perch);
        return place.solid[row]?.[column] === false && place.water[row]?.[column] !== true ? [] : [`${id} ${key([column, row])}`];
      }),
    );
    expect(wrong).toEqual([]);
  });
});

describe('Collection of insects', () => {
  it('has every insect and every picture once, apart from the fish', () => {
    const all = [...SPECIES, ...INSECTS];
    expect(new Set(all.map(({ id }) => id)).size).toBe(all.length);
    expect(new Set(all.flatMap(({ id }) => Object.values(catchFrames(id)))).size).toBe(2 * all.length);
    expect(new Set(INSECTS.flatMap(({ id }) => [insectFrames(id).rest, ...insectFrames(id).wings])).size).toBe(3 * INSECTS.length);
    expect(new Set(Object.values(LANDSCAPE_FRAMES)).size).toBe(landscapes.length);
  });

  it('can be completed', () => {
    const found = new Set(inhabited.filter((where) => reachedIn(where, everything).size > 20).flatMap(({ table }) => table.map(({ id }) => id)));
    expect([...found].sort()).toEqual(insects.map(({ id }) => id).sort());
  });

  it.each(insects)('$id ends up in the net, in the book and in the basket', (species) => {
    const where = inhabited.find(({ table }) => table.some(({ id }) => id === species.id));
    const spot = where && spotInScene(where.scene);
    if (!spot) throw new Error(`"${species.id}" lives nowhere.`);
    const config = { ...BALANCING, places: PLACES, start: spot };
    const initial = createInitialState(config);
    const { x, y } = initial.player;
    const insect = { id: 999, species, scene: where.index, x: x + 12, y, facing: 'left', phase: 'rest', remaining: 9 } as const;
    let state: GameState = {
      ...initial,
      monsters: [],
      player: { ...initial.player, facing: 'right' },
      gear: { owned: ['sword', 'net'], weapon: 'sword', item: 'net' },
      swarm: { scene: where.index, size: 1, insects: [insect], arrival: 9 },
    };
    for (let i = 0; i < 60; i++) state = step(state, { moveX: 0, moveY: 0, ...(i === 0 && { use: 'item' }) }, config, 1 / 60).state;
    expect(state).toMatchObject({ catches: [species.id], basket: { [species.id]: 1 } });
    // Fish and insects share the basket, and a saved game keeps both.
    const mixed = { ...state, catches: ['trout', species.id], basket: { trout: 2, [species.id]: 1 } };
    const saved = JSON.parse(JSON.stringify(toSavedGame(mixed, config))) as ReturnType<typeof toSavedGame>;
    expect(restoreGame(saved, config)).toMatchObject({ catches: mixed.catches, basket: mixed.basket });
  });

  it('starts in three landscapes that take no other gear', () => {
    const open = inhabited.filter((where) => reachedIn(where, early).size > 20).map(({ scene }) => landscapeOf(scene));
    expect(open).toEqual(expect.arrayContaining(['meadow', 'forest', 'shore']));
  });

  it('knows its insects by name and no fish', () => {
    expect(insectOf('ladybird')?.name).toBe('Marienkäfer');
    expect(insectOf('trout')).toBeUndefined();
    expect(insectsIn('glacier')).toEqual([]);
  });
});

describe('Net', () => {
  const people = Object.entries(PLACES).flatMap(([id, place]) => (place?.villagers ?? []).map((villager) => ({ id, villager })));
  const givers = people.filter(({ villager: { quest } }) => quest?.reward.kind === 'gear' && quest.reward.gear === 'net');
  const buyers = people.filter(({ villager: { trade } }) => trade && collectionOf(trade) === 'insects');
  const fishers = people.filter(({ villager: { trade } }) => trade && collectionOf(trade) === 'fish');
  const allFish = SPECIES.map(({ id }) => id);
  const allInsects = INSECTS.map(({ id }) => id);

  const talkTo = (who: (typeof people)[number] | undefined, prepare: (state: GameState) => GameState) => {
    if (!who) throw new Error('Nobody is there.');
    const { x, y } = who.villager.position;
    const config = { ...BALANCING, places: PLACES, start: { ...START, place: who.id, position: { x, y: y - 16 }, facing: 'down' as const } };
    let state = prepare(createInitialState(config));
    const parts: string[] = [];
    for (let i = 0; i < 600; i++) {
      const before = state.talk?.part;
      state = step(state, { moveX: 0, moveY: 0, ...(i % 40 === 0 && { use: 'weapon' }) }, config, 1 / 60).state;
      if (state.talk && state.talk.part !== before) parts.push(state.talk.part);
    }
    return { state, parts };
  };

  it('is there right after the feast, without any other gear', () => {
    expect([...early.gear].sort()).toEqual(['net', 'sword']);
  });

  it('comes from somebody always awake who also wants the insects, and not from the fishermen', () => {
    expect(givers).toHaveLength(1);
    expect(buyers).toHaveLength(1);
    [...givers, ...buyers].forEach(({ villager }) => {
      expect(villager.stone ?? villager.stays).toBeUndefined();
      expect(['finn', 'ole']).not.toContain(villager.id);
    });
  });

  it('is asked for with something that can be seen from there, also on a narrow phone', () => {
    givers.forEach(({ id, villager: { position, quest } }) => {
      const wanted = PLACES[id]?.goods.filter(({ kind }) => kind === quest?.kind) ?? [];
      expect(wanted).toHaveLength(quest?.amount ?? 0);
      wanted.forEach(({ position: { x, y } }) => {
        expect(Math.abs(x - position.x)).toBeLessThanOrEqual(5 * 16);
        expect(Math.abs(y - position.y)).toBeLessThanOrEqual(6 * 16);
      });
    });
  });

  it('is given for the lost pencil', () => {
    const { state } = talkTo(givers[0], (start) => ({ ...start, bag: { pencil: 1 } }));
    expect(state.gear).toMatchObject({ item: 'net' });
  });

  it.each([
    { who: 'the one for insects', buyer: buyers[0], left: { trout: 2 }, coins: BALANCING.collecting.prices.common },
    { who: 'the fisherman', buyer: fishers[0], left: { ladybird: 1 }, coins: 2 * BALANCING.collecting.prices.common },
  ])('$who buys nothing of the other collection', ({ buyer, left, coins }) => {
    const basket = { trout: 2, ladybird: 1 };
    const { state } = talkTo(buyer, (start) => ({ ...start, catches: Object.keys(basket), basket }));
    expect(state).toMatchObject({ basket: left, catches: Object.keys(basket) });
    expect(state.basket).toEqual(left);
    expect(state.score).toBe(coins);
  });

  it.each([
    { who: 'the one for insects', buyer: buyers[0], own: allInsects, other: allFish, deed: 'insect-friend' },
    { who: 'the fisherman', buyer: fishers[0], own: allFish, other: allInsects, deed: 'angler' },
  ])('$who gives a present once, for the own collection alone', ({ buyer, own, other, deed }) => {
    // From a saved game that knows nothing of the other collection.
    const { state, parts } = talkTo(buyer, (start) => {
      const config = { ...BALANCING, places: PLACES, start: START };
      const saved = JSON.parse(JSON.stringify(toSavedGame({ ...start, catches: own }, config))) as ReturnType<typeof toSavedGame>;
      const { catches, basket } = restoreGame(saved, config);
      return { ...start, catches, basket };
    });
    expect(parts.filter((part) => part === 'present')).toHaveLength(1);
    expect(state.deeds).toContain(deed);
    expect(state.score).toBeGreaterThanOrEqual(30);
    const wrong = talkTo(buyer, (start) => ({ ...start, catches: other }));
    expect(wrong.parts).not.toContain('present');
    expect(wrong.state.deeds).not.toContain(deed);
  });
});
