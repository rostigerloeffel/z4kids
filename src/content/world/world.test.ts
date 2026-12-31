import { describe, expect, it } from 'vitest';
import { BALANCING } from '../balancing';
import { PEOPLE } from '../people';
import { chestTiles, contains, type Area, type Place, type Point, type StaffKind } from '../../core/place';
import { createInitialState, step } from '../../core/simulation';
import { isCave } from '../tilesets';
import { PROPS, type Prop } from '../tilesets/armm1998/props';
import { CAVE_TERRAIN, CLIFF_FRAMES, OVERWORLD_TERRAIN } from '../tilesets/armm1998/terrain';
import { DUNGEONS } from './dungeons';
import { MAPS, OVERWORLD, PLACES, spotInScene, START } from './index';
import { magicGround } from './magic-ground';
import { createOverworld } from './overworld';

const places = Object.entries(PLACES).flatMap(([id, place]) => (place ? [{ id, place }] : []));
const maps = Object.entries(MAPS).flatMap(([id, map]) => (map ? [{ id, map }] : []));

type Tile = readonly [column: number, row: number];
const name = ([column, row]: Tile): string => `${String(column)},${String(row)}`;

function tileAt({ tileSize }: Place, { x, y }: Point): Tile {
  return [Math.floor(x / tileSize), Math.floor(y / tileSize)];
}

function overlaps(a: Area, b: Area): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

const grounds = new Map(places.map(({ id, place }) => [id, magicGround(place)]));

/** All tiles reachable from the start on foot and through doors, per place. Gates count as open. */
function explore(staffs: ReadonlySet<StaffKind>): Map<string, Set<string>> {
  const reached = new Map(places.map(({ id }) => [id, new Set<string>()]));
  const open: { id: string; tile: Tile }[] = [];
  const visit = (id: string, tile: Tile): void => {
    const [column, row] = tile;
    const seen = reached.get(id);
    const ground = grounds.get(id);
    const isOpen =
      PLACES[id]?.solid[row]?.[column] === false
        ? staffs.has('fire') || !ground?.burnable.has(name(tile))
        : staffs.has('ice') && ground?.freezable.has(name(tile));
    if (seen && !seen.has(name(tile)) && isOpen) {
      seen.add(name(tile));
      open.push({ id, tile });
    }
  };
  const start = PLACES[START.place];
  if (start) visit(START.place, tileAt(start, START.position));

  for (let next = open.pop(); next; next = open.pop()) {
    const { id, tile } = next;
    const [column, row] = tile;
    visit(id, [column + 1, row]);
    visit(id, [column - 1, row]);
    visit(id, [column, row + 1]);
    visit(id, [column, row - 1]);
    const place = PLACES[id];
    if (!place) continue;
    const { tileSize } = place;
    const area = { x: column * tileSize, y: row * tileSize, width: tileSize, height: tileSize };
    for (const { trigger, target } of place.doors) {
      const other = PLACES[target.place];
      if (other && overlaps(trigger, area)) visit(target.place, tileAt(other, target.position));
    }
  }
  return reached;
}

/** Picks up every staff within reach and sets out again until there is nothing new. */
function exploreWithFoundStaffs(staffs: ReadonlySet<StaffKind> = new Set()): Map<string, Set<string>> {
  const area = explore(staffs);
  const found = places.flatMap(({ id, place }) =>
    place.chests.flatMap((chest) => {
      const isTouched = chestTiles(chest, place.tileSize).some((position) => {
        const [column, row] = tileAt(place, position);
        const around: Tile[] = [[column + 1, row], [column - 1, row], [column, row + 1], [column, row - 1]];
        return around.some((tile) => area.get(id)?.has(name(tile)));
      });
      return chest.content.kind === 'staff' && isTouched ? [chest.content.staff] : [];
    }),
  );
  const owned = new Set([...staffs, ...found]);
  return owned.size === staffs.size ? area : exploreWithFoundStaffs(owned);
}

const onFoot = explore(new Set());
const withStaffs = exploreWithFoundStaffs();
/** Outside and in houses nothing may depend on a staff, only bonus rooms of dungeons do. */
const reached = new Map(places.map(({ id }) => [id, (id in DUNGEONS ? withStaffs : onFoot).get(id) ?? new Set<string>()]));
const isReached = (id: string, tile: Tile): boolean => reached.get(id)?.has(name(tile)) ?? false;

