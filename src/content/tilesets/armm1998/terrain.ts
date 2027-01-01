export type Side = 'n' | 'e' | 's' | 'w';
export type Diagonal = 'ne' | 'se' | 'sw' | 'nw';

/**
 * Transition from a base ground to another one. The edge lies on the tile of the base ground.
 * The names tell on which side the other ground lies.
 */
export interface TransitionFrames {
  readonly edge: Readonly<Record<Side, number>>;
  /** The other ground touches the tile only at a corner. */
  readonly corner: Readonly<Record<Diagonal, number>>;
  /** The other ground encloses the tile on two sides. */
  readonly bend: Readonly<Record<Diagonal, number>>;
}

export interface TerrainRules {
  /** Fill tile per ground character. */
  readonly fill: Readonly<Partial<Record<string, number>>>;
  /** Ground made of several tiles that repeat, per row and column. */
  readonly patterns?: Readonly<Partial<Record<string, readonly (readonly number[])[]>>>;
  /** Tiles that replace the fill tile now and then, so that large areas do not look uniform. */
  readonly variants?: Readonly<
    Partial<
      Record<
        string,
        {
          readonly frames: readonly number[];
          /** From 0 to 1. */
          readonly share: number;
          /** The whole column gets the same variant, for tiles that belong on top of each other. */
          readonly byColumn?: boolean;
        }
      >
    >
  >;
  /** Grounds with their own transition, per base ground. The first match wins. */
  readonly transitions: readonly {
    readonly base: string;
    /** One or more characters. The first one fills spots without a matching transition. */
    readonly other: string;
    readonly frames: TransitionFrames;
    /** Only the edge without the base ground, to lay over the transition to a third ground. */
    readonly overlay?: TransitionFrames;
  }[];
  /** Stone edge that lies on the shore of `base`, where a quay is planned. */
  readonly quay?: { readonly base: string; readonly other: string; readonly frames: TransitionFrames };
  /** Lies on top of the ground, whatever that is. Its edge covers a part of the tiles around it. */
  readonly laid?: readonly {
    readonly symbol: string;
    /** Stones with gaps show the base ground between them. `frames` repeat per row and column. */
    readonly parts: readonly (readonly { readonly full: number; readonly frames: TransitionFrames }[])[];
  }[];
}

/** Edge and corners from a 3x3 block around the other ground, bends from a 2x2 block. */
function transition(ring: number, bend: number): TransitionFrames {
  const [middle, bottom] = [ring + 40, ring + 80];
  return {
    edge: { s: ring + 1, e: middle, w: middle + 2, n: bottom + 1 },
    corner: { se: ring, sw: ring + 2, ne: bottom, nw: bottom + 2 },
    bend: { nw: bend, ne: bend + 1, sw: bend + 40, se: bend + 41 },
  };
}

/** Shoreline without the land. In the order of `transition`: ring, then bend. */
const SHORELINE: TransitionFrames = {
  corner: { se: 832, sw: 834, ne: 837, nw: 873 },
  edge: { s: 833, e: 835, w: 836, n: 872 },
  bend: { nw: 874, ne: 875, sw: 876, se: 877 },
};

/** Edge of a path without the ground beside it. */
const PATH_EDGE = transition(1070, 1073);

/** One part of the pattern from `scripts/draw-street.mjs`. */
function streetFrames(full: number, first: number): { full: number; frames: TransitionFrames } {
  return {
    full,
    frames: {
      edge: { n: first, e: first + 1, s: first + 2, w: first + 3 },
      corner: { ne: first + 4, se: first + 5, sw: first + 6, nw: first + 7 },
      bend: { ne: first + 8, se: first + 9, sw: first + 10, nw: first + 11 },
    },
  };
}

/** `.` grass, `~` water, `p` path and field, `s` sand, `d` dark grass, `c` square of flagstones,
 * `k` street of single stones. Frames from `overworld`. */
