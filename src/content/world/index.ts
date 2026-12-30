import type { Door, Place, Spot } from '../../core/place';
import { OVERWORLD_TERRAIN } from '../tilesets/armm1998/terrain';
import { assemble, TILE_SIZE, tileCenter, type PlaceMap } from './assemble';
import { INTERIORS } from './interiors';
import { createOverworld } from './overworld';
import { COAST } from './regions/coast';
import { FARMLAND } from './regions/farmland';
import { FOREST } from './regions/forest';
import { MOUNTAINS } from './regions/mountains';
import { VALLEY } from './regions/valley';

export const OVERWORLD = 'overworld';

/** Verbindet eine Türkachel der Außenwelt mit dem Ausgang eines Innenraums. */
interface Passage {
  readonly scene: string;
  /** Türkachel, gezählt ab der Ecke der Szene. Betreten wird sie von unten. */
  readonly column: number;
  readonly row: number;
  readonly columns: number;
  readonly interior: keyof typeof INTERIORS;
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
];

const overworld = assemble(OVERWORLD, createOverworld(), OVERWORLD_TERRAIN, '~', [
  ...MOUNTAINS,
  ...FOREST,
  ...VALLEY,
  ...FARMLAND,
  ...COAST,
]);

export const MAPS: Readonly<Partial<Record<string, PlaceMap>>> = {
  [OVERWORLD]: overworld,
  ...Object.fromEntries(Object.entries(INTERIORS).map(([id, { map }]) => [id, map])),
};

/** Tiefe des Streifens vor einer Tür, in dem sie auslöst. */
const TRIGGER_DEPTH = TILE_SIZE / 2;
/** So weit darf man neben der Tür stehen. */
const TRIGGER_MARGIN = 3;

function doorsOf(id: string): Door[] {
  return PASSAGES.flatMap(({ scene, interior, exit, ...local }): Door[] => {
    const origin = overworld.scenes.find((candidate) => candidate.id === scene)?.area;
    const inside = INTERIORS[interior].exits[exit];
    if (!origin || !inside) {
      throw new Error(`Der Durchgang von "${scene}" nach "${interior}" hat kein Ziel.`);
    }
    const outside = {
      column: origin.column + local.column,
      row: origin.row + local.row,
      columns: local.columns,
    };
    if (id === OVERWORLD) {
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
          target: { place: OVERWORLD, position, facing: 'down' },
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

export const PLACES: Readonly<Partial<Record<string, Place>>> = Object.fromEntries(
  Object.entries(MAPS).flatMap(([id, map]) =>
    map
      ? [
          [
            id,
            {
              tileSize: TILE_SIZE,
              solid: map.solid,
              scenes: map.scenes.map(({ area }) => ({
                x: area.column * TILE_SIZE,
                y: area.row * TILE_SIZE,
                width: area.columns * TILE_SIZE,
                height: area.rows * TILE_SIZE,
              })),
              coins: map.coins.map(([column, row]) => tileCenter(column, row)),
              doors: doorsOf(id),
            },
          ],
        ]
      : [],
  ),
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
