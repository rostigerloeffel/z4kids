import type { SheetName } from '../index';

/** An object made of one or more tiles. */
export interface Prop {
  readonly sheet: SheetName;
  /** Frames per row. */
  readonly frames: readonly (readonly number[])[];
  /**
   * One character per column in each row: `#` solid, `o` walkable despite the ground, `.` like the ground,
   * `^` crown of a tree, `arrangeTrees` decides whether one can stand below it. Without it the object lies flat on the ground. One can stand behind rows with `.`.
   */
  readonly footprint?: readonly string[];
  /** Every row stands on its own, e.g. a fence around a bed one can enter. Otherwise all rows cover together. */
  readonly isOpen?: boolean;
  /** Lies below the characters although it has a `footprint`, e.g. a bridge. */
  readonly flat?: boolean;
  /** Marks the tiles on which bushes can grow, one character per column in each row: `#`. */
  readonly soil?: readonly string[];
  /** Grows like `PROPS.bush` and can be cut. */
  readonly isHedge?: boolean;
  /** Stands on something, e.g. a plate on a table: how many rows further down that one ends. */
  readonly lift?: number;
  /** Frame distance between the pictures of an animation. */
  readonly animation?: readonly number[];
  /** Fire that lights its surroundings: its middle from the top left corner and how far it shines, in pixels. */
  readonly light?: Light;
}

export interface Light {
  readonly x: number;
  readonly y: number;
  readonly radius: number;
}

/** Position on a map: the tile of the top left corner. */
export interface PlacedProp {
  readonly prop: Prop;
  readonly column: number;
  readonly row: number;
}

const COLUMNS = { overworld: 40, interior: 40, cave: 40, objects: 33, nature: 6, cavern: 16, bridges: 16, magic: 16, costumes: 4, fishing: 16, flames: 4, furniture: 16, village: 16 } as const;
type BlockSheet = keyof typeof COLUMNS;

/** Lower edge of what a row of the object belongs to, in rows of the map. Flat things lie at 0. */
export function baseOf({ prop, row }: PlacedProp, offset: number): number {
  // A bit in front of what carries it.
  if (prop.lift !== undefined) return row + prop.frames.length + prop.lift + 0.01;
  if (prop.flat ?? !prop.footprint) return 0;
  return row + (prop.isOpen ? offset + 1 : prop.frames.length);
}

/** The same object several times side by side. */
function repeat({ frames, footprint, ...rest }: Prop, times: number): Prop {
  return {
    ...rest,
    frames: frames.map((line) => Array.from({ length: times }, () => line).flat()),
    ...(footprint && { footprint: footprint.map((line) => line.repeat(times)) }),
  };
}

/** Connected section. Solid from row `solidFrom` on, flat without it. */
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

/** Tree of a forest. One can stand behind it, or `arrangeTrees` lets another one close up. */
function forestBlock(sheet: BlockSheet, first: number): Prop {
  return { ...block(sheet, first, 2, 2, 0), footprint: ['^^', '##'] };
}

/** House without a drawn door, with a closed wooden door. */
function closedHouse(): Prop {
  const { frames, ...rest } = block('overworld', 11, 5, 5, 1);
  return {
    ...rest,
    frames: frames.map((line, row) =>
      line.map((frame, column) => (column === 2 && row >= 3 ? 177 + (row - 3) * 40 : frame)),
    ),
  };
}

/** Continuous fence of at least two tiles. */
export function fence(columns: number): Prop {
  return {
    sheet: 'overworld',
    frames: [[760, ...Array.from({ length: columns - 2 }, () => 684), 761]],
    footprint: ['#'.repeat(columns)],
  };
}

/** Bed with a fence around it, at least 5 x 3 tiles. In the south a gap of `entry` tiles leads inside. */
export function fencedBed(columns: number, rows: number, entry = 1): Prop {
  const inner = columns - 2;
  const gate = Math.floor((columns - entry) / 2);
  const top = [682, ...Array.from({ length: inner }, () => 684), 683];
  const side = [724, ...Array.from({ length: inner }, () => -1), 724];
  const bottom = Array.from({ length: columns }, (_, column) => {
    if (entry === 0 && column > 0 && column < columns - 1) return 684;
    if (column === 0) return 722;
    if (column === columns - 1) return 723;
    if (column >= gate && column < gate + entry) return -1;
    return column === gate - 1 ? 761 : column === gate + entry ? 760 : 684;
  });
  const frames = [top, ...Array.from({ length: rows - 2 }, () => side), bottom];
  return {
    sheet: 'overworld',
    frames,
    footprint: frames.map((tiles) => tiles.map((frame) => (frame < 0 ? '.' : '#')).join('')),
    isOpen: true,
  };
}

