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
  /** Grounds with their own transition, per base ground. The first match wins. */
  readonly transitions: readonly {
    readonly base: string;
    /** One or more characters. The first one fills spots without a matching transition. */
    readonly other: string;
    readonly frames: TransitionFrames;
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

/** `.` grass, `~` water, `p` path and field, `s` sand, `d` dark grass. Frames from `overworld`. */
export const OVERWORLD_TERRAIN: TerrainRules = {
  fill: { '.': 0, '~': 283, p: 1201, s: 161, d: 1215 },
  transitions: [
    { base: '.', other: '~', frames: transition(242, 362) },
    { base: '.', other: 'p', frames: transition(1160, 1280) },
    { base: '.', other: 's', frames: transition(120, 240) },
    { base: '.', other: 'd', frames: transition(1174, 1294) },
    { base: 's', other: '~', frames: transition(255, 375) },
  ],
};

/** Wall tops have the same frames in `cave` and `interior`: the darkness borders the room. */
const WALL_TOP: TransitionFrames = {
  edge: { s: 82, e: 43, w: 41, n: 2 },
  corner: { se: 4, sw: 5, ne: 44, nw: 45 },
  bend: { nw: 1, ne: 3, sw: 81, se: 83 },
};

/** `#` darkness, `.` floor, `~` water, `w` and `v` upper and lower row of the wall. */
export const CAVE_TERRAIN: TerrainRules = {
  fill: { '#': 42, '.': 0, '~': 321, w: 122, v: 202 },
  transitions: [
    { base: '#', other: '.wv', frames: WALL_TOP },
    { base: '.', other: '~', frames: transition(280, 283) },
  ],
};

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
