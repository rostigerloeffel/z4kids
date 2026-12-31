import type { Door, Place, Point, Spot } from '../../core/place';
import { personOf } from '../people';
import { OVERWORLD_TERRAIN } from '../tilesets/armm1998/terrain';
import { assemble, TILE_SIZE, tileCenter, type PlaceMap } from './assemble';
import { DUNGEONS } from './dungeons';
import { INTERIORS } from './interiors';
import { createOverworld } from './overworld';
import { AUTUMN, createAutumn } from './regions/autumn';
import { COAST } from './regions/coast';
import { createDesert, DESERT } from './regions/desert';
import { FARMLAND } from './regions/farmland';
import { FOREST } from './regions/forest';
import { MOUNTAINS } from './regions/mountains';
import { createSnow, SNOW } from './regions/snow';
import { VALLEY } from './regions/valley';
import type { Tile } from './terrain';

export const OVERWORLD = 'overworld';

/** Alles, wohin eine Tür oder ein Höhleneingang führt. */
const INDOORS = { ...INTERIORS, ...DUNGEONS };

/** Verbindet eine Türkachel draußen mit dem Ausgang eines Innenraums. */
interface Passage {
  readonly scene: string;
  /** Türkachel, gezählt ab der Ecke der Szene. Betreten wird sie von unten. */
  readonly column: number;
  readonly row: number;
  readonly columns: number;
  readonly interior: keyof typeof INDOORS;
  readonly exit: number;
}

const PASSAGES: readonly Passage[] = [
  { scene: 'village', column: 5, row: 7, columns: 1, interior: 'home', exit: 0 },
  { scene: 'village', column: 24, row: 7, columns: 1, interior: 'shop', exit: 0 },
  { scene: 'village', column: 6, row: 23, columns: 1, interior: 'elder', exit: 0 },
  { scene: 'farm', column: 23, row: 10, columns: 1, interior: 'farmhouse', exit: 0 },
  { scene: 'fishing-bay', column: 14, row: 5, columns: 1, interior: 'hut', exit: 0 },
  { scene: 'castle', column: 16, row: 11, columns: 2, interior: 'castle-hall', exit: 0 },
  { scene: 'mountain-lake', column: 16, row: 7, columns: 1, interior: 'crystal-cave', exit: 0 },
  { scene: 'waterfall', column: 9, row: 8, columns: 1, interior: 'crystal-cave', exit: 1 },
  { scene: 'hills', column: 27, row: 9, columns: 1, interior: 'mine', exit: 0 },
  { scene: 'cliff-beach', column: 28, row: 8, columns: 1, interior: 'beach-cave', exit: 0 },
  // Übergänge in die anderen Länder
  { scene: 'waterfall', column: 38, row: 9, columns: 1, interior: 'frost-tunnel', exit: 0 },
  { scene: 'snow-village', column: 12, row: 10, columns: 1, interior: 'frost-tunnel', exit: 1 },
  { scene: 'dune-coast', column: 10, row: 8, columns: 1, interior: 'beach-cave', exit: 1 },
  { scene: 'autumn-hamlet', column: 10, row: 9, columns: 1, interior: 'mine', exit: 1 },
  { scene: 'snow-village', column: 28, row: 11, columns: 1, interior: 'snow-lodge', exit: 0 },
  { scene: 'ice-temple-gate', column: 18, row: 9, columns: 1, interior: 'ice-temple', exit: 0 },
  { scene: 'caravan-camp', column: 22, row: 7, columns: 1, interior: 'caravan-house', exit: 0 },
  { scene: 'sand-temple-gate', column: 18, row: 10, columns: 1, interior: 'sand-temple', exit: 0 },
  { scene: 'autumn-hamlet', column: 29, row: 10, columns: 1, interior: 'herb-house', exit: 0 },
  { scene: 'lookout', column: 14, row: 16, columns: 1, interior: 'root-cave', exit: 0 },
];

/** Jedes Land ist eine eigene Karte mit eigenem Klima. Dazwischen liegt immer ein Berg. */
const LANDS: Readonly<Record<string, PlaceMap>> = {
  [OVERWORLD]: assemble(OVERWORLD, createOverworld(), OVERWORLD_TERRAIN, '~', [
    ...MOUNTAINS,
    ...FOREST,
    ...VALLEY,
    ...FARMLAND,
    ...COAST,
  ]),
  snow: assemble('snow', createSnow(), OVERWORLD_TERRAIN, '~', SNOW),
  desert: assemble('desert', createDesert(), OVERWORLD_TERRAIN, '~', DESERT),
  autumn: assemble('autumn', createAutumn(), OVERWORLD_TERRAIN, '~', AUTUMN),
};

export const MAPS: Readonly<Partial<Record<string, PlaceMap>>> = {
  ...LANDS,
  ...Object.fromEntries(Object.entries(INDOORS).map(([id, { map }]) => [id, map])),
};