/** Front garden: like `fencedBed`, but the wall of the house closes it in the north. */
export function frontGarden(columns: number, rows: number): Prop {
  const { frames, footprint = [], ...rest } = fencedBed(columns, rows + 1);
  return { ...rest, frames: frames.slice(1), footprint: footprint.slice(1) };
}

/** Low stone wall of at least two tiles, a border that one sees over. */
export function lowWall(columns: number): Prop {
  return {
    sheet: 'village',
    frames: [[236, ...Array.from({ length: columns - 2 }, () => 237), 238]],
    footprint: ['#'.repeat(columns)],
  };
}

/** Clipped hedge, straight and at least two tiles long. */
export function longHedge(length: number, isUpright = false): Prop {
  const inner = Array.from({ length: length - 2 }, () => (isUpright ? 561 : 522));
  const frames = isUpright ? [560, ...inner, 600].map((frame) => [frame]) : [[640, ...inner, 641]];
  return { sheet: 'overworld', frames, footprint: frames.map((tiles) => '#'.repeat(tiles.length)), isHedge: true };
}

/** Clipped hedge around a bed, at least 4 x 4 tiles. In the south a gap of `entry` tiles leads inside. */
export function hedgedBed(columns: number, rows: number, entry = 1): Prop {
  const inner = columns - 2;
  const gate = Math.floor((columns - entry) / 2);
  const top = [521, ...Array.from({ length: inner }, () => 522), 523];
  const side = [561, ...Array.from({ length: inner }, () => -1), 563];
  const bottom = Array.from({ length: columns }, (_, column) => {
    if (column >= gate && column < gate + entry) return -1;
    return column === 0 ? (gate === 1 ? 600 : 601) : column === columns - 1 ? (gate === 1 ? 600 : 603) : column === gate - 1 ? 641 : column === gate + entry ? 640 : 602;
  });
  const frames = [top, ...Array.from({ length: rows - 2 }, () => side), bottom];
  return {
    sheet: 'overworld',
    frames,
    footprint: frames.map((tiles) => tiles.map((frame) => (frame < 0 ? '.' : '#')).join('')),
    isOpen: true,
    isHedge: true,
  };
}

const line = (first: number, length: number): number[] => Array.from({ length }, (_, i) => first + i);

/** Bridge from north to south, two tiles wide between its railings. Both ends rest on land. */
export function woodenBridge(rows: number): Prop {
  return {
    sheet: 'bridges',
    frames: [line(0, 4), ...Array.from({ length: rows - 2 }, () => line(16, 4)), line(32, 4)],
    footprint: Array.from({ length: rows }, () => '#oo#'),
    flat: true,
  };
}

/** Like `woodenBridge`, but it ends in the water. The posts below the end take up another row. */
export function jetty(rows: number): Prop {
  const { frames, footprint = [], ...rest } = woodenBridge(rows);
  return {
    ...rest,
    frames: [...frames.slice(0, -1), line(4, 4), line(20, 4)],
    footprint: [...footprint, '....'],
  };
}

/** Bridge in a cave over `length` tiles. A row for railings and banks surrounds the planks. */
export function plankBridgeDown(length: number): Prop {
  return {
    ...woodenBridge(length + 2),
    footprint: ['....', ...Array.from({ length }, () => '#oo#'), '....'],
  };
}

/** Like `plankBridgeDown`, but from west to east and as wide as the road. */
export function plankBridge(length: number, width = 2): Prop {
  const planks = `.${'o'.repeat(length)}.`;
  const rail = `.${'#'.repeat(length)}.`;
  return {
    sheet: 'bridges',
    // The posts stand in the last row of planks.
    frames: [8, ...Array.from({ length: width - 1 }, () => 24), 40, 56].map((first) => [
      first,
      ...Array.from({ length }, () => first + 1),
      first + 2,
    ]),
    footprint: [rail, ...Array.from({ length: width }, () => planks), rail],
    flat: true,
  };
}

