import type { SheetName } from '../index';

/** Ein Gegenstand aus einer oder mehreren Kacheln. */
export interface Prop {
  readonly sheet: SheetName;
  /** Frames je Zeile. */
  readonly frames: readonly (readonly number[])[];
  /**
   * Je Zeile ein Zeichen pro Spalte: `#` fest, `o` begehbar trotz Untergrund, `.` wie der Untergrund.
   * Ohne Angabe liegt der Gegenstand flach am Boden. Hinter Zeilen mit `.` kann man stehen.
   */
  readonly footprint?: readonly string[];
  /** Liegt unter den Figuren, obwohl ein `footprint` angegeben ist, z. B. eine Brücke. */
  readonly flat?: boolean;
  /** Abstand der Frames zwischen den Bildern einer Animation. */
  readonly animation?: readonly number[];
}

const COLUMNS = { overworld: 40, interior: 40, cave: 40, objects: 33, nature: 6 } as const;
type BlockSheet = keyof typeof COLUMNS;

/** Zusammenhängender Ausschnitt. Ab Zeile `solidFrom` ist er fest, ohne Angabe liegt er flach. */
function block(
  sheet: BlockSheet,
  first: number,
  columns: number,
  rows: number,
  solidFrom?: number,
): Prop {
  const frames = Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (__, column) => first + row * COLUMNS[sheet] + column),
  );
  return solidFrom === undefined
    ? { sheet, frames }
    : {
        sheet,
        frames,
        footprint: frames.map((line, row) => (row < solidFrom ? '.' : '#').repeat(line.length)),
      };
}

/** Haus ohne eingezeichnete Tür mit geschlossener Holztür. */
function closedHouse(): Prop {
  const { frames, ...rest } = block('overworld', 11, 5, 5, 1);
  return {
    ...rest,
    frames: frames.map((line, row) =>
      line.map((frame, column) => (column === 2 && row >= 3 ? 177 + (row - 3) * 40 : frame)),
    ),
  };
}

/** Durchgehender Zaun aus mindestens zwei Kacheln. */
export function fence(columns: number): Prop {
  return {
    sheet: 'overworld',
    frames: [[760, ...Array.from({ length: columns - 2 }, () => 684), 761]],
    footprint: ['#'.repeat(columns)],
  };
}

/** Holzsteg von Norden nach Süden, zwei Kacheln breit begehbar, mit Geländer auf jeder Seite. */
export function woodenBridge(rows: number): Prop {
  const line = (first: number): number[] => [first, first + 1, first + 1, first + 2];
  return {
    sheet: 'overworld',
    frames: [line(245), ...Array.from({ length: rows - 2 }, () => line(285)), line(325)],
    footprint: Array.from({ length: rows }, () => '#oo#'),
    flat: true,
  };
}

