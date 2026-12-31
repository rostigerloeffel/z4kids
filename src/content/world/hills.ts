import { noise, scatter, type Hill, type Terrain, type Tile } from './terrain';

/** Rows that always remain of a hill. */
const CORE = 2;
/** Length of a bulge in tiles. */
const BULGE = 3.5;

/** How many tiles are missing above and below, per column counted from the corner. */
interface Cuts {
  readonly top: readonly number[];
  readonly bottom: readonly number[];
}

interface Plan {
  readonly columns: number;
  readonly rows: number;
  readonly height: (column: number, row: number) => number;
}

/**
 * Mountains are planned as rectangles. Wind and water have rounded their corners and eaten bays
 * into their edges. They only get smaller, so nothing in front of them is ever buried. A cliff
 * keeps its place wherever an object leans against it, like the entrance of a cave.
 */
export function carveHills(
  terrain: Terrain,
  isOccupied: (tile: Tile) => boolean,
  isKept = isOccupied,
): void {
  const wasCliff = new Set<string>();
  terrain.each((column, row) => {
    if (terrain.isCliff(column, row)) wasCliff.add(key([column, row]));
  });
  const { hills } = terrain;
  // The planned heights, before anything is carved.
  const planned = Array.from({ length: terrain.rows }, (_, row) =>
    Array.from({ length: terrain.columns }, (__, column) => terrain.height(column, row)),
  );
  const plan: Plan = {
    columns: terrain.columns,
    rows: terrain.rows,
    // Outside the map the rock continues.
    height: (column, row) => planned[row]?.[column] ?? Infinity,
  };
  terrain.flatten();
  // From the top down: a step needs its wall and a ledge on the hill below it.
  for (const hill of [...hills].sort((a, b) => b.height - a.height)) {
    const cuts = cutsOf(hill, plan, isOccupied);
    const { column, row, columns, rows, height } = hill;
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < columns; x++) {
        const isCut =
          y < (cuts.top[x] ?? 0) || y >= rows - (cuts.bottom[x] ?? 0);
        const tile: Tile = [column + x, row + y];
        if (!isCut || carries(terrain, tile, height)) {
          terrain.lift(tile[0], tile[1], height);
        }
      }
    }
  }
  closeSlits(terrain, plan);
  uncover(terrain, wasCliff);
  growLedges(terrain, isKept);
}

/** A wall takes two rows and one of ground in front of it. Where that does not fit, the rock stays whole. */
const SLIT = 3;

function closeSlits(terrain: Terrain, plan: Plan): void {
  for (let changed = true; changed; ) {
    changed = false;
    terrain.each((column, row) => {
      const above = terrain.height(column, row - 1);
      if (row === 0 || above <= terrain.height(column, row)) return;
      for (let length = 1; length <= SLIT && row + length < terrain.rows; length++) {
        const level = Math.min(above, terrain.height(column, row + length));
        const slit = Array.from({ length }, (_, i) => row + i);
        if (!slit.every((r) => terrain.height(column, r) < level && plan.height(column, r) >= level)) continue;
        slit.forEach((r) => {
          terrain.lift(column, r, level);
        });
        changed = true;
        return;
      }
    });
  }
}

interface Ledge {
  readonly rows: number;
  /** Columns it steps out of the rock. */
  readonly reach: number;
}

/** Still fits between things that stand close to the rock. */
const SMALL_LEDGE: Ledge = { rows: 2, reach: 2 };

/** Along the sides of the world the rock would be one long line, so ledges step out of it. */
function growLedges(terrain: Terrain, isKept: (tile: Tile) => boolean): void {
  const isFree = (column: number, row: number): boolean =>
    terrain.at(column, row) === '.' &&
    !terrain.isCliff(column, row) &&
    !terrain.isRoad(column, row) &&
    !isKept([column, row]);
  for (const inward of [1, -1] as const) {
    const border = inward > 0 ? 0 : terrain.columns - 1;
    for (let row = 4; row + 6 < terrain.rows; row++) {
      const edge = edgeOfRock(terrain, border, row, inward);
      // Where forest or sea bounds the world there is no rock to step out.
      if (edge === border) continue;
      const large: Ledge = {
        rows: 3 + Math.floor(scatter(row, inward + 5) * 4),
        reach: 2 + Math.floor(scatter(row, inward + 9) * 2),
      };
      const fits = ({ rows, reach }: Ledge): boolean =>
        Array.from({ length: rows + 4 }, (_, i) => row - 1 + i).every(
          (near) =>
            edgeOfRock(terrain, border, near, inward) === edge &&
            // The wall below the ledge takes two rows, in front of it one can still walk.
            Array.from({ length: reach + 1 }, (_, i) => edge + inward * i).every((column) => isFree(column, near)),
        );
      const ledge = [large, SMALL_LEDGE].find(fits);
      if (!ledge) continue;
      const { rows, reach } = ledge;
      for (let i = 0; i < rows * reach; i++) {
        const [out, down] = [i % reach, Math.floor(i / reach)];
        // The outermost column is shorter, that rounds the ledge.
        if (out === 2 && (down === 0 || down === rows - 1)) continue;
        terrain.lift(edge + inward * out, row + down, 1);
      }
      row += rows + 4 + Math.floor(scatter(row, inward + 13) * 5);
    }
  }
}

