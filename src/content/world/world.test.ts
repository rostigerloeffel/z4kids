import { describe, expect, it } from 'vitest';
import { BALANCING } from '../balancing';
import { COSTUME_PIECES } from '../../core/wardrobe';
import { PEOPLE } from '../people';
import { storyIn } from '../story';
import { isShield } from '../../core/gear';
import { contains, isSameTile, sceneAt, type Place, type Point } from '../../core/place';
import { createInitialState, step } from '../../core/simulation';
import { isCave } from '../tilesets';
import { PROPS, type Prop } from '../tilesets/armm1998/props';
import { CAVE_TERRAIN, CLIFF_FRAMES, OVERWORLD_TERRAIN } from '../tilesets/armm1998/terrain';
import { DUNGEONS } from './dungeons';
import { explore } from './journey';
import { MAPS, OVERWORLD, PLACES, spotInScene, START } from './index';
import { createOverworld } from './overworld';
import { promisesOf } from './promises';
import { isCollected, type Journey } from './solver';

const places = Object.entries(PLACES).flatMap(([id, place]) => (place ? [{ id, place }] : []));
const maps = Object.entries(MAPS).flatMap(([id, map]) => (map ? [{ id, map }] : []));

type Tile = readonly [column: number, row: number];
const name = ([column, row]: Tile): string => `${String(column)},${String(row)}`;

function tileAt({ tileSize }: Place, { x, y }: Point): Tile {
  return [Math.floor(x / tileSize), Math.floor(y / tileSize)];
}

const everything = explore();
/** Fire belongs to the story, the other two staffs are a bonus. */
const withoutStaffs = explore({ ignored: ['ice', 'earth'] });
/** Outside and in houses nothing may depend on them, only bonus rooms of dungeons do. */
const reached = new Map(places.map(({ id }) => [id, (id in DUNGEONS ? everything : withoutStaffs).reached.get(id) ?? new Set<string>()]));
const isReached = (id: string, tile: Tile): boolean => reached.get(id)?.has(name(tile)) ?? false;

