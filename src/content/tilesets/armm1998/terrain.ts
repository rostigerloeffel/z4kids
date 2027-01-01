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
  /** Lies on top of the ground, whatever that is. Its edge covers a part of the tiles around it. */
  readonly laid?: { readonly symbol: string; readonly frames: TransitionFrames };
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

/** `.` grass, `~` water, `p` path and field, `s` sand, `d` dark grass, `c` cobbles. Frames from `overworld`. */
export const OVERWORLD_TERRAIN: TerrainRules = {
  fill: { '.': 0, '~': 283, p: 1201, s: 161, d: 1215, c: 496 },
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
  laid: { symbol: 'c', frames: transition(455, 575) },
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
 * `~` water, `x` chasm, `y` its upper row with the rock face, `k` and `l` rim beside it, `w` and `v` upper and lower row of the wall.
 * Ledge: `A` floor, `1` to `9` its edges from the top left to the bottom right,
 * `a` `b` `c` and `D` `E` `F` upper and lower row of the face, `s` `t` `u` stairs.
 */
export const CAVE_TERRAIN: TerrainRules = {
  fill: {
    ...{ '#': 42, '.': 0, '%': 16, d: 261, '~': 321, x: 212, y: 18, k: 270, l: 271, w: 122, v: 202 },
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
    { base: '#', other: '.,%d~xyklwvA12346789abcDEFstu', frames: WALL_TOP },
    { base: '.', other: '~', frames: transition(280, 283) },
    { base: '.', other: 'xy', frames: transition(171, 174) },
    { base: '.', other: 'd', frames: transition(256, 259) },
  ],
};
/** Ground characters of `CAVE_TERRAIN` that stop the player. */
export const CAVE_SOLID = '#wv~xy1234679abcDEF';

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
