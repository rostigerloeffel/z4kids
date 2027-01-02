import { describe, expect, it } from 'vitest';
import { STAFFS } from '../../core/gear';
import { chestTiles, sceneAt, type GearKind, type MonsterKind } from '../../core/place';
import { BALANCING } from '../balancing';
import { isCave } from '../tilesets';
import { CAVE_SHEETS } from '../tilesets/z4kids';
import { createInitialState, step } from '../../core/simulation';
import { DUNGEONS } from './dungeons';
import { MAPS, PLACES } from './index';
import { explore } from './journey';
import { center, floodWithHook, hopsOf, key, solve, tileOf } from './solver';

const places = Object.entries(PLACES).flatMap(([id, place]) => (place ? [{ id, place }] : []));
const scenes = Object.values(MAPS).flatMap((map) =>
  map ? map.scenes.map((scene) => ({ map, ...scene })) : [],
);

const everything = explore();
const OUTSIDE = ['overworld', 'snow', 'desert', 'autumn'];

describe('World', () => {
  it('has at least 50 scenes', () => {
    expect(scenes.length).toBeGreaterThanOrEqual(50);
  });
});

describe('Dungeons', () => {
  const dungeons = places
    .filter(({ id, place }) => place.gates.length > 0 || id in DUNGEONS)
    .flatMap(({ id, place }) => {
      // The first door to the outside is the way on which the place is found.
      const door = place.doors[0];
      if (!door) return [];
      const { x, y, width, height } = door.trigger;
      const isInside = door.direction === 'down';
      const entry = tileOf(place, { x: x + width / 2 - 1, y: isInside ? y - 1 : y + height + 1 });
      // Whatever the world holds elsewhere may be brought along. What lies here has to be found here.
      const own = place.chests.flatMap(({ content }) => (content.kind === 'gear' ? [content.gear] : []));
      return [{ id, place, entry, brought: [...everything.gear].filter((kind) => !own.includes(kind)) }];
    });
  const isStaff = (kind: GearKind): boolean => STAFFS.some((staff) => staff === kind);

  it.each(dungeons)('$id can be solved completely in every order', ({ place, entry, brought }) => {
    solve(place, [entry], brought, [], everything).forEach(({ lost }) => {
      expect(lost).toEqual([]);
    });
  });

  // Fire belongs to the story and comes before the other two.
  const isBonus = (kind: GearKind): boolean => isStaff(kind) && kind !== 'fire';

  it('every staff can be found with no other than fire', () => {
    const found = dungeons.flatMap(({ place, entry, brought }) => {
      const endings = solve(place, [entry], brought.filter((kind) => !isBonus(kind)), [], everything);
      return STAFFS.filter((staff) => !(staff === 'fire' && brought.includes(staff)) && endings.every(({ gear }) => gear.has(staff)));
    });
    expect(found.sort()).toEqual([...STAFFS].sort());
  });

  it('without ice and earth only bonus treasure stays out of reach, never a key', () => {
    const needed = dungeons.flatMap(({ id, place, entry, brought }) =>
      solve(place, [entry], brought.filter((kind) => !isBonus(kind)), [], everything).flatMap(({ lost }) => {
        const keys = place.chests
          .filter(({ content }) => content.kind === 'key')
          .map(({ position }) => `Chest ${key(tileOf(place, position))}`);
        return lost.filter((name) => keys.includes(name) || name.startsWith('Goods')).map((name) => `${id}: ${name}`);
      }),
    );
    expect(needed).toEqual([]);
  });

  // Gear itself may wait for a deed only, somebody has to hand out the first piece.
  it('treasure outside takes some gear, and all gear together reaches all of it', () => {
    const outside = places
      .filter(({ id }) => OUTSIDE.includes(id))
      .flatMap(({ id, place }) => {
        const start = place.doors[0];
        if (!start) return [];
        const { x, y, width, height } = start.trigger;
        const entry = tileOf(place, { x: x + width / 2 - 1, y: y + height + 1 });
        const treasure = place.chests.filter(({ content }) => content.kind !== 'gear');
        const names = treasure.map((chest) => `Chest ${chestTiles(chest, place.tileSize).map((tile) => key(tileOf(place, tile))).join(' ')}`);
        const chests = (gear: readonly GearKind[]): string[] =>
          solve(place, [entry], gear, gear.length > 0 ? [] : [...everything.gear], gear.length > 0 ? everything : undefined).flatMap(({ lost }) => lost.filter((name) => names.includes(name)));
        return [{ id, without: chests([]), all: names, withAll: chests([...everything.gear]) }];
      });
    outside.forEach(({ without, all, withAll }) => {
      expect(all.length).toBeGreaterThan(0);
      expect(without).toEqual(all);
      expect(withAll).toEqual([]);
    });
  });

  it.each(places.filter(({ place }) => place.posts.length > 0))(
    '$id: the hook leads back from everywhere it leads to',
    ({ id, place }) => {
      const reached = everything.reached.get(id) ?? new Set<string>();
      const landings = hopsOf(place).filter(({ landing }) => reached.has(key(landing)));
      expect(landings.length).toBeGreaterThan(0);
      const stuck = landings.filter(({ landing }) => {
        // Gates that were open on the way there still are.
        const back = floodWithHook(place, [landing], (tile) => reached.has(key(tile)));
        return !place.doors.filter(({ stairs }) => !stairs).some(({ trigger }) =>
          [...back].some((tile) => {
            const [column = 0, row = 0] = tile.split(',').map(Number);
            const { x, y } = center(place, [column, row]);
            const half = place.tileSize / 2;
            return x > trigger.x && x < trigger.x + trigger.width && Math.abs(y - trigger.y) <= half + trigger.height;
          }),
        );
      });
      expect(stuck.map(({ landing }) => landing)).toEqual([]);
    },
  );

  it.each(places.filter(({ place }) => place.posts.length > 0))('$id: the hook only pulls onto firm ground', ({ place }) => {
    const isFloor = ([column, row]: readonly [number, number]): boolean => place.solid[row]?.[column] === false;
    const isLow = ([column, row]: readonly [number, number]): boolean => place.low[row]?.[column] === true;
    const wet = hopsOf(place).filter(({ landing, way }) => {
      // The hook flies over water and chasms, so this is the nearest spot to throw it from.
      const from = way.find((tile) => !isLow(tile));
      return from && isFloor(from) && isLow(landing);
    });
    expect(wet.map(({ landing }) => landing)).toEqual([]);
  });

  it.each(places.filter(({ place }) => place.posts.length > 0))('$id: there is room to land and walk on in front of a post', ({ place }) => {
    const isFirm = ([column, row]: readonly [number, number]): boolean =>
      place.solid[row]?.[column] === false && place.low[row]?.[column] !== true;
    const isGap = ([column, row]: readonly [number, number]): boolean => place.low[row]?.[column] === true;
    const cramped = hopsOf(place)
      .filter(({ landing, way }) => isFirm(landing) && way.some(isGap) && way.slice(way.findIndex(isGap)).some(isFirm))
      // One of the four squares of two by two tiles around the landing has to be free.
      .filter(({ landing: [column, row] }) =>
        ![[-1, -1], [-1, 0], [0, -1], [0, 0]].some(([left = 0, top = 0]) =>
          [[0, 0], [1, 0], [0, 1], [1, 1]].every(([x = 0, y = 0]) => isFirm([column + left + x, row + top + y])),
        ),
      );
    expect(cramped.map(({ landing }) => landing)).toEqual([]);
  });

  it('have rooms that all differ in shape', () => {
    const shapes = scenes
      .filter(({ map }) => isCave(map.sheet))
      .map(({ map, id, area }) => ({
        id,
        shape: map.solid
          .slice(area.row, area.row + 14)
          .map((line) =>
            line
              .slice(area.column, area.column + area.columns)
              .map((isSolid) => (isSolid ? '#' : '.'))
              .join(''),
          )
          .join('/'),
      }));
    const copies = shapes.filter(({ id, shape }) =>
      shapes.some((other) => other.id !== id && other.shape === shape),
    );
    expect(copies.map(({ id }) => id)).toEqual([]);
  });

  it.each(dungeons)('$id has as many keys as key doors', ({ place }) => {
    const keys =
      place.chests.filter(({ content }) => content.kind === 'key').length +
      place.goods.filter(({ kind }) => kind === 'key').length;
    expect(keys).toBe(place.gates.filter(({ opens }) => opens.by === 'key').length);
  });

  it.each(dungeons.filter(({ place }) => place.gates.length > 0))('$id: rooms with a combat gate have monsters', ({ id }) => {
    const map = MAPS[id];
    map?.gates
      .filter(({ lock }) => lock === 'monsters')
      .forEach(({ tiles }) => {
        const [column = 0, row = 0] = tiles[0] ?? [];
        const area = map.scenes.find(
          ({ area: a }) =>
            column >= a.column && column < a.column + a.columns && row >= a.row && row < a.row + a.rows,
        )?.area;
        const count = map.monsters.filter(
          ({ tile: [x, y] }) =>
            area &&
            x >= area.column &&
            x < area.column + area.columns &&
            y >= area.row &&
            y < area.row + area.rows,
        ).length;
        expect(count).toBeGreaterThan(1);
      });
  });
});