describe('Staffs', () => {
  it('only bonus rooms need one, everything else is reachable on foot', () => {
    const rooms = maps.flatMap(({ id, map }) =>
      map.scenes
        .filter(({ area }) => {
          const tiles = [...(onFoot.get(id) ?? [])].map((tile) => tile.split(',').map(Number));
          return !tiles.some(
            ([column = 0, row = 0]) =>
              column >= area.column &&
              column < area.column + area.columns &&
              row >= area.row &&
              row < area.row + area.rows,
          );
        })
        .map((scene) => scene.id),
    );
    expect(rooms.sort()).toEqual(['sand-vault']);
  });
});

describe('Maps', () => {
  it.each(places)('$id: scenes cover the map without gaps and overlaps', ({ id, place }) => {
    const { scenes, solid, tileSize } = place;
    const covering = solid.flatMap((line, row) =>
      line.map((isSolid, column) => {
        const point = { x: column * tileSize, y: row * tileSize };
        const count = scenes.filter((scene) => contains(scene, point)).length;
        // In the grid of a dungeon a cell may stay without a room if there is only rock.
        return count === 0 && isSolid && id in DUNGEONS ? 1 : count;
      }),
    );
    expect(new Set(covering)).toEqual(new Set([1]));
  });

  it.each(places)('$id: the edge is closed', ({ id, place }) => {
    const [columns, rows] = [place.solid[0]?.length ?? 0, place.solid.length];
    const open = [...(reached.get(id) ?? [])].filter((tile) => {
      const [column = 0, row = 0] = tile.split(',').map(Number);
      return column === 0 || row === 0 || column === columns - 1 || row === rows - 1;
    });
    expect(open).toEqual([]);
  });

  it.each(places)('$id: no invisible wall right behind the border of a scene', ({ id, place }) => {
    const { scenes, solid, tileSize } = place;
    const sceneOf = ([column, row]: Tile): number =>
      scenes.findIndex((scene) => contains(scene, { x: column * tileSize, y: row * tileSize }));
    const walls = [...(reached.get(id) ?? [])].filter((tile) => {
      const [column = 0, row = 0] = tile.split(',').map(Number);
      const around: Tile[] = [[column + 1, row], [column - 1, row], [column, row + 1], [column, row - 1]];
      return around.some((far) => solid[far[1]]?.[far[0]] !== false && sceneOf(far) !== sceneOf([column, row]));
    });
    expect(walls).toEqual([]);
  });

  it.each(maps.filter(({ map }) => !isCave(map.sheet) && map.sheet !== 'interior'))(
    '$id: the edge of the world is visible in the west, east and south',
    ({ map }) => {
      const covered = new Set(
        map.props.flatMap(({ prop, column, row }) =>
          prop.frames.flatMap((line, dy) => line.map((_, dx) => name([column + dx, row + dy]))),
        ),
      );
      const { columns, rows } = map;
      // Water and the face of a cliff are visible by themselves.
      const isVisible = ([column, row]: Tile): boolean =>
        covered.has(name([column, row])) ||
        map.low[row]?.[column] === true ||
        CLIFF_FRAMES.wall.flat().some((frame) => frame === map.layers[0]?.[row]?.[column]);
      const north = 12;
      const edges: Tile[][] = [
        Array.from({ length: rows - north }, (_, index) => [0, north + index]),
        Array.from({ length: rows - north }, (_, index) => [columns - 1, north + index]),
        Array.from({ length: columns }, (_, column) => [column, rows - 1]),
      ];
      // The trees of a forest are staggered, so two tiles in a row may stay free.
      const holes = edges.flatMap((edge) =>
        edge.filter((_, index) => index >= 2 && !edge.slice(index - 2, index + 1).some(isVisible)).map(name),
      );
      expect(holes).toEqual([]);
    },
  );

  it.each(places)('$id: all coins are reachable', ({ id, place }) => {
    const lost = place.coins.map((coin) => tileAt(place, coin)).filter((tile) => !isReached(id, tile));
    expect(lost).toEqual([]);
  });

  it.each(places)('$id: all villagers can be talked to', ({ id, place }) => {
    const alone = place.villagers.filter(({ position }) => {
      const [column, row] = tileAt(place, position);
      return !(
        isReached(id, [column + 1, row]) ||
        isReached(id, [column - 1, row]) ||
        isReached(id, [column, row + 1]) ||
        isReached(id, [column, row - 1])
      );
    });
    expect(alone.map(({ id: villager }) => villager)).toEqual([]);
  });

  it.each(maps)('$id: objects stay in their scene', ({ map }) => {
    const leaving = map.props.filter(
      ({ prop, column, row }) =>
        !map.scenes.some(
          ({ area }) =>
            column >= area.column &&
            row >= area.row &&
            column + (prop.frames[0]?.length ?? 0) <= area.column + area.columns &&
            row + prop.frames.length <= area.row + area.rows,
        ),
    );
    expect(leaving.map(({ column, row }) => name([column, row]))).toEqual([]);
  });

  it.each(maps)('$id: solid objects and characters do not overlap', ({ map }) => {
    const taken = new Set<string>();
    const twice: string[] = [];
    const take = (tile: string): void => {
      if (taken.has(tile)) twice.push(tile);
      taken.add(tile);
    };
    map.props.forEach(({ prop, column, row }) => {
      prop.footprint?.forEach((line, dy) => {
        Array.from(line).forEach((mark, dx) => {
          if (mark === '#') take(name([column + dx, row + dy]));
        });
      });
    });
    map.figures.forEach(({ column, row }) => {
      take(name([column, row]));
    });
    expect(twice).toEqual([]);
  });

  it.each(places)('$id: nobody falls beside the planks of a bridge', ({ id, place }) => {
    const pits = new Set(place.pits.map((pit) => name(tileAt(place, pit))));
    const gaps = (MAPS[id]?.props ?? [])
      .filter(({ prop }) => prop.sheet === 'bridges')
      .flatMap(({ prop, column, row }) =>
        (prop.footprint ?? []).flatMap((line, dy) =>
          Array.from(line).flatMap((mark, dx) => (mark === '.' ? [] : [name([column + dx, row + dy])])),
        ),
      );
    expect(gaps.filter((tile) => pits.has(tile))).toEqual([]);
  });

  it.each(maps)('$id: flat decoration lies on the matching ground', ({ map }) => {
    const water = isCave(map.sheet) ? CAVE_TERRAIN.fill['~'] : OVERWORLD_TERRAIN.fill['~'];
    const floating = new Set<Prop>([
      PROPS.lily,
      PROPS.lilySmall,
      PROPS.lilies,
      PROPS.waterRocks,
      PROPS.waterStone,
      PROPS.waterPebbles,
      PROPS.caveWaterStone,
      PROPS.seaweed,
    ]);
    const misplaced = map.props
      .filter(({ prop }) => !prop.footprint)
      .filter(({ prop, column, row }) =>
        prop.frames.some((line, dy) =>
          line.some((_, dx) => {
            const onWater = map.layers[0]?.[row + dy]?.[column + dx] === water;
            return onWater !== floating.has(prop);
          }),
        ),
      );
    expect(misplaced.map(({ column, row }) => name([column, row]))).toEqual([]);
  });

  it.each(places)('$id: bushes and pots stand on free ground, away from doors and borders', ({ place }) => {
    const { scenes, solid, tileSize, breakables, doors } = place;
    const taken = new Set<string>();
    const wrong = breakables.filter(({ kind, position }) => {
      const [column, row] = tileAt(place, position);
      const isTwice = taken.has(name([column, row]));
      taken.add(name([column, row]));
      if (isTwice || solid[row]?.[column] !== false) return true;
      if (kind === 'grass') return false;
      // Right behind a border it would be an invisible wall, and one appears there after a fall.
      const area = scenes.find((scene) => contains(scene, position));
      const isFree = (c: number, r: number): boolean => solid[r]?.[c] === false;
      const isAtBorder = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx = 0, dy = 0]) =>
        [1, 2].some((distance) => {
          const [c, r] = [column + dx * distance, row + dy * distance];
          const isOutside = !area || !contains(area, { x: c * tileSize, y: r * tileSize });
          return isOutside && isFree(column + dx, row + dy) && isFree(c, r);
        }),
      );
      const isAtDoor = doors.some(
        ({ trigger }) =>
          Math.hypot(trigger.x + trigger.width / 2 - position.x, trigger.y - position.y) < 1.5 * tileSize,
      );
      return isAtBorder || isAtDoor;
    });
    expect(wrong.map(({ position }) => name(tileAt(place, position)))).toEqual([]);
  });

  it('every outdoor scene has something to cut or to lift', () => {
    const empty = places
      .filter(({ id }) => ['overworld', 'snow', 'desert', 'autumn'].includes(id))
      .flatMap(({ id, place }) =>
        place.scenes.flatMap((scene, index) => {
          const count = place.breakables.filter(({ position }) => contains(scene, position)).length;
          return count < 8 ? [`${MAPS[id]?.scenes[index]?.id ?? ''}: ${String(count)}`] : [];
        }),
      );
    expect(empty).toEqual([]);
  });

  it('Only landmarks to walk around stand on roads', () => {
    const roads = createOverworld();
    const blocking = maps
      .filter(({ id }) => id === OVERWORLD)
      .flatMap(({ map }) => map.props)
      .filter(({ prop }) => prop !== PROPS.fountain && prop !== PROPS.statue && !prop.flat)
      .flatMap(({ prop, column, row }) =>
        (prop.footprint ?? []).flatMap((line, dy) =>
          Array.from(line).flatMap((mark, dx) =>
            mark === '#' && roads.isRoad(column + dx, row + dy) ? [name([column + dx, row + dy])] : [],
          ),
        ),
      );
    expect(blocking).toEqual([]);
  });
});