/** First column without rock, seen from the border of the world. */
function edgeOfRock(terrain: Terrain, border: number, row: number, inward: 1 | -1): number {
  let column = border;
  while (terrain.height(column, row) > 0 && Math.abs(column - border) < 12) column += inward;
  return column;
}

function cutsOf(hill: Hill, plan: Plan, isOccupied: (tile: Tile) => boolean): Cuts {
  const { column, row, columns, rows, height } = hill;
  // Low ledges are details themselves.
  if (rows <= CORE || columns <= CORE) return { top: [], bottom: [] };
  const [atNorth, atSouth] = [row === 0, row + rows >= plan.rows];
  const depth = Math.floor((rows - CORE) / (atNorth || atSouth ? 1 : 2));
  const radius = Math.min(5, 0.45 * columns, 0.9 * rows);
  const isEdgeOfWorld = (x: number): boolean => column + x < 3 || column + x >= plan.columns - 3;

  /** A corner is only rounded as far as no other rock continues there. */
  const freeRows = (outside: number, from: number, step: 1 | -1): number => {
    let free = 0;
    while (free < rows && plan.height(outside, from + step * free) < height) free++;
    return free;
  };
  const cut = (seed: number, from: number, step: 1 | -1, isKept: (x: number) => boolean): number[] => {
    const [west, east] = [freeRows(column - 1, from, step), freeRows(column + columns, from, step)];
    return calm(
      Array.from({ length: columns }, (_, x) => {
        const corner = Math.max(
          Math.min(roundOff(x, radius), west),
          Math.min(roundOff(columns - 1 - x, radius), east),
        );
        const wind = noise((column + x) / BULGE, seed);
        // A thin ridge has room for one tile only, there the bays have to alternate.
        const isBay = wind + 0.4 * Math.sin((column + x) / 0.9 + seed) > 0.5;
        const bay = depth > 1 ? Math.floor(wind * (step > 0 ? 1.8 : 2.6)) : Number(isBay);
        return isKept(x) ? 0 : Math.min(corner + bay, depth);
      }),
      isKept,
    );
  };
  const seed = scatter(column, row) * 100;
  const leans = (x: number): boolean =>
    [x - 1, x, x + 1].some((near) => [0, 1].some((down) => isOccupied([column + near, row + rows + down])));
  return {
    top: atNorth ? [] : cut(seed, row, 1, isEdgeOfWorld),
    bottom: atSouth ? [] : cut(seed + 7, row + rows - 1, -1, (x) => isEdgeOfWorld(x) || leans(x)),
  };
}

/** Missing tiles at this distance from a corner. */
function roundOff(distance: number, radius: number): number {
  const inside = radius - distance - 0.5;
  return inside <= 0 ? 0 : Math.round(radius - Math.sqrt(radius ** 2 - inside ** 2));
}

/** A notch or tooth of a single tile has no fitting picture, it follows its neighbors. */
function calm(cuts: readonly number[], isKept: (index: number) => boolean): number[] {
  const result = [...cuts];
  for (let i = 1; i + 1 < result.length; i++) {
    const [before = 0, here = 0, after = 0] = result.slice(i - 1, i + 2);
    if (!isKept(i) && (here > Math.max(before, after) || here < Math.min(before, after))) {
      result[i] = here > before ? Math.max(before, after) : Math.min(before, after);
    }
  }
  return result;
}

/** Whether a higher step stands here or needs this tile for its wall and a ledge around it. */
function carries(terrain: Terrain, [column, row]: Tile, height: number): boolean {
  for (let up = 0; up <= 3; up++) {
    for (const side of [-1, 0, 1]) {
      if (terrain.height(column + side, row - up) > height) return true;
    }
  }
  return false;
}

/** Where a cliff has vanished, the sand or water in front of it continues. */
function uncover(terrain: Terrain, wasCliff: Set<string>): void {
  let open: Tile[] = [];
  terrain.each((column, row, symbol) => {
    const isBare = wasCliff.has(key([column, row])) && !terrain.isCliff(column, row);
    if (isBare && symbol === '.') open.push([column, row]);
  });
  const waiting = new Set(open.map(key));
  for (let changed = true; changed; ) {
    changed = false;
    open = open.filter((tile) => {
      const [column, row] = tile;
      const around: Tile[] = [[column, row + 1], [column + 1, row], [column - 1, row]];
      const source = around.find(
        (near) =>
          !waiting.has(key(near)) &&
          !terrain.isCliff(...near) &&
          // Water only rises up to the foot of the rock, it does not run along it.
          (near[1] > row ? 's~' : 's').includes(terrain.at(...near)),
      );
      if (!source) return true;
      terrain.set(column, row, terrain.at(...source));
      waiting.delete(key(tile));
      changed = true;
      return false;
    });
  }
}

function key([column, row]: Tile): string {
  return `${String(column)},${String(row)}`;
}
