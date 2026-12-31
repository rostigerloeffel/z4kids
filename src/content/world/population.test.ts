import { describe, expect, it } from 'vitest';
import { MAGIC_MARGIN, STAFFS } from '../../core/magic';
import { chestTiles, isSameTile, sceneAt, type MonsterKind, type Place, type Point, type StaffKind } from '../../core/place';
import { BALANCING } from '../balancing';
import { isCave } from '../tilesets';
import { CAVE_SHEETS } from '../tilesets/z4kids';
import { createInitialState, step } from '../../core/simulation';
import { MAPS, PLACES } from './index';

type Tile = readonly [column: number, row: number];
const key = ([column, row]: Tile): string => `${String(column)},${String(row)}`;
const near = ([column, row]: Tile): Tile[] => [
  [column + 1, row],
  [column - 1, row],
  [column, row + 1],
  [column, row - 1],
];

const places = Object.entries(PLACES).flatMap(([id, place]) => (place ? [{ id, place }] : []));
const scenes = Object.values(MAPS).flatMap((map) =>
  map ? map.scenes.map((scene) => ({ map, ...scene })) : [],
);

function tileOf({ tileSize }: Place, { x, y }: Point): Tile {
  return [Math.floor(x / tileSize), Math.floor(y / tileSize)];
}

/** Tiles reachable from all start tiles. */
function flood(starts: readonly Tile[], isFree: (tile: Tile) => boolean): Set<string> {
  const seen = new Set<string>();
  const open = starts.filter(isFree);
  open.forEach((tile) => seen.add(key(tile)));
  for (let tile = open.pop(); tile; tile = open.pop()) {
    for (const next of near(tile)) {
      if (seen.has(key(next)) || !isFree(next)) continue;
      seen.add(key(next));
      open.push(next);
    }
  }
  return seen;
}

/**
 * Like `flood`, but whoever touches a hole may also fall to the room below. Cracked floor counts
 * as a hole, so nothing may depend on crossing it.
 */
function floodWithFalls(place: Place, entry: Tile, isFree: (tile: Tile) => boolean): Set<string> {
  const isCracked = ([column, row]: Tile): boolean =>
    place.cracks.some((crack) => isSameTile(crack, center(place, [column, row]), place.tileSize));
  const holes = [...place.pits, ...place.cracks];
  const starts = [entry];
  for (;;) {
    const reached = flood(starts, (tile) => isFree(tile) && !isCracked(tile));
    const landings = place.drops
      .filter(({ scene }) =>
        holes.some(
          (hole) =>
            sceneAt(place, hole) === scene &&
            near(tileOf(place, hole)).some((tile) => reached.has(key(tile))),
        ),
      )
      .map(({ landing }) => tileOf(place, landing))
      .filter((tile) => !reached.has(key(tile)));
    if (landings.length === 0) return reached;
    starts.push(...landings);
  }
}

function center({ tileSize }: Place, [column, row]: Tile): Point {
  return { x: (column + 0.5) * tileSize, y: (row + 0.5) * tileSize };
}

/** Searches whether all plates of a room can be covered with blocks. */
function canCoverPlates(place: Place, plates: readonly Tile[], entry: Tile): boolean {
  const scene = place.scenes.find(({ x, y, width, height }) => {
    const [column, row] = [(plates[0]?.[0] ?? 0) * 16, (plates[0]?.[1] ?? 0) * 16];
    return column >= x && column < x + width && row >= y && row < y + height;
  });
  if (!scene) return false;
  const [left, top] = [scene.x / 16, scene.y / 16];
  const [right, bottom] = [left + scene.width / 16, top + scene.height / 16];
  const inside = ([column, row]: Tile, margin: number): boolean =>
    column >= left + margin && column < right - margin && row >= top + margin && row < bottom - margin;
  const isFloor = ([column, row]: Tile): boolean => place.solid[row]?.[column] === false;
  const first = place.blocks.map((block) => tileOf(place, block)).filter((block) => inside(block, 0));

  const seen = new Set<string>();
  const open: { blocks: readonly Tile[]; from: Tile }[] = [{ blocks: first, from: entry }];
  // The shortest solution first: `open` grows while the loop runs.
  for (const { blocks, from } of open) {
    const taken = new Set(blocks.map(key));
    if (plates.every((plate) => taken.has(key(plate)))) return true;
    const isFree = (tile: Tile): boolean => inside(tile, 0) && isFloor(tile) && !taken.has(key(tile));
    const region = flood([from], isFree);
    const id = `${[...taken].sort().join(' ')}|${[...region].sort()[0] ?? ''}`;
    if (seen.has(id)) continue;
    seen.add(id);
    blocks.forEach(([column, row], index) => {
      for (const [x, y] of near([column, row])) {
        const target: Tile = [2 * column - x, 2 * row - y];
        if (!region.has(key([x, y])) || !isFree(target) || !inside(target, 2)) continue;
        open.push({ blocks: blocks.map((block, i) => (i === index ? target : block)), from: [column, row] });
      }
    });
  }
  return false;
}

