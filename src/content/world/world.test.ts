import { describe, expect, it } from 'vitest';
import { BALANCING } from '../balancing';
import { PEOPLE } from '../people';
import { contains, type Area, type Place, type Point } from '../../core/place';
import { createInitialState, step } from '../../core/simulation';
import { PROPS, type Prop } from '../tilesets/armm1998/props';
import { CAVE_TERRAIN, OVERWORLD_TERRAIN } from '../tilesets/armm1998/terrain';
import { DUNGEONS } from './dungeons';
import { MAPS, OVERWORLD, PLACES, spotInScene, START } from './index';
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

/** Alle Kacheln, die vom Start aus zu Fuß und durch Türen erreichbar sind, je Ort. */
function explore(): Map<string, Set<string>> {
  const reached = new Map(places.map(({ id }) => [id, new Set<string>()]));
  const open: { id: string; tile: Tile }[] = [];
  const visit = (id: string, tile: Tile): void => {
    const [column, row] = tile;
    const seen = reached.get(id);
    if (seen && !seen.has(name(tile)) && PLACES[id]?.solid[row]?.[column] === false) {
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

const reached = explore();
const isReached = (id: string, tile: Tile): boolean => reached.get(id)?.has(name(tile)) ?? false;

describe('Karten', () => {
  it.each(places)('$id: Szenen decken die Karte ohne Lücke und Überlappung ab', ({ id, place }) => {
    const { scenes, solid, tileSize } = place;
    const covering = solid.flatMap((line, row) =>
      line.map((isSolid, column) => {
        const point = { x: column * tileSize, y: row * tileSize };
        const count = scenes.filter((scene) => contains(scene, point)).length;
        // Im Raster eines Dungeons darf ein Platz ohne Raum bleiben, wenn dort nur Fels ist.
        return count === 0 && isSolid && id in DUNGEONS ? 1 : count;
      }),
    );
    expect(new Set(covering)).toEqual(new Set([1]));
  });

  it.each(places)('$id: Der Rand ist geschlossen', ({ id, place }) => {
    const [columns, rows] = [place.solid[0]?.length ?? 0, place.solid.length];
    const open = [...(reached.get(id) ?? [])].filter((tile) => {
      const [column = 0, row = 0] = tile.split(',').map(Number);
      return column === 0 || row === 0 || column === columns - 1 || row === rows - 1;
    });
    expect(open).toEqual([]);
  });

  it.each(places)('$id: Alle Münzen sind erreichbar', ({ id, place }) => {
    const lost = place.coins.map((coin) => tileAt(place, coin)).filter((tile) => !isReached(id, tile));
    expect(lost).toEqual([]);
  });

  it.each(places)('$id: Alle Bewohner lassen sich ansprechen', ({ id, place }) => {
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

  it.each(maps)('$id: Gegenstände bleiben in ihrer Szene', ({ map }) => {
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

  it.each(maps)('$id: Feste Gegenstände und Figuren überlappen nicht', ({ map }) => {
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

  it.each(maps)('$id: Flache Dekoration liegt auf dem passenden Boden', ({ map }) => {
    const water = map.sheet === 'cave' ? CAVE_TERRAIN.fill['~'] : OVERWORLD_TERRAIN.fill['~'];
    const floating = new Set<Prop>([
      PROPS.lily,
      PROPS.lilySmall,
      PROPS.lilies,
      PROPS.waterRocks,
      PROPS.waterStone,
      PROPS.waterPebbles,
      PROPS.caveWaterStone,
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

  it('Auf Straßen stehen nur Landmarken, um die man herumgeht', () => {
    const roads = createOverworld();
    const blocking = maps
      .filter(({ id }) => id === OVERWORLD)
      .flatMap(({ map }) => map.props)
      .filter(({ prop }) => prop !== PROPS.fountain && prop !== PROPS.statue && !prop.flat)
      .flatMap(({ prop, column, row }) =>
        (prop.footprint ?? []).flatMap((line, dy) =>
          Array.from(line).flatMap((mark, dx) =>
            mark === '#' && roads.at(column + dx, row + dy) === 'p' ? [name([column + dx, row + dy])] : [],
          ),
        ),
      );
    expect(blocking).toEqual([]);
  });
});

describe('Szenen', () => {
  const scenes = maps.flatMap(({ id, map }) => map.scenes.map((scene) => ({ place: id, ...scene })));

  it('haben eindeutige Namen', () => {
    expect(new Set(scenes.map(({ id }) => id)).size).toBe(scenes.length);
  });

  it.each(scenes)('$id ist erreichbar', ({ place, area }) => {
    const inside = [...(reached.get(place) ?? [])].filter((tile) => {
      const [column = 0, row = 0] = tile.split(',').map(Number);
      return contains({ x: area.column, y: area.row, width: area.columns, height: area.rows }, { x: column, y: row });
    });
    expect(inside.length).toBeGreaterThan(20);
  });

  it.each(scenes)('$id lässt sich zum Ansehen direkt öffnen', ({ id, place }) => {
    const spot = spotInScene(id);
    const target = PLACES[place];
    expect(spot && target && isReached(place, tileAt(target, spot.position))).toBe(true);
  });
});

describe('Türen', () => {
  const config = { ...BALANCING, places: PLACES, start: START };
  const doors = places.flatMap(({ id, place }) =>
    place.doors.map((door) => ({ from: id, to: door.target.place, door })),
  );

  it.each(doors)('$from nach $to: führt hin und auf demselben Weg zurück', ({ from, door }) => {
    // Vor die Tür stellen und in ihre Richtung laufen, bis sie auslöst.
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

// Dass sich Tore vor einem Mitbringsel öffnen lassen, prüft der Löser in `population.test.ts`.
describe('Aufgaben der Bewohner', () => {
  const villagers = places.flatMap(({ place }) => place.villagers);
  const goods = places.flatMap(({ id, place }) =>
    place.goods.map(({ kind, position }) => ({ id, kind, tile: tileAt(place, position) })),
  );
  const quests = villagers.flatMap(({ id, quest }) => (quest ? [{ id, ...quest }] : []));

  it('gehören zu Bewohnern, die genau einmal in der Welt stehen', () => {
    expect(villagers.map(({ id }) => id).sort()).toEqual(Object.keys(PEOPLE).sort());
  });

  it.each(quests)('$id: Es liegt genug davon bereit', ({ kind }) => {
    const wanted = quests.filter((quest) => quest.kind === kind).reduce((sum, { amount }) => sum + amount, 0);
    const found = goods.filter((item) => item.kind === kind && isReached(item.id, item.tile));
    expect(found.length).toBeGreaterThanOrEqual(wanted);
  });

  it.each(quests)('$id: Die Belohnung ist klein, aber nicht leer', ({ reward }) => {
    const amount = reward.kind === 'coins' ? reward.amount : 1;
    expect(amount).toBeGreaterThan(0);
    expect(amount).toBeLessThanOrEqual(20);
  });

  it('kommen ohne Mitbringsel aus, die niemand braucht oder die unerreichbar liegen', () => {
    const useless = goods.filter(
      ({ id, kind, tile }) => !isReached(id, tile) || !quests.some((quest) => quest.kind === kind),
    );
    expect(useless).toEqual([]);
  });
});