/** Tiefe des Streifens vor einer Tür, in dem sie auslöst. */
const TRIGGER_DEPTH = TILE_SIZE / 2;
/** So weit darf man neben der Tür stehen. */
const TRIGGER_MARGIN = 3;

function doorsOf(id: string): Door[] {
  return PASSAGES.flatMap(({ scene, interior, exit, ...local }): Door[] => {
    const [land, origin] =
      Object.entries(LANDS)
        .map(([name, map]) => [name, map.scenes.find((candidate) => candidate.id === scene)?.area] as const)
        .find(([, area]) => area) ?? [];
    const inside = INDOORS[interior].exits[exit];
    if (!land || !origin || !inside) {
      throw new Error(`Der Durchgang von "${scene}" nach "${interior}" hat kein Ziel.`);
    }
    const outside = {
      column: origin.column + local.column,
      row: origin.row + local.row,
      columns: local.columns,
    };
    if (id === land) {
      const position = tileCenter(inside.column + (inside.columns - 1) / 2, inside.row - 1);
      return [
        {
          trigger: strip(outside, (outside.row + 1) * TILE_SIZE),
          direction: 'up',
          target: { place: interior, position, facing: 'up' },
        },
      ];
    }
    if (id === interior) {
      const position = tileCenter(outside.column + (outside.columns - 1) / 2, outside.row + 1);
      return [
        {
          trigger: strip(inside, (inside.row + 1) * TILE_SIZE - TRIGGER_DEPTH),
          direction: 'down',
          target: { place: land, position, facing: 'down' },
        },
      ];
    }
    return [];
  });
}

function strip(tiles: { column: number; columns: number }, y: number): Door['trigger'] {
  return {
    x: tiles.column * TILE_SIZE - TRIGGER_MARGIN,
    y,
    width: tiles.columns * TILE_SIZE + 2 * TRIGGER_MARGIN,
    height: TRIGGER_DEPTH,
  };
}

function createPlace(id: string, map: PlaceMap): Place {
  const center = ([column, row]: Tile): Point => tileCenter(column, row);
  const switchIndex = (name: string): number => {
    const index = map.switches.findIndex((item) => item.id === name);
    if (index < 0) throw new Error(`Den Schalter "${name}" gibt es in "${id}" nicht.`);
    return index;
  };
  return {
    tileSize: TILE_SIZE,
    solid: map.solid,
    low: map.low,
    scenes: map.scenes.map(({ area }) => ({
      x: area.column * TILE_SIZE,
      y: area.row * TILE_SIZE,
      width: area.columns * TILE_SIZE,
      height: area.rows * TILE_SIZE,
    })),
    coins: map.coins.map(center),
    doors: doorsOf(id),
    monsters: map.monsters.map(({ kind, tile }) => ({ kind, position: center(tile) })),
    switches: map.switches.map(({ kind, tile }) => ({ kind, position: center(tile) })),
    gates: map.gates.map(({ tiles, lock }) => ({
      tiles: tiles.map(center),
      opens:
        typeof lock === 'string'
          ? { by: lock }
          : { by: 'switches', switches: lock.map(switchIndex) },
    })),
    blocks: map.blocks.map(center),
    chests: map.chests.map(({ tile, content }) => ({ position: center(tile), content })),
    goods: map.goods.map(({ kind, tile }) => ({ kind, position: center(tile) })),
    villagers: map.figures.map(({ person, column, row }) => {
      const { quest } = personOf(person);
      return { id: person, position: center([column, row]), ...(quest && { quest }) };
    }),
  };
}

export const PLACES: Readonly<Partial<Record<string, Place>>> = Object.fromEntries(
  Object.entries(MAPS).flatMap(([id, map]) => (map ? [[id, createPlace(id, map)]] : [])),
);

/** Das Spiel beginnt vor dem eigenen Haus. */
export const START: Spot = { place: OVERWORLD, position: tileCenter(37, 37), facing: 'down' };

/** Freie Stelle nahe der Mitte einer Szene, zum direkten Ansehen beim Entwickeln. */
export function spotInScene(id: string): Spot | undefined {
  for (const [place, map] of Object.entries(MAPS)) {
    const area = map?.scenes.find((scene) => scene.id === id)?.area;
    if (!map || !area) continue;
    const middle = [area.column + area.columns / 2, area.row + area.rows / 2] as const;
    const distance = (column: number, row: number): number =>
      Math.hypot(column - middle[0], row - middle[1]);
    const free = map.solid
      .flatMap((line, row) => line.map((solid, column) => ({ solid, column, row })))
      .filter(
        ({ solid, column, row }) =>
          !solid &&
          column > area.column &&
          column < area.column + area.columns - 1 &&
          row > area.row &&
          row < area.row + area.rows - 1,
      )
      .sort((a, b) => distance(a.column, a.row) - distance(b.column, b.row))[0];
    return free && { place, position: tileCenter(free.column, free.row), facing: 'down' };
  }
  return undefined;
}