/** Does an arrow or a spell hit the target from a reachable distance? */
function canShoot(
  place: Place,
  lever: Tile,
  reached: ReadonlySet<string>,
  distanceInPixels: number = BALANCING.combat.arrowRange,
): boolean {
  const range = Math.floor(distanceInPixels / place.tileSize) - 1;
  return near([0, 0]).some(([dx, dy]) => {
    for (let distance = 1; distance <= range; distance++) {
      const tile: Tile = [lever[0] + dx * distance, lever[1] + dy * distance];
      if (reached.has(key(tile))) return true;
      if (place.solid[tile[1]]?.[tile[0]] !== false && !place.low[tile[1]]?.[tile[0]]) return false;
    }
    return false;
  });
}

/** Tiles that only burn, and water that can be frozen, with the same rules as the core. */
function magicGround(place: Place): { readonly burnable: ReadonlySet<string>; readonly freezable: ReadonlySet<string> } {
  const { tileSize, scenes, water } = place;
  const burnable = place.breakables
    .filter(({ kind }) => kind === 'withered' || kind === 'icicle')
    .map(({ position }) => key(tileOf(place, position)));
  const freezable = scenes.flatMap(({ x, y, width, height }) => {
    const [left, top] = [x / tileSize + MAGIC_MARGIN, y / tileSize + MAGIC_MARGIN];
    const [right, bottom] = [(x + width) / tileSize - MAGIC_MARGIN, (y + height) / tileSize - MAGIC_MARGIN];
    const tiles: string[] = [];
    for (let row = top; row < bottom; row++) {
      for (let column = left; column < right; column++) {
        if (water[row]?.[column]) tiles.push(key([column, row]));
      }
    }
    return tiles;
  });
  return { burnable: new Set(burnable), freezable: new Set(freezable) };
}

interface Ending {
  readonly lost: readonly string[];
  /** Brought along or found on the way. */
  readonly staffs: ReadonlySet<StaffKind>;
}

/**
 * Plays a place from a door in every order of the key doors.
 * Returns for every ending what stayed unreached.
 */