export const PROPS = {
  house: block('overworld', 6, 5, 5, 1),
  closedHouse: closedHouse(),
  /** The same house, everybody in the village knows theirs by the roof. */
  blueHouse: block('village', 0, 5, 5, 1),
  redHouse: block('village', 5, 5, 5, 1),
  /** With a chimney. */
  greenHouse: block('village', 10, 5, 5, 1),
  /** Low, its door is in the middle of four rows. */
  purpleCottage: block('village', 80, 5, 4, 1),
  /** Nearly twice as wide as a house. */
  yellowHall: block('village', 224, 9, 5, 1),
  /** Its door is the tile in the middle. */
  shed: block('village', 90, 3, 5, 1),
  /** Stands on both sides where a street enters the village or a square. */
  gatePillar: block('village', 239, 1, 2, 1),
  nest: block('village', 216, 1, 1, 0),
  /** Hangs on the front of a house. */
  tailorSign: { ...block('costumes', 13, 1, 1), lift: 1 },
  shopSign: { ...block('costumes', 15, 1, 1), lift: 1 },
  herbSign: { ...block('costumes', 14, 1, 1), lift: 1 },
  tower: block('overworld', 840, 3, 7, 1),
  /** Stands in front of a `castleWall`, which already makes it solid. */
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
  tree: block('overworld', 645, 2, 2, 1),
  /** For dense forest: there is no way through between the crowns. */
  forestTree: forestBlock('overworld', 645),
  magicTree: forestBlock('objects', 412),
  pine: forestBlock('nature', 0),
  cactus: forestBlock('nature', 2),
  smallCactus: block('nature', 10, 1, 1, 0),
  bush: block('overworld', 562, 1, 1, 0),
  hedge: block('overworld', 640, 2, 1, 0),
  tallBush: block('overworld', 560, 1, 2, 0),
  /** Bare branches that only fire removes. Mix both. */
  thicket: block('magic', 37, 1, 1, 0),
  thicketWide: block('magic', 38, 1, 1, 0),
  stump: block('overworld', 151, 2, 2, 0),
  trunk: block('overworld', 203, 3, 1, 0),
  rocks: block('overworld', 44, 2, 2, 1),
  /** Has the colors of the land, like all rocks. */
  boulder: block('overworld', 830, 2, 2, 0),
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
  blueFlowers: block('village', 208, 1, 1),
  blueFlowersPair: block('village', 209, 1, 1),
  redFlowers: block('village', 210, 1, 1),
  redFlowersPair: block('village', 211, 1, 1),
  yellowFlowers: block('village', 212, 1, 1),
  yellowFlowersPair: block('village', 213, 1, 1),
  pinkFlowers: block('village', 214, 1, 1),
  pinkFlowersPair: block('village', 215, 1, 1),
  lily: block('overworld', 3, 1, 1),
  /** Floats on the water. */
  boat: block('village', 268, 3, 2),
  reeds: block('village', 300, 1, 1),
  lilySmall: block('overworld', 2, 1, 1),
  lilies: block('overworld', 4, 2, 1),
  cabbages: block('overworld', 1360, 1, 1),
  corn: block('overworld', 1361, 1, 1),
  tomatoes: block('overworld', 1400, 1, 1),

  fountain: { ...block('overworld', 382, 3, 3, 1), animation: [0, 3, 6] },
  statue: block('overworld', 1248, 2, 3, 1),
  bench: block('overworld', 188, 3, 2, 1),
  stall: block('overworld', 898, 5, 6, 2),
  /** Bursts under every weapon. Full crates with vegetables do not. */
  crate: block('furniture', 187, 1, 1, 0),
  barrel: block('overworld', 33, 1, 2, 1),
  /** The tileset also has frames for stacks (34). They lack their upper half when used alone. */
  barrels: repeat(block('overworld', 33, 1, 2, 1), 2),
  sack: block('overworld', 32, 1, 1, 0),
  cornCrate: block('overworld', 826, 1, 2, 1),
  cabbageCrate: block('overworld', 827, 1, 2, 1),
  tomatoCrate: block('overworld', 828, 1, 2, 1),
  coal: block('overworld', 932, 2, 2, 0),
  coalSmall: block('overworld', 931, 1, 1, 0),
  pot: block('objects', 13, 1, 1, 0),

  caveRocks: block('cave', 207, 2, 2, 0),
  caveStone: block('cave', 166, 1, 1, 0),
  cavePebbles: block('cave', 125, 1, 1),
  caveIdol: block('cave', 8, 1, 3, 1),
  caveWaterStone: block('cave', 368, 1, 1),
  /** Torch on a wall. */
  candle: { ...block('flames', 0, 1, 2), animation: [0, 1, 2, 3], light: { x: 8, y: 12, radius: 30 } },

  /** The following cave objects only exist in the sheets of the dungeon themes. */
  pillar: block('cave', 24, 1, 2, 1),
  brokenPillar: block('cave', 65, 1, 1, 0),
  relief: block('cave', 29, 1, 2),
  tile: block('cave', 59, 1, 1),
  /** Stairwells in the wall. One walks into the lower row. */
  stairsUp: { ...block('cave', 147, 2, 2), footprint: ['##', 'oo'], flat: true },
  stairsDown: { ...block('cave', 149, 2, 2), footprint: ['##', 'oo'], flat: true },

  rail: block('cavern', 0, 1, 1),
  railDown: block('cavern', 1, 1, 1),
  /** From above to the right, from above to the left, both at once. Drawn by `scripts/draw-rails.mjs`. */
  railTopRightJoin: block('cavern', 16, 1, 1),
  railTopLeftJoin: block('cavern', 17, 1, 1),
  railJunction: block('cavern', 18, 1, 1),
  /** Dark way into the mountain in front of a wall, the posts stand before whoever comes out. */
  tunnelDark: { ...block('cavern', 99, 3, 2), flat: true },
  tunnel: block('cavern', 96, 3, 2),
  cart: block('cavern', 4, 2, 2, 1),
  timber: block('cavern', 6, 4, 2),
  goldOre: block('cavern', 10, 1, 1),
  gemOre: block('cavern', 11, 1, 1),
  iceSpikes: block('cavern', 14, 1, 1, 0),
  crystalBlue: block('cavern', 32, 2, 2, 1),
  crystalPink: block('cavern', 34, 2, 2, 1),
  crystalBlueSmall: block('cavern', 36, 1, 1, 0),
  crystalPinkSmall: block('cavern', 37, 1, 1, 0),
  glowShrooms: block('cavern', 38, 2, 2, 1),
  hangingRoots: block('cavern', 40, 2, 2),
  urn: block('cavern', 46, 1, 1, 0),
  glowShroom: block('cavern', 52, 1, 1, 0),
  lightRay: block('cavern', 62, 2, 3),
  snowRock: block('cavern', 64, 2, 2, 1),
  sandRock: block('cavern', 66, 2, 2, 1),
  bannerBlue: block('cavern', 69, 1, 2),
  bannerRed: block('cavern', 70, 1, 2),
  seaweed: block('cavern', 71, 1, 1),
  coral: block('cavern', 72, 1, 1, 0),
  starfish: block('cavern', 73, 1, 1),
  brazier: { ...block('cavern', 74, 1, 2, 1), animation: [0, 1, 2, 3], light: { x: 8, y: 11, radius: 46 } },

  fishBucket: block('fishing', 22, 1, 1, 0),

  rug: block('interior', 280, 3, 3),
  table: block('interior', 50, 3, 3, 0),
  laidTable: block('interior', 53, 3, 3, 0),
  bedYellow: block('interior', 56, 1, 3, 0),
  bedPurple: block('interior', 59, 1, 3, 0),
  /** Named after the side of the table they stand on. */
  chairWest: block('interior', 176, 1, 3, 1),
  chairEast: block('interior', 178, 1, 3, 1),
  /** Waits for the fire staff wherever it stands. */
  fireplace: block('interior', 412, 2, 3, 0),
  /** The same with a fire in it. Whoever lights the cold one gets to see its last row. */
  warmFireplace: { ...block('furniture', 176, 2, 3, 0), animation: [0, 2, 4, 6], light: { x: 16, y: 40, radius: 46 } },
  /** Slabs on a wooden floor for an open fire. */
  hearth: { ...block('furniture', 184, 3, 2), flat: true, light: { x: 24, y: 10, radius: 40 } },
  plant: block('interior', 488, 1, 2, 1),
  leafPot: block('interior', 451, 1, 1, 0),
  window: block('interior', 169, 2, 2),
  picture: block('interior', 9, 1, 2),
  landscape: block('interior', 12, 2, 1),
  nightSky: block('interior', 14, 2, 1),
  portrait: block('interior', 402, 1, 2),
  seaChart: block('interior', 404, 1, 2),

  /** Shelves and counters by what is in them. The empty ones of the tileset look deserted. */
  shelfGoods: block('furniture', 0, 3, 3, 0),
  shelfFood: block('furniture', 3, 3, 3, 0),
  shelfCloth: block('furniture', 6, 3, 3, 0),
  shelfCaravan: block('furniture', 9, 3, 3, 0),
  shelfHerbs: block('furniture', 12, 3, 3, 0),
  bookshelf: block('furniture', 148, 3, 2, 0),
  counterFood: block('furniture', 48, 3, 3, 0),
  rugRed: block('furniture', 54, 3, 3),
  rugBlue: block('furniture', 57, 3, 3),
  rugPurple: block('furniture', 60, 3, 3),
  /** Lies inside in front of the door. */
  doormat: block('furniture', 144, 2, 1),
  /** Sleeps and breathes slowly. */
  cat: { ...block('furniture', 104, 1, 1, 0), animation: [0, 0, 0, 0, 0, 1, 1, 1, 1] },
  appleBasket: block('furniture', 106, 1, 1, 0),
  woolBasket: block('furniture', 107, 1, 1, 0),
  breadBasket: block('furniture', 108, 1, 1, 0),
  bucket: block('furniture', 109, 1, 1, 0),
  stool: block('furniture', 110, 1, 1, 0),
  /** Lean against a wall, their upper half covers it. Low ones fit below a window. */
  firewood: block('furniture', 112, 2, 2, 1),
  dresser: block('furniture', 114, 2, 2, 1),
  dressForm: block('furniture', 116, 1, 2, 1),
  clothRolls: block('furniture', 117, 1, 2, 1),
  clock: block('furniture', 118, 1, 2, 1),
  fishingRods: block('furniture', 119, 1, 2, 1),
  broom: block('furniture', 120, 1, 2, 1),
  skis: block('furniture', 121, 1, 2, 1),
  spinningWheel: block('furniture', 146, 2, 2, 1),
  /** Hang on a wall. */
  hangingHerbs: block('furniture', 122, 2, 1),
  hangingPans: block('furniture', 124, 2, 1),
  coatHooks: block('furniture', 126, 2, 1),
  wallShelf: block('furniture', 138, 2, 1),
  mountedFish: block('furniture', 140, 2, 1),
  saw: block('furniture', 142, 2, 1),
  // For tables and counters, see `lift`.
  bread: block('furniture', 96, 1, 1),
  cheese: block('furniture', 97, 1, 1),
  fruitBowl: block('furniture', 98, 1, 1),
  map: block('furniture', 99, 1, 1),
  sewing: block('furniture', 100, 1, 1),
  mortar: block('furniture', 101, 1, 1),
  teapot: block('furniture', 102, 1, 1),
  cake: block('furniture', 103, 1, 1),
  jugs: block('interior', 250, 1, 1),
  plate: block('interior', 252, 1, 1),
  meal: block('interior', 254, 1, 1),
  plates: block('interior', 328, 1, 1),
  cups: block('interior', 329, 1, 1),
  openBook: block('interior', 373, 1, 1),
  glasses: block('interior', 410, 1, 1),
  candlestick: { ...block('flames', 8, 1, 1), animation: [0, 1, 2, 3], light: { x: 8, y: 4, radius: 22 } },
  blueFlower: block('interior', 489, 1, 1),
} as const satisfies Record<string, Prop>;