export const OVERWORLD_TERRAIN: TerrainRules = {
  fill: { '.': 0, '~': 283, p: 1201, s: 161, d: 1215, c: 0, k: 0 },
  // Mostly the turned tile, now and then a tuft of grass or a stone
  variants: { p: { frames: [1390, 1391, 1392, 1390, 1391, 1392, 1393, 1390, 1391, 1392, 1394, 1395], share: 0.8 } },
  transitions: [
    { base: '.', other: '~', frames: transition(242, 362), overlay: SHORELINE },
    { base: '.', other: 'p', frames: transition(1160, 1280), overlay: PATH_EDGE },
    { base: '.', other: 's', frames: transition(120, 240) },
    { base: '.', other: 'd', frames: transition(1174, 1294) },
    { base: 's', other: 'p', frames: transition(950, 953), overlay: PATH_EDGE },
    { base: 's', other: '~', frames: transition(255, 375) },
  ],
  quay: {
    base: '.',
    other: '~',
    frames: {
      corner: { se: 1372, sw: 1373, ne: 1374, nw: 1375 },
      edge: { s: 1376, e: 1377, w: 1378, n: 1379 },
      bend: { nw: 1380, ne: 1381, sw: 1382, se: 1383 },
    },
  },
  laid: [
    { symbol: 'k', parts: [[streetFrames(1184, 1185), streetFrames(1224, 1225)], [streetFrames(1402, 1403), streetFrames(1415, 1416)]] },
    { symbol: 'c', parts: [[streetFrames(1368, 1268), streetFrames(1369, 1308)], [streetFrames(1370, 1348), streetFrames(1371, 1428)]] },
  ],
};

/** Small wave on open water, eight pictures. */
export const WAVE_FRAMES = [40, 41, 42, 43, 80, 81, 82, 83] as const;

/** Wall tops have the same frames in `cave` and `interior`: the darkness borders the room. */
const WALL_TOP: TransitionFrames = {
  edge: { s: 82, e: 43, w: 41, n: 2 },
  corner: { se: 4, sw: 5, ne: 44, nw: 45 },
  bend: { nw: 1, ne: 3, sw: 81, se: 83 },
};

/**
 * Caves, drawn with the sheets of the dungeon themes, see `CAVE_SHEETS`.
 * `#` darkness, `.` floor, `,` paved floor, `%` cracked floor, `d` cover like sand, moss or snow,
 * `~` water, `x` chasm, `y` its upper row with the rock face, `i` and `j` the same with only its right or left half, `k` and `l` rim beside it, `w` and `v` upper and lower row of the wall.
 * Ledge: `A` floor, `1` to `9` its edges from the top left to the bottom right,
 * `a` `b` `c` and `D` `E` `F` upper and lower row of the face, `s` `t` `u` stairs.
 */
export const CAVE_TERRAIN: TerrainRules = {
  fill: {
    ...{ '#': 42, '.': 0, '%': 16, d: 261, '~': 321, x: 212, y: 18, i: 392, j: 393, k: 270, l: 271, w: 122, v: 202 },
    ...{ A: 61, 1: 20, 2: 21, 3: 22, 4: 60, 6: 62, 7: 100, 8: 101, 9: 102 },
    ...{ a: 140, b: 141, c: 142, D: 180, E: 181, F: 182, s: 143, t: 144, u: 145 },
  },
  patterns: {
    ',': [
      [263, 264],
      [303, 304],
    ],
  },
  variants: {
    '.': { frames: [265, 266, 267], share: 0.12 },
    w: { frames: [268, 269], share: 0.4, byColumn: true },
    v: { frames: [308, 309], share: 0.4, byColumn: true },
  },
  transitions: [
    { base: '#', other: '.,%d~xyijklwvA12346789abcDEFstu', frames: WALL_TOP },
    { base: '.', other: '~', frames: transition(280, 283) },
    { base: '.', other: 'xyij', frames: transition(171, 174) },
    { base: '.', other: 'd', frames: transition(256, 259) },
  ],
};
/** Ground characters of `CAVE_TERRAIN` that stop the player. */
export const CAVE_SOLID = '#wv~xyij1234679abcDEF';

export const HOUSE_TERRAIN: TerrainRules = {
  fill: { '#': 42, '.': 40, w: 120, v: 200 },
  transitions: [{ base: '#', other: '.wv', frames: WALL_TOP }],
};

export const CASTLE_TERRAIN: TerrainRules = {
  fill: { '#': 42, '.': 0, w: 246, v: 326 },
  transitions: [{ base: '#', other: '.wv', frames: WALL_TOP }],
};

/** Cliffs from `overworld`, each with left end, middle, right end. */
export const CLIFF_FRAMES = {
  top: [440, 441, 442],
  side: [404, 0, 406],
  brink: [444, 445, 446],
  wall: [
    [484, 485, 486],
    [564, 565, 566],
  ],
  shadowBelow: [604, 605, 606],
  shadowBeside: 527,
} as const;