describe('Scenes', () => {
  const scenes = maps.flatMap(({ id, map }) => map.scenes.map((scene) => ({ place: id, ...scene })));

  it('have unique names', () => {
    expect(new Set(scenes.map(({ id }) => id)).size).toBe(scenes.length);
  });

  it.each(scenes)('$id is reachable', ({ place, area }) => {
    const inside = [...(reached.get(place) ?? [])].filter((tile) => {
      const [column = 0, row = 0] = tile.split(',').map(Number);
      return contains({ x: area.column, y: area.row, width: area.columns, height: area.rows }, { x: column, y: row });
    });
    expect(inside.length).toBeGreaterThan(20);
  });

  it.each(scenes)('$id can be opened directly for viewing', ({ id, place }) => {
    const spot = spotInScene(id);
    const target = PLACES[place];
    expect(spot && target && isReached(place, tileAt(target, spot.position))).toBe(true);
  });
});

describe('Doors', () => {
  const config = { ...BALANCING, places: PLACES, start: START };
  const doors = places.flatMap(({ id, place }) =>
    place.doors.map((door) => ({ from: id, to: door.target.place, door })),
  );

  it.each(doors)('$from to $to: leads there and back on the same way', ({ from, door }) => {
    // Stand in front of the door and walk in its direction until it triggers.
    const pass = (direction: 1 | -1, start: typeof START): ReturnType<typeof createInitialState> => {
      let state = createInitialState({ ...config, start });
      for (let i = 0; i < 60 && state.place === start.place; i++) {
        state = step(state, { moveX: 0, moveY: direction }, config, 1 / 60).state;
      }
      return state;
    };
    const { trigger, direction, target } = door;
    const y = direction === 'up' ? trigger.y + trigger.height : trigger.y - 8;
    const there = pass(direction === 'up' ? -1 : 1, {
      place: from,
      position: { x: trigger.x + trigger.width / 2, y },
      facing: direction,
    });
    expect(there.place).toBe(target.place);

    const back = pass(direction === 'up' ? 1 : -1, {
      place: there.place,
      position: there.player,
      facing: target.facing,
    });
    expect(back.place).toBe(from);
    expect(Math.hypot(back.player.x - trigger.x, back.player.y - trigger.y)).toBeLessThan(48);
  });
});