function solve(place: Place, entry: Tile, brought: readonly StaffKind[]): Ending[] {
  const { burnable, freezable } = magicGround(place);
  const gateTiles = place.gates.map(({ tiles }) => tiles.map((tile) => tileOf(place, tile)));
  const chests = place.chests.map((chest) => ({
    tiles: chestTiles(chest, place.tileSize).map((tile) => tileOf(place, tile)),
    content: chest.content,
  }));

  // The same riddle comes up in every order of the doors.
  const covered = new Map<string, boolean>();
  const canCover = (plates: readonly Tile[], from: Tile): boolean => {
    const id = [...plates, from].map(key).join(' ');
    const known = covered.get(id) ?? canCoverPlates(place, plates, from);
    covered.set(id, known);
    return known;
  };

  const play = (opened: ReadonlySet<number>, staffs: ReadonlySet<StaffKind>): Ending[] => {
    const closed = new Set(gateTiles.flatMap((tiles, index) => (opened.has(index) ? [] : tiles.map(key))));
    // On entering, blocks stand at their place and block at most themselves.
    const blocks = new Set(place.blocks.map((block) => key(tileOf(place, block))));
    const reached = floodWithFalls(
      place,
      entry,
      ([column, row]) =>
        (place.solid[row]?.[column] === false || (staffs.has('ice') && freezable.has(key([column, row])))) &&
        (staffs.has('fire') || !burnable.has(key([column, row]))) &&
        !closed.has(key([column, row])) &&
        !blocks.has(key([column, row])),
    );
    const touches = (tile: Tile): boolean => near(tile).some((next) => reached.has(key(next)));
    const found = chests.flatMap(({ content, tiles }) =>
      content.kind === 'staff' && !staffs.has(content.staff) && tiles.some(touches) ? [content.staff] : [],
    );
    if (found.length > 0) return play(opened, new Set([...staffs, ...found]));
    const isPulled = (index: number): boolean => {
      const target = place.switches[index];
      if (!target) return false;
      const tile = tileOf(place, target.position);
      if (target.kind === 'plate') return true;
      if (target.kind === 'torch') {
        return staffs.has('fire') && (touches(tile) || canShoot(place, tile, reached, BALANCING.magic.spellRange));
      }
      return touches(tile) || canShoot(place, tile, reached);
    };

    let keys = chests.filter(({ content, tiles }) => content.kind === 'key' && tiles.some(touches)).length;
    const free: number[] = [];
    const locked: number[] = [];
    place.gates.forEach(({ opens }, index) => {
      if (opened.has(index)) {
        if (opens.by === 'key') keys--;
        return;
      }
      if (!gateTiles[index]?.some(touches)) return;
      if (opens.by === 'key') locked.push(index);
      else if (opens.by === 'monsters') {
        // Only from inside, there the monsters wait.
        const scene = sceneAt(place, place.gates[index]?.tiles[0] ?? { x: 0, y: 0 });
        const isInside = gateTiles[index]
          .flatMap(near)
          .some((tile) => reached.has(key(tile)) && sceneAt(place, center(place, tile)) === scene);
        if (isInside) free.push(index);
      }
      else {
        const plates = opens.switches
          .filter((id) => place.switches[id]?.kind === 'plate')
          .flatMap((id) => {
            const target = place.switches[id];
            return target ? [tileOf(place, target.position)] : [];
          })
          // A bush holds down a plate on soil.
          .filter((tile) => {
            const isBed = place.soil[tile[1]]?.[tile[0]] ?? false;
            return !(isBed && staffs.has('earth') && (reached.has(key(tile)) || touches(tile)));
          });
        const from = plates.flatMap((plate) => near(plate)).find((tile) => reached.has(key(tile)));
        const isCovered = plates.length === 0 || (from && canCover(plates, from));
        if (isCovered && opens.switches.every(isPulled)) free.push(index);
      }
    });

    if (free.length > 0) return play(new Set([...opened, ...free]), staffs);
    if (keys > 0 && locked.length > 0) {
      return locked.flatMap((index) => play(new Set([...opened, index]), staffs));
    }
    const lost = [
      ...place.gates.flatMap((_, index) => (opened.has(index) ? [] : [`Gate ${String(index)}`])),
      ...chests.filter(({ tiles }) => !tiles.some(touches)).map(({ tiles }) => `Chest ${tiles.map(key).join(' ')}`),
      ...place.coins
        .map((coin) => tileOf(place, coin))
        .filter((tile) => !reached.has(key(tile)))
        .map((tile) => `Coin ${key(tile)}`),
      ...place.goods
        .map(({ position }) => tileOf(place, position))
        .filter((tile) => !reached.has(key(tile)))
        .map((tile) => `Goods ${key(tile)}`),
    ];
    return [{ lost, staffs }];
  };
  return play(new Set(), new Set(brought));
}

describe('World', () => {
  it('has at least 50 scenes', () => {
    expect(scenes.length).toBeGreaterThanOrEqual(50);
  });
});