export const PROPS = {
  house: block('overworld', 6, 5, 5, 1),
  closedHouse: closedHouse(),
  tower: block('overworld', 840, 3, 7, 1),
  /** Steht vor einer `castleWall`, die ihn schon fest macht. */
  castleGate: block('overworld', 1244, 4, 3, 3),
  castleSteps: block('overworld', 1364, 4, 1),
  banner: block('overworld', 1085, 1, 2, 2),
  caveEntrance: { sheet: 'overworld', frames: [[447], [487]], footprint: ['#', '#'] },
  waterfall: {
    sheet: 'overworld',
    frames: [
      [258, 259, 260],
      [298, 299, 300],
      [338, 339, 340],
      [377, 378, 379],
    ],
    footprint: ['###', '###', '###', '...'],
    flat: true,
  },
  /** Von Westen nach Osten. Die Fahrbahn liegt in Zeile 2 und 3. */
  stoneBridge: {
    ...block('overworld', 905, 5, 7),
    footprint: ['.....', '#####', 'ooooo', 'ooooo', '#...#', '#...#', '.....'],
    flat: true,
  },

  tree: block('overworld', 645, 2, 2, 1),
  /** Für dichten Wald: Zwischen den Kronen gibt es kein Durchkommen. */
  forestTree: block('overworld', 645, 2, 2, 0),
  magicTree: block('objects', 412, 2, 2, 0),
  pine: block('nature', 0, 2, 2, 0),
  cactus: block('nature', 2, 2, 2, 0),
  smallCactus: block('nature', 10, 1, 1, 0),
  bush: block('overworld', 562, 1, 1, 0),
  hedge: block('overworld', 640, 2, 1, 0),
  stump: block('overworld', 151, 2, 2, 0),
  trunk: block('overworld', 203, 3, 1, 0),
  rocks: block('overworld', 44, 2, 2, 1),
  boulder: block('objects', 20, 2, 2, 0),
  stone: block('overworld', 208, 1, 1, 0),
  stones: block('overworld', 209, 1, 1, 0),
  pebbles: block('overworld', 210, 1, 1),
  waterRocks: block('overworld', 291, 2, 2),
  waterStone: block('overworld', 411, 1, 1),
  waterPebbles: block('overworld', 414, 1, 1),

  flowers: block('overworld', 320, 1, 1),
  flower: block('overworld', 321, 1, 1),
  flowersDense: block('overworld', 443, 1, 1),
  flowersSmall: block('overworld', 482, 1, 1),
  flowersPair: block('overworld', 483, 1, 1),
  lily: block('overworld', 3, 1, 1),
  lilySmall: block('overworld', 2, 1, 1),
  lilies: block('overworld', 4, 2, 1),
  cabbages: block('overworld', 1360, 1, 1),
  corn: block('overworld', 1361, 1, 1),
  tomatoes: block('overworld', 1400, 1, 1),

  fountain: { ...block('overworld', 382, 3, 3, 1), animation: [0, 3, 6] },
  statue: block('overworld', 1248, 2, 3, 1),
  bench: block('overworld', 188, 3, 2, 1),
  stall: block('overworld', 898, 5, 6, 2),
  crates: block('overworld', 30, 2, 2, 1),
  barrels: block('overworld', 33, 2, 2, 1),
  sack: block('overworld', 32, 1, 1, 0),
  cornCrate: block('overworld', 826, 1, 2, 1),
  cabbageCrate: block('overworld', 827, 1, 2, 1),
  tomatoCrate: block('overworld', 828, 1, 2, 1),
  flowerPot: block('overworld', 35, 1, 1, 0),
  coal: block('overworld', 932, 2, 2, 0),
  coalSmall: block('overworld', 931, 1, 1, 0),
  pot: block('objects', 13, 1, 1, 0),

  caveRocks: block('cave', 207, 2, 2, 0),
  caveStone: block('cave', 166, 1, 1, 0),
  cavePebbles: block('cave', 125, 1, 1),
  caveIdol: block('cave', 8, 1, 3, 1),
  caveWaterStone: block('cave', 368, 1, 1),
  candle: block('cave', 200, 1, 2),

  rug: block('interior', 280, 3, 3),
  table: block('interior', 50, 3, 3, 0),
  laidTable: block('interior', 53, 3, 3, 0),
  bedYellow: block('interior', 56, 1, 3, 0),
  bedPurple: block('interior', 59, 1, 3, 0),
  stool: block('interior', 215, 1, 2, 0),
  bookshelf: block('interior', 483, 3, 2, 0),
  cupboard: block('interior', 366, 3, 3, 0),
  shelf: block('interior', 480, 3, 3, 0),
  counter: block('interior', 290, 3, 3, 0),
  fireplace: block('interior', 412, 2, 3, 0),
  plant: block('interior', 488, 1, 2, 1),
  flowerVase: block('interior', 411, 1, 1, 0),
  leafPot: block('interior', 451, 1, 1, 0),
  window: block('interior', 169, 2, 2),
  picture: block('interior', 9, 1, 2),
  landscape: block('interior', 12, 2, 1),
} as const satisfies Record<string, Prop>;

/** Burgmauer mit Zinnen und Wehrgang. */
export function castleWall(columns: number): Prop {
  const rows = [23, 63, 103, 143, 183, 223];
  return {
    sheet: 'overworld',
    frames: rows.map((middle) => Array.from({ length: columns }, () => middle)),
    footprint: rows.map((_, row) => (row === 0 ? '.' : '#').repeat(columns)),
  };
}


