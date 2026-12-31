import { PROPS, type PlacedProp, type Prop } from '../tilesets/armm1998/props';
import { scatter, type Terrain, type Tile, type TileArea } from './terrain';

/** What the borders need to know about a map that is being assembled. */
export interface Ground {
  readonly terrain: Terrain;
  readonly scenes: readonly { readonly area: TileArea }[];
  /** Current obstacles. */
  readonly solid: readonly (readonly boolean[])[];
  readonly isOccupied: (tile: Tile) => boolean;
}

/** The world ends at rows of these. All of them cover 2 x 2 tiles. */
export type Rim = readonly [Prop, ...Prop[]];

/**
 * Seen from above, the rock at the edge of the world is only a thin line. A row of trees
 * or boulders on it shows that the world ends here. In the north the cliff itself is visible.
 */
export function plantRim({ terrain, isOccupied }: Ground, rim: Rim): PlacedProp[] {
  const { columns, rows } = terrain;
  const spots: Tile[] = [];
  // Every now and then one steps out of line, but never two in a row: the edge stays closed.
  const isFree = (spot: Tile): boolean =>
    square(spot).every(
      ([column, row]) =>
        terrain.wallRow(column, row) === 0 &&
        terrain.at(column, row) === '.' &&
        !isOccupied([column, row]),
    );
  const canStand = (spot: Tile): boolean =>
    isFree(spot) && square(spot).every(([column, row]) => terrain.height(column, row) > 0);
  const add = (index: number, seed: number, [column, row]: Tile, [inX, inY]: Tile): void => {
    const stepped: Tile = [column + inX, row + inY];
    const [alongX, alongY] = [2 * Math.abs(inY), 2 * Math.abs(inX)];
    const isHeld =
      canStand([column - alongX, row - alongY]) && canStand([column + alongX, row + alongY]) && isFree(stepped);
    if (!canStand([column, row])) return;
    spots.push(index % 2 === 1 && isHeld && scatter(index, seed) < 0.75 ? stepped : [column, row]);
  };
  for (let row = 0; row + 2 <= rows; row += 2) {
    // The corners belong to the row in the south.
    const inward = row + 6 <= rows ? 1 : 0;
    add(row / 2, 1, [0, row], [inward, 0]);
    add(row / 2, 2, [columns - 2, row], [-inward, 0]);
  }
  for (let column = 2; column + 4 <= columns; column += 2) {
    add((column - 2) / 2, 3, [column, rows - 2], [0, -1]);
  }
  return spots.map((spot) => ({ prop: pick(rim, spot), column: spot[0], row: spot[1] }));
}

/**
 * The picture ends at the border of a scene. An obstacle right behind it would be an invisible wall,
 * so the visible side gets one, too. Returns the first gaps to close, call it until none are left.
 */
export function closeGaps(ground: Ground, rim: Rim): PlacedProp[] {
  const { terrain, scenes, isOccupied } = ground;
  const sceneOf = ([column, row]: Tile): number =>
    scenes.findIndex(
      ({ area }) =>
        column >= area.column &&
        column < area.column + area.columns &&
        row >= area.row &&
        row < area.row + area.rows,
    );
  const gaps = findGaps(ground, sceneOf);
  const closed = new Set<string>();
  const added: PlacedProp[] = [];
  const place = (prop: Prop, tiles: readonly Tile[]): void => {
    const [corner] = tiles;
    if (!corner) return;
    tiles.forEach((tile) => closed.add(key(tile)));
    added.push({ prop, column: corner[0], row: corner[1] });
  };
  const isGap = (tile: Tile, [dx, dy]: Tile): boolean =>
    gaps.some(({ near, outward }) => key(near) === key(tile) && outward[0] === dx && outward[1] === dy);

  for (const { near, outward } of gaps) {
    if (closed.has(key(near))) continue;
    const [column, row] = near;
    const [dx, dy] = outward;
    const next: Tile = [column + Math.abs(dy), row + Math.abs(dx)];
    const tiles = square([dx > 0 ? column - 1 : column, dy > 0 ? row - 1 : row]);
    const fits = tiles.every(
      (tile) =>
        ground.solid[tile[1]]?.[tile[0]] === false &&
        !isOccupied(tile) &&
        !closed.has(key(tile)) &&
        '.d'.includes(terrain.at(...tile)) &&
        sceneOf(tile) === sceneOf(near),
    );
    if (fits && isGap(next, outward)) place(pick(rim, near), tiles);
    else if (!isOccupied(near)) place(PROPS.stone, [near]);
  }
  return added;
}

interface Gap {
  readonly near: Tile;
  readonly outward: Tile;
}

/** Walkable tiles at a border with an obstacle right behind it. */
function findGaps({ terrain, solid }: Ground, sceneOf: (tile: Tile) => number): Gap[] {
  const reached = reachable(terrain, solid);
  const gaps: Gap[] = [];
  terrain.each((column, row) => {
    if (!reached.has(key([column, row]))) return;
    for (const outward of SIDES) {
      const far: Tile = [column + outward[0], row + outward[1]];
      if (solid[far[1]]?.[far[0]] === true && sceneOf(far) !== sceneOf([column, row])) {
        gaps.push({ near: [column, row], outward });
      }
    }
  });
  return gaps;
}

const SIDES: readonly Tile[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

/** Everything connected to a path. Pockets inside a forest do not matter. */
function reachable(terrain: Terrain, solid: Ground['solid']): Set<string> {
  const seen = new Set<string>();
  const open: Tile[] = [];
  const visit = (tile: Tile): void => {
    if (solid[tile[1]]?.[tile[0]] !== false || seen.has(key(tile))) return;
    seen.add(key(tile));
    open.push(tile);
  };
  terrain.each((column, row, symbol) => {
    if (symbol === 'p') visit([column, row]);
  });
  for (let tile = open.pop(); tile; tile = open.pop()) {
    for (const [dx, dy] of SIDES) visit([tile[0] + dx, tile[1] + dy]);
  }
  return seen;
}

function pick(rim: Rim, [column, row]: Tile): Prop {
  return rim[Math.floor(scatter(column, row) * rim.length)] ?? rim[0];
}

/** The 2 x 2 tiles from this corner on. */
function square([column, row]: Tile): Tile[] {
  return [[column, row], [column + 1, row], [column, row + 1], [column + 1, row + 1]];
}

function key([column, row]: Tile): string {
  return `${String(column)},${String(row)}`;
}
