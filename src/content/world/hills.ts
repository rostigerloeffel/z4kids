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
export function carveHills(terrain: Terrain, isOccupied: (tile: Tile) => boolean): void {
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
  uncover(terrain, wasCliff);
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
        const bay = Math.floor(noise((column + x) / BULGE, seed) * (step > 0 ? 1.8 : 2.6));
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