/** Bed of soil with a frayed edge of one tile all around. `columns` and `rows` count without the edge. */
export function soilBed(columns: number, rows: number): Prop {
  const part = (index: number, count: number): number => (index === 0 ? 0 : index > count ? 2 : 1);
  const line = (row: number): number[] =>
    Array.from({ length: columns + 2 }, (_, column) => 48 + 16 * part(row, rows) + part(column, columns));
  return {
    sheet: 'magic',
    frames: Array.from({ length: rows + 2 }, (_, row) => line(row)),
    soil: Array.from({ length: rows + 2 }, (_, row) =>
      row === 0 || row > rows ? '' : ` ${'#'.repeat(columns)}`,
    ),
  };
}

/** Red carpet of any size from two tiles on, made of the parts of `rugRed`. */
export function carpet(columns: number, rows: number): Prop {
  const part = (index: number, count: number): number => (index === 0 ? 0 : index === count - 1 ? 2 : 1);
  return {
    sheet: 'furniture',
    frames: Array.from({ length: rows }, (_, row) =>
      Array.from({ length: columns }, (__, column) => PROPS.rugRed.frames[part(row, rows)]?.[part(column, columns)] ?? -1),
    ),
  };
}

/** Castle wall with battlements and walkway. */
export function castleWall(columns: number): Prop {
  const rows = [23, 63, 103, 143, 183, 223];
  return {
    sheet: 'overworld',
    frames: rows.map((middle) => Array.from({ length: columns }, () => middle)),
    footprint: rows.map((_, row) => (row === 0 ? '.' : '#').repeat(columns)),
  };
}

/** Bend in the wind. */
export const SWAYING_PROPS: readonly Prop[] = [
  PROPS.flowers,
  PROPS.flower,
  PROPS.flowersDense,
  PROPS.flowersSmall,
  PROPS.flowersPair,
  PROPS.blueFlowers,
  PROPS.blueFlowersPair,
  PROPS.redFlowers,
  PROPS.redFlowersPair,
  PROPS.yellowFlowers,
  PROPS.yellowFlowersPair,
  PROPS.pinkFlowers,
  PROPS.pinkFlowersPair,
];