describe('Gear', () => {
  it('lies somewhere within reach, each without owning it already', () => {
    const hidden = places.flatMap(({ place }) =>
      [...place.chests.map(({ content }) => content), ...place.villagers.flatMap(({ quest }) => quest?.reward ?? [])]
        .flatMap((content) => (content.kind === 'gear' ? [content.gear] : [])),
    );
    expect([...everything.gear].sort()).toEqual([...new Set(['sword', ...hidden])].sort());
  });

  it.each([
    { needed: 'axe', behind: ['root-cave', 'beach-cave', 'dune-coast', 'caravan-camp'] },
    { needed: 'bow', behind: ['root-garden', 'tide-room', 'sand-gate', 'dune-coast', 'sand-temple'] },
    { needed: 'bombs', behind: ['sand-temple', 'mine', 'mine-gate', 'autumn-hamlet', 'golden-wood'] },
    { needed: 'fire', behind: ['sand-vault', 'frost-tunnel', 'snow-village', 'pine-forest', 'ice-temple'] },
    { needed: 'hook', behind: ['castle-gatehouse', 'castle-armory', 'castle-tower'] },
    { needed: 'mirror', behind: ['castle-throne', 'castle-treasury', 'castle-tower'] },
    { needed: 'lantern', behind: ['crevasse-posts'] },
  ] as const)('$needed opens a new land', ({ needed, behind }) => {
    const without = explore({ ignored: [needed] });
    const isOpen = ({ reached: tiles }: Journey, room: string): boolean =>
      maps.some(({ id, map }) =>
        map.scenes.some(
          (scene) => scene.id === room && [...(tiles.get(id) ?? [])].some((tile) => {
            const [x = 0, y = 0] = tile.split(',').map(Number);
            const { column, row, columns, rows } = scene.area;
            return contains({ x: column, y: row, width: columns, height: rows }, { x, y });
          }),
        ),
      );
    expect(behind.filter((room) => isOpen(without, room))).toEqual([]);
    expect(behind.filter((room) => !isOpen(everything, room))).toEqual([]);
  });

  const namesOf = () => Object.fromEntries(maps.map(({ id, map }) => [id, map.scenes.map((scene) => scene.id)]));

  it.each([
    { gear: 'mirror', scenes: ['crystal-cave'] },
    { gear: 'bombs', scenes: ['mountain-lake', 'crystal-cave'] },
    { gear: 'hook', scenes: ['waterfall', 'sand-hall', 'crevasse-posts'] },
    { gear: 'lantern', scenes: ['mine-cellar', 'root-cellar'] },
  ] as const)('$gear opens hidden chests', ({ gear, scenes }) => {
    const chests = promisesOf(PLACES, namesOf(), gear, everything, explore).filter(({ what }) => what === 'chest');
    expect(scenes.filter((scene) => !chests.some((chest) => chest.scene === scene))).toEqual([]);
  });

  // Swords and shields are only for fighting, they open nothing.
  const promised = [...everything.gear].filter((kind) => kind !== 'sword' && !isShield(kind));
  it.each(promised)('%s is promised before it is found', (gear) => {
    const names = Object.fromEntries(maps.map(({ id, map }) => [id, map.scenes.map((scene) => scene.id)]));
    const promises = promisesOf(PLACES, names, gear, everything, explore);
    const [home] = places.flatMap(({ id, place }) => {
      const chest = place.chests.find(({ content }) => content.kind === 'gear' && content.gear === gear);
      return chest ? [{ id, scene: names[id]?.[sceneAt(place, chest.position)] }] : [];
    });
    // Seen in two scenes at least, one of them somewhere else than where the gear lies.
    expect(new Set(promises.map(({ scene }) => scene)).size).toBeGreaterThan(1);
    // The valley is a land of its own, there another scene will do.
    expect(promises.filter(({ place, scene }) => (home?.id === OVERWORLD ? scene !== home.scene : place !== home?.id)).length).toBeGreaterThan(0);
  });

  // The rod has the same test in `fishing.test.ts`. This one is here because the journey without the net is known already.
  it('net opens nothing, so nobody needs it to go on', () => {
    const without = explore({ ignored: ['net'] });
    expect([...without.gear].sort()).toEqual([...everything.gear].filter((kind) => kind !== 'net').sort());
    expect(without.deeds).toEqual(everything.deeds);
    expect(without.goods).toEqual(everything.goods);
    expect(without.reached).toEqual(everything.reached);
  });

  it('nobody squeezes past an obstacle to a door', () => {
    for (const { id, place } of places) {
      const config = { places: PLACES, start: START, ...BALANCING };
      const isFree = ([column, row]: Tile): boolean => place.solid[row]?.[column] === false;
      const beside = place.obstacles.flatMap(({ tiles }) =>
        tiles.map((tile) => tileAt(place, tile)).flatMap(([column, row]) =>
          ([[1, 0], [-1, 0], [0, 1], [0, -1]] as const)
            .map(([dx, dy]) => ({ from: [column - dx, row - dy] as Tile, moveX: dx, moveY: dy }))
            .filter(({ from }) => isFree(from)),
        ),
      );
      for (const { from, moveX, moveY } of beside) {
        const position = { x: (from[0] + 0.5) * place.tileSize, y: (from[1] + 0.5) * place.tileSize };
        let state = createInitialState({ ...config, start: { place: id, position, facing: 'down' } });
        for (let i = 0; i < 60; i++) state = step(state, { moveX, moveY }, config, 1 / 60).state;
        expect(state, `${id} ${name(from)}`).toMatchObject({ place: id, cleared: {} });
      }
    }
  });

  it('only bonus rooms need ice or earth', () => {
    const rooms = maps.flatMap(({ id, map }) =>
      map.scenes
        .filter(({ area }) => {
          const tiles = [...(withoutStaffs.reached.get(id) ?? [])].map((tile) => tile.split(',').map(Number));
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
    expect(rooms.sort()).toEqual(['mine-ember']);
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
    const reached = everything.reached.get(id) ?? new Set<string>();
    const lost = place.coins.filter((coin) => !isCollected(place, coin, reached, everything.gear));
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
      PROPS.boat,
      PROPS.reeds,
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
            '#^'.includes(mark) && roads.isRoad(column + dx, row + dy) ? [name([column + dx, row + dy])] : [],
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
    place.doors.filter(({ stairs, isWayOut }) => !stairs && !isWayOut).map((door) => ({ from: id, to: door.target.place, door })),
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

describe('Shafts', () => {
  const config = { ...BALANCING, places: PLACES, start: START };
  const shafts = places.flatMap(({ id, place }) => place.shafts.map((shaft) => ({ id, place, ...shaft, to: shaft.target.place })));
  const isFree = (place: Place, position: Point): boolean => {
    const [column, row] = tileAt(place, position);
    const isTaken = [...place.breakables, ...place.chests].some((thing) => isSameTile(thing.position, position, place.tileSize));
    return place.solid[row]?.[column] === false && !isTaken;
  };

  it.each(shafts)('to $to lies below something, leads down and back to its side', ({ id, place, position, target }) => {
    expect(place.breakables.filter((thing) => isSameTile(thing.position, position, place.tileSize))).toHaveLength(1);
    const cave = PLACES[target.place];
    if (!cave) throw new Error('The shaft leads nowhere.');
    expect(isFree(cave, target.position)).toBe(true);

    let state = createInitialState({ ...config, start: { place: id, position, facing: 'down' } });
    for (let i = 0; i < 120 && (state.place === id || state.transition); i++) state = step(state, { moveX: 0, moveY: 0 }, config, 1 / 60).state;
    expect(state.place).toBe(target.place);

    const ways = cave.doors.filter(({ isWayOut }) => isWayOut).map((door) => door.target);
    const nearest = ways.find((way) => Math.hypot(way.position.x - position.x, way.position.y - position.y) < 1.5 * place.tileSize);
    expect(nearest && isFree(place, nearest.position)).toBe(true);
  });

  it('of one cave lie above each other like outside', () => {
    const offsets = new Map<string, Set<string>>();
    shafts.forEach(({ position, target }) => {
      const offset = `${String(position.x - target.position.x)},${String(position.y - target.position.y)}`;
      offsets.set(target.place, (offsets.get(target.place) ?? new Set()).add(offset));
    });
    expect([...offsets.values()].every(({ size }) => size === 1)).toBe(true);
  });

  it('can be entered without any gear, and the treasure lies within reach', () => {
    const { reached } = explore({ ignored: [...everything.gear] });
    shafts.forEach(({ to }) => {
      const cave = PLACES[to];
      const found = (cave?.chests ?? []).filter(({ position }) => {
        const [column, row] = cave ? tileAt(cave, position) : [0, 0];
        return ([[0, 1], [0, -1], [1, 0], [-1, 0]] as const).some(([dx, dy]) => reached.get(to)?.has(name([column + dx, row + dy])));
      });
      expect(found.length).toBeGreaterThan(0);
    });
  });
});

describe('Costumes', () => {
  const wares = places.flatMap(({ place }) =>
    place.wares.flatMap(({ content, price }) => (content.kind === 'costume' ? [{ piece: content.piece, price }] : [])),
  );
  const chests = places.flatMap(({ place }) => place.chests.map(({ content }) => content));
  const rewards = places.flatMap(({ place }) => place.villagers.flatMap(({ quest }) => quest?.reward ?? []));
  const pieces = [...chests, ...rewards].flatMap((content) => (content.kind === 'costume' ? [content.piece] : []));

  it('have every piece in exactly one place of the world', () => {
    expect([...pieces, ...wares.map(({ piece }) => piece)].sort()).toEqual([...COSTUME_PIECES].sort());
  });

  it('can be completed before the finale', () => {
    const late = places.flatMap(({ place }) => place.villagers).filter(
      ({ quest }) => quest?.reward.kind === 'costume' && quest.since?.by === 'deed' && quest.since.deed === 'witch',
    );
    expect(late).toEqual([]);
  });

  it('are found in shops, chests and as rewards', () => {
    expect(wares.length).toBeGreaterThan(0);
    expect(chests.some(({ kind }) => kind === 'costume')).toBe(true);
    expect(rewards.some(({ kind }) => kind === 'costume')).toBe(true);
  });

  it('can be paid with what lies in the chests', () => {
    const coins = chests.reduce((sum, content) => sum + (content.kind === 'coins' ? content.amount : 0), 0);
    expect(wares.reduce((sum, { price }) => sum + price, 0)).toBeLessThan(coins / 2);
  });
});

describe('Shops', () => {
  const wares = places.flatMap(({ id, place }) => place.wares.map((ware) => ({ id, place, ...ware })));

  it.each(wares)('$id: $content can be reached', ({ id, place, position }) => {
    expect(isReached(id, tileAt(place, { x: position.x, y: position.y + place.tileSize }))).toBe(true);
  });

  it('sell no gear that also lies in a chest', () => {
    const found = places.flatMap(({ place }) => place.chests.flatMap(({ content }) => (content.kind === 'gear' ? [content.gear] : [])));
    const sold = wares.flatMap(({ content }) => (content.kind === 'gear' ? [content.gear] : []));
    expect(sold.sort()).toEqual(['longsword', 'wood']);
    expect(sold.filter((gear) => found.includes(gear))).toEqual([]);
  });

  it('sell heart containers that get dearer, as many as fit into three rows on a phone', () => {
    const found = places.flatMap(({ place }) => place.chests.filter(({ content }) => content.kind === 'container'));
    const containers = wares.filter(({ content }) => content.kind === 'container');
    expect(containers).toHaveLength(1);
    const { raise = 0, limit = 0 } = containers[0]?.restock ?? {};
    expect(raise).toBeGreaterThan(0);
    const bosses = places.flatMap(({ place }) => place.monsters.filter(({ spoils }) => spoils));
    expect(BALANCING.combat.maxHealth / 2 + limit + found.length + bosses.length).toBeLessThanOrEqual(18);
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

  const ingredients = new Set<string>(storyIn(PLACES).chapters.flatMap(({ goal }) => (goal.by === 'goods' ? [goal.kind] : [])));

  it('never ask for an ingredient of the story', () => {
    expect(ingredients.size).toBe(3);
    expect(quests.filter(({ kind }) => ingredients.has(kind))).toEqual([]);
  });

  it('need no goods that nobody wants or that are unreachable', () => {
    const useless = goods.filter(
      ({ id, kind, tile }) => kind !== 'key' && (!isReached(id, tile) || !(quests.some((quest) => quest.kind === kind) || ingredients.has(kind))),
    );
    expect(useless).toEqual([]);
  });
});
