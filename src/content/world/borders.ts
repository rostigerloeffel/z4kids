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
/** Where nothing bigger fits. */
const STONES: Rim = [PROPS.stone, PROPS.stones];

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
    scenes.findIndex(({ area }) => contains(area, [column, row]));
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
    else if (!isOccupied(near)) place(pick(STONES, near), [near]);
  }
  return added;
}

/** Whoever crosses a border needs so much room behind it. Less is no scene to walk into. */
export const CROSSING_DEPTH = 3;
/** Narrower nooks are harmless, longer ones are lanes along the border. */
export const LANE_LENGTH = 3;
/** So many tiles may get lost behind a closed lane, as long as nothing is there. */
const POCKET = 24;

/**
 * On a narrow lane along a border the picture would pan back and forth with every step to the side.
 * Returns what closes the first lane, call it until none are left. Lanes that lead somewhere stay open.
 */
export function closeLanes(ground: Ground, rim: Rim): PlacedProp[] {
  for (const lane of findLanes(ground)) {
    const added = fillLane(ground, rim, lane);
    const filled = new Set(added.flatMap(({ prop, column, row }) => coveredBy(prop, [column, row])).map(key));
    if (filled.size > 0 && !cutsOff(ground, lane, filled)) return added;
  }
  return [];
}

/** Tiles right at a border, all on the side with little room. */
type Lane = readonly Tile[];

function findLanes({ terrain, scenes, solid }: Ground): Lane[] {
  const lanes: Lane[] = [];
  const reached = reachable(terrain, solid);
  const isFree = (tile: Tile): boolean => reached.has(key(tile));
  for (const { area } of scenes) {
    const { column: left, row: top, columns, rows } = area;
    const isInside = ([column, row]: Tile): boolean =>
      column >= left && column < left + columns && row >= top && row < top + rows;
    for (const [dx, dy] of SIDES) {
      const length = dx === 0 ? columns : rows;
      const edge = (index: number): Tile =>
        dx === 0
          ? [left + index, dy > 0 ? top + rows - 1 : top]
          : [dx > 0 ? left + columns - 1 : left, top + index];
      const isShallow = ([column, row]: Tile): boolean => {
        if (!isFree([column, row]) || !isFree([column + dx, row + dy])) return false;
        if (terrain.isRoad(column, row) || terrain.isRoad(column + dx, row + dy)) return false;
        return Array.from({ length: CROSSING_DEPTH }, (_, step): Tile => [column - dx * step, row - dy * step]).some(
          (tile) => !isInside(tile) || !isFree(tile),
        );
      };
      let lane: Tile[] = [];
      for (let index = 0; index <= length; index++) {
        if (index < length && isShallow(edge(index))) {
          lane.push(edge(index));
          continue;
        }
        if (lane.length >= LANE_LENGTH) lanes.push(lane);
        lane = [];
      }
    }
  }
  return lanes;
}

/** Trees where they fit, stones in between. */
function fillLane({ terrain, scenes, solid, isOccupied }: Ground, rim: Rim, lane: Lane): PlacedProp[] {
  const taken = new Set<string>();
  const canFill = (tile: Tile): boolean =>
    solid[tile[1]]?.[tile[0]] === false && !isOccupied(tile) && !terrain.isRoad(...tile) && !taken.has(key(tile));
  const inLane = new Set(lane.map(key));
  const added: PlacedProp[] = [];
  for (const tile of lane) {
    if (!canFill(tile)) continue;
    const [column, row] = tile;
    const corner = ([[column, row], [column - 1, row], [column, row - 1]] as const).find((spot) => {
      const tiles = square(spot);
      return (
        tiles.filter((other) => inLane.has(key(other))).length === 2 &&
        tiles.every((other) => canFill(other) && '.d'.includes(terrain.at(...other))) &&
        scenes.some(({ area }) => tiles.every((other) => contains(area, other)) && contains(area, tile))
      );
    });
    const prop = corner ? pick(rim, corner) : pick(STONES, tile);
    const [left, top] = corner ?? tile;
    coveredBy(prop, [left, top]).forEach((other) => taken.add(key(other)));
    added.push({ prop, column: left, row: top });
  }
  return added;
}

/** Whether something worth a walk could no longer be reached. */
function cutsOff({ terrain, solid, isOccupied }: Ground, lane: Lane, filled: ReadonlySet<string>): boolean {
  const isFree = (tile: Tile): boolean => solid[tile[1]]?.[tile[0]] === false;
  const before = spread(lane.slice(0, 1), isFree);
  const parts: Tile[][] = [];
  const seen = new Set<string>();
  for (const tile of before.values()) {
    if (seen.has(key(tile)) || filled.has(key(tile))) continue;
    const part = spread([tile], (next) => isFree(next) && !filled.has(key(next)));
    part.forEach((_, id) => seen.add(id));
    parts.push([...part.values()]);
  }
  const [, ...lost] = parts.sort((a, b) => b.length - a.length);
  return lost.some(
    (part) => part.length > POCKET || part.some((tile) => isOccupied(tile) || terrain.at(...tile) === 'p'),
  );
}

function coveredBy({ frames }: Prop, [column, row]: Tile): Tile[] {
  return frames.flatMap((line, dy) => line.map((_, dx): Tile => [column + dx, row + dy]));
}

function contains(area: TileArea, [column, row]: Tile): boolean {
  return column >= area.column && column < area.column + area.columns && row >= area.row && row < area.row + area.rows;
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
function reachable(terrain: Terrain, solid: Ground['solid']): ReadonlyMap<string, Tile> {
  const paths: Tile[] = [];
  terrain.each((column, row, symbol) => {
    if (symbol === 'p') paths.push([column, row]);
  });
  return spread(paths, ([column, row]) => solid[row]?.[column] === false);
}

/** All free tiles connected to the first ones. */
function spread(from: readonly Tile[], isFree: (tile: Tile) => boolean): ReadonlyMap<string, Tile> {
  const seen = new Map<string, Tile>();
  const open: Tile[] = [];
  const visit = (tile: Tile): void => {
    if (!isFree(tile) || seen.has(key(tile))) return;
    seen.set(key(tile), tile);
    open.push(tile);
  };
  from.forEach(visit);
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