describe('Monsters', () => {
  const HABITATS: Readonly<Record<MonsterKind, readonly string[]>> = {
    slime: ['overworld', 'autumn', 'roots'],
    log: ['overworld', 'autumn', 'snow'],
    crab: ['overworld', 'desert', 'grotto'],
    // The witch has brought some stones of her own.
    stoneling: ['overworld', 'autumn', 'snow', 'desert', 'mine', 'sandstone', 'castle'],
    bat: CAVE_SHEETS,
    frostling: ['snow', 'ice', 'icetemple'],
    scorpion: ['desert', 'sandstone'],
    ember: ['mine'],
    rattler: ['sandstone'],
    // Bosses
    treant: ['roots'],
    golem: ['sandstone'],
    yeti: ['icetemple'],
    witch: ['castle'],
    hermit: ['grotto'],
    engine: ['mine'],
  };
  const SAFE = ['village', 'castle-hall', 'castle-kitchen', 'snow-village', 'caravan-camp', 'autumn-hamlet'];
  const populated = scenes.map(({ map, id, area }) => ({
    id,
    area,
    sheet: map.sheet,
    monsters: map.monsters.filter(
      ({ tile: [column, row] }) =>
        column >= area.column &&
        column < area.column + area.columns &&
        row >= area.row &&
        row < area.row + area.rows,
    ),
  }));

  it('only live in their habitat', () => {
    const lost = populated.flatMap(({ id, sheet, monsters }) =>
      monsters.filter(({ kind }) => !HABITATS[kind].includes(sheet)).map(({ kind }) => `${id}: ${kind}`),
    );
    expect(lost).toEqual([]);
  });

  it('live in groups, only bosses are alone', () => {
    const alone = populated.flatMap(({ id, monsters }) =>
      [...new Set(monsters.map(({ kind }) => kind))]
        .filter((kind) => !BALANCING.combat.monsters[kind].phases)
        .filter((kind) => monsters.filter((monster) => monster.kind === kind).length < 2)
        .map((kind) => `${id}: ${kind}`),
    );
    expect(alone).toEqual([]);
  });

  it('avoid settlements and houses', () => {
    const intruders = populated.filter(
      ({ id, sheet, monsters }) => monsters.length > 0 && (SAFE.includes(id) || sheet === 'interior'),
    );
    expect(intruders.map(({ id }) => id)).toEqual([]);
  });

  it('keep their distance from the edge of the scene', () => {
    const close = populated.flatMap(({ id, area, monsters }) =>
      monsters
        .filter(
          ({ tile: [column, row] }) =>
            column - area.column < 2 ||
            row - area.row < 2 ||
            area.column + area.columns - column <= 2 ||
            area.row + area.rows - row <= 2,
        )
        .map(({ tile }) => `${id}: ${key(tile)}`),
    );
    expect(close).toEqual([]);
  });

  it.each(places)('$id: stand on free ground and not at a door', ({ place }) => {
    const wrong = place.monsters.filter(({ position }) => {
      const [column, row] = tileOf(place, position);
      const isNearDoor = place.doors.some(
        ({ trigger }) => Math.hypot(trigger.x - position.x, trigger.y - position.y) < 4 * place.tileSize,
      );
      return isNearDoor || place.solid[row]?.[column] !== false;
    });
    expect(wrong.map(({ position }) => key(tileOf(place, position)))).toEqual([]);
  });
});

describe('Villagers outside', () => {
  const strollers = Object.entries(PLACES).flatMap(([id, place]) =>
    (place?.villagers ?? []).flatMap((villager, index) => (place && villager.roams ? [{ id, place, villager, index }] : [])),
  );

  it.each(strollers)('$villager.id has room to walk around', ({ id, place, villager: { position }, index }) => {
    const { x = 0, y = 0 } = place.scenes[sceneAt(place, position)] ?? {};
    // The player waits in a corner of the scene, far away from everybody.
    const start = { place: id, position: { x: x + 8, y: y + 8 }, facing: 'down' } as const;
    const config = { ...BALANCING, places: PLACES, start };
    let state = createInitialState(config);
    const visited = new Set<string>();
    for (let i = 0; i < 60 * 40; i++) {
      state = step(state, { moveX: 0, moveY: 0 }, config, 1 / 60).state;
      const now = state.villagers[index];
      if (now) visited.add(`${String(Math.floor(now.x / place.tileSize))},${String(Math.floor(now.y / place.tileSize))}`);
    }
    expect(visited.size).toBeGreaterThan(2);
  });
});