describe('Dungeons', () => {
  const dungeons = places
    .filter(({ place }) => place.gates.length > 0)
    .flatMap(({ id, place }) => {
      // The first door to the outside is the way on which the place is found.
      const door = place.doors[0];
      if (!door) return [];
      const { x, y, width, height } = door.trigger;
      const isInside = door.direction === 'down';
      return [{ id, place, entry: tileOf(place, { x: x + width / 2 - 1, y: isInside ? y - 1 : y + height + 1 }) }];
    });

  it.each(dungeons)('$id can be solved completely in every order', ({ place, entry }) => {
    solve(place, entry, STAFFS).forEach(({ lost }) => {
      expect(lost).toEqual([]);
    });
  });

  it('every staff can be found without owning another one', () => {
    const found = dungeons.flatMap(({ place, entry }) => {
      const endings = solve(place, entry, []);
      return STAFFS.filter((staff) => endings.every(({ staffs }) => staffs.has(staff)));
    });
    expect(found.sort()).toEqual([...STAFFS].sort());
  });

  it('without a staff only bonus treasure stays out of reach, never a key', () => {
    const needed = dungeons.flatMap(({ id, place, entry }) =>
      solve(place, entry, []).flatMap(({ lost }) => {
        const keys = place.chests
          .filter(({ content }) => content.kind === 'key')
          .map(({ position }) => `Chest ${key(tileOf(place, position))}`);
        return lost.filter((name) => keys.includes(name) || name.startsWith('Goods')).map((name) => `${id}: ${name}`);
      }),
    );
    expect(needed).toEqual([]);
  });

  it('bonus treasure outside takes a staff, and all staffs together reach all of it', () => {
    const outside = places
      .filter(({ id }) => ['overworld', 'snow', 'desert', 'autumn'].includes(id))
      .flatMap(({ id, place }) => {
        const start = place.doors[0];
        if (!start) return [];
        const { x, y, width, height } = start.trigger;
        const entry = tileOf(place, { x: x + width / 2 - 1, y: y + height + 1 });
        const chests = (staffs: readonly StaffKind[]): string[] =>
          solve(place, entry, staffs).flatMap(({ lost }) => lost.filter((name) => name.startsWith('Chest')));
        return [{ id, without: chests([]).length, all: place.chests.length, withAll: chests(STAFFS) }];
      });
    outside.forEach(({ without, all, withAll }) => {
      expect(all).toBeGreaterThan(0);
      expect(without).toBe(all);
      expect(withAll).toEqual([]);
    });
  });

  it.each(dungeons)('$id: every fall leads back up to the room above', ({ place }) => {
    const stuck = place.drops.filter(({ scene, landing }) => {
      const isClosed = ([column, row]: Tile): boolean =>
        place.gates.some(
          ({ tiles, opens }) =>
            opens.by !== 'monsters' &&
            tiles.some((tile) => isSameTile(tile, center(place, [column, row]), place.tileSize)),
        );
      const reached = flood(
        [tileOf(place, landing)],
        (tile) => place.solid[tile[1]]?.[tile[0]] === false && !isClosed(tile),
      );
      return ![...reached].some((name) => {
        const [column = 0, row = 0] = name.split(',').map(Number);
        return sceneAt(place, center(place, [column, row])) === scene;
      });
    });
    expect(stuck).toEqual([]);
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
    const keys = place.chests.filter(({ content }) => content.kind === 'key').length;
    expect(keys).toBe(place.gates.filter(({ opens }) => opens.by === 'key').length);
  });

  it.each(dungeons)('$id: rooms with a combat gate have monsters', ({ id, place }) => {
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
    expect(place.gates.length).toBeGreaterThan(0);
  });
});

describe('Monsters', () => {
  const HABITATS: Readonly<Record<MonsterKind, readonly string[]>> = {
    slime: ['overworld', 'autumn', 'roots'],
    log: ['overworld', 'autumn', 'snow'],
    crab: ['overworld', 'desert', 'grotto'],
    stoneling: ['overworld', 'autumn', 'snow', 'desert', 'mine', 'sandstone'],
    bat: CAVE_SHEETS,
    frostling: ['snow', 'ice', 'icetemple'],
    scorpion: ['desert', 'sandstone'],
  };
  const SAFE = ['village', 'castle-court', 'snow-village', 'caravan-camp', 'autumn-hamlet'];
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

  it('live in groups', () => {
    const alone = populated.flatMap(({ id, monsters }) =>
      [...new Set(monsters.map(({ kind }) => kind))]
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