// The solver in `population.test.ts` checks that gates in front of goods can be opened.
describe('Quests of the villagers', () => {
  const villagers = places.flatMap(({ place }) => place.villagers);
  const goods = places.flatMap(({ id, place }) =>
    place.goods.map(({ kind, position }) => ({ id, kind, tile: tileAt(place, position) })),
  );
  const quests = villagers.flatMap(({ id, quest }) => (quest ? [{ id, ...quest }] : []));

  it('belong to villagers who stand in the world exactly once', () => {
    expect(villagers.map(({ id }) => id).sort()).toEqual(Object.keys(PEOPLE).sort());
  });

  it.each(quests)('$id: enough of it lies around', ({ kind }) => {
    const wanted = quests.filter((quest) => quest.kind === kind).reduce((sum, { amount }) => sum + amount, 0);
    const found = goods.filter((item) => item.kind === kind && isReached(item.id, item.tile));
    expect(found.length).toBeGreaterThanOrEqual(wanted);
  });

  it.each(quests)('$id: the reward is small but not empty', ({ reward }) => {
    const amount = reward.kind === 'coins' ? reward.amount : 1;
    expect(amount).toBeGreaterThan(0);
    expect(amount).toBeLessThanOrEqual(20);
  });

  it('need no goods that nobody wants or that are unreachable', () => {
    const useless = goods.filter(
      ({ id, kind, tile }) => !isReached(id, tile) || !quests.some((quest) => quest.kind === kind),
    );
    expect(useless).toEqual([]);
  });
});
