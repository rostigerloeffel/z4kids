export type Side = 'n' | 'e' | 's' | 'w';
export type Diagonal = 'ne' | 'se' | 'sw' | 'nw';

/**
 * Übergang von einem Grundboden zu einem anderen. Der Rand liegt auf der Kachel des Grundbodens.
 * Die Namen sagen, auf welcher Seite der andere Boden liegt.
 */
export interface TransitionFrames {
  readonly edge: Readonly<Record<Side, number>>;
  /** Der andere Boden berührt die Kachel nur an einer Ecke. */
  readonly corner: Readonly<Record<Diagonal, number>>;
  /** Der andere Boden umschließt die Kachel an zwei Seiten. */
  readonly bend: Readonly<Record<Diagonal, number>>;
}

export interface TerrainRules {
  /** Gefüllte Kachel je Bodenzeichen. */
  readonly fill: Readonly<Partial<Record<string, number>>>;
  /** Je Grundboden die Böden mit eigenem Übergang. Der erste Treffer gewinnt. */
  readonly transitions: readonly {
    readonly base: string;
    /** Ein oder mehrere Zeichen. Das erste füllt Stellen ohne passenden Übergang. */
    readonly other: string;
    readonly frames: TransitionFrames;
  }[];
}

/** Rand und Ecken aus einem 3x3-Block um den anderen Boden, Biegungen aus einem 2x2-Block. */
function transition(ring: number, bend: number): TransitionFrames {
  const [middle, bottom] = [ring + 40, ring + 80];
  return {
    edge: { s: ring + 1, e: middle, w: middle + 2, n: bottom + 1 },
    corner: { se: ring, sw: ring + 2, ne: bottom, nw: bottom + 2 },
    bend: { nw: bend, ne: bend + 1, sw: bend + 40, se: bend + 41 },
  };
}

/** `.` Gras, `~` Wasser, `p` Weg und Acker, `s` Sand, `d` dunkles Gras. Frames aus `overworld`. */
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

/** Mauerkronen haben in `cave` und `interior` dieselben Frames: Das Dunkel grenzt an den Raum. */
const WALL_TOP: TransitionFrames = {
  edge: { s: 82, e: 43, w: 41, n: 2 },
  corner: { se: 4, sw: 5, ne: 44, nw: 45 },
  bend: { nw: 1, ne: 3, sw: 81, se: 83 },
};

/** `#` Dunkel, `.` Boden, `~` Wasser, `w` und `v` obere und untere Reihe der Wand. */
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

/** Klippen aus `overworld`, jeweils linkes Ende, Mitte, rechtes Ende. */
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
