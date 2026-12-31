import { noise, scatter, type Terrain, type Tile } from './terrain';

/** Length of a bulge in tiles. */
const BULGE = 2.6;
/** Free floor that always remains in front of a bulge. */
const SPACE = 2;
const CORNER_PASSES = 3;

/**
 * Natural caves have no straight walls: rock bulges into the room by one tile here and there.
 * Runs before the walls are raised. `isKept` protects everything one uses and its surroundings.
 */
export function roughenRock(terrain: Terrain, isKept: (tile: Tile) => boolean): void {
  growBulges(terrain, isKept);
  for (let pass = 0; pass < CORNER_PASSES; pass++) fillCorners(terrain, isKept, pass);
}

/** Right angles look built. Rubble in the corners turns them into irregular slopes. */
function fillCorners(terrain: Terrain, isKept: (tile: Tile) => boolean, pass: number): void {
  const isRock = (column: number, row: number): boolean => terrain.at(column, row) === '#';
  const isFree = (column: number, row: number): boolean =>
    terrain.at(column, row) === '.' && !isKept([column, row]);
  const isOpen = (column: number, row: number): boolean => !isRock(column, row);
  const filled: Tile[] = [];
  terrain.each((column, row) => {
    if (!isFree(column, row) || scatter(column + pass, row + 0.4) > 0.75) return;
    for (const inward of [1, -1]) {
      if (!isRock(column - inward, row)) continue;
      // Whoever walks along the slope still finds two free tiles beside and in front of it.
      const hasSpace = (down: 1 | -1): boolean =>
        [1, 2, 3].every((far) => isOpen(column + inward * far, row) && isOpen(column, row + down * far));
      const isBottom = isRock(column, row + 1) && hasSpace(-1);
      // Above, the wall of two rows moves down with the corner.
      const isTop =
        isRock(column, row - 1) &&
        [1, 2, 3].every((down) => isFree(column, row + down)) &&
        [1, 2].every((far) => isOpen(column + inward * far, row + 3)) &&
        hasSpace(1);
      if (isBottom || isTop) {
        filled.push([column, row]);
        return;
      }
    }
  });
  filled.forEach(([column, row]) => {
    terrain.set(column, row, '#');
  });
}

function growBulges(terrain: Terrain, isKept: (tile: Tile) => boolean): void {
  const isFloor = (column: number, row: number): boolean =>
    terrain.at(column, row) === '.' && !isKept([column, row]);
  const isRock = (column: number, row: number): boolean => terrain.at(column, row) === '#';
  const bulges: Tile[] = [];
  const isBulge = (along: number, seed: number): boolean => noise(along / BULGE, seed) > 0.47;

  terrain.each((column, row, symbol) => {
    if (symbol === '~' && !isKept([column, row])) {
      // Shores follow the rock below them, no wall appears there.
      const isShore = isRock(column, row + 1) && [1, 2, 3].every((up) => terrain.at(column, row - up) === '~');
      if (isShore && isBulge(column, row)) bulges.push([column, row]);
    }
    if (symbol !== '.') return;
    const line = (dx: number, dy: number, length: number): boolean =>
      Array.from({ length }, (_, i) => isFloor(column + dx * i, row + dy * i)).every(Boolean);
    // Above, the two rows of the wall move down together with the rock.
    const isNorth = isRock(column, row - 1) && line(0, 1, 3 + SPACE);
    const isSouth = isRock(column, row + 1) && line(0, -1, 1 + SPACE);
    // Beside, a wall of two rows appears below the bulge.
    const isSide = (inward: 1 | -1): boolean =>
      isRock(column - inward, row) &&
      isRock(column - inward, row + 1) &&
      [0, 1, 2, 3].every((down) =>
        Array.from({ length: 1 + SPACE }, (_, i) => isFloor(column + inward * i, row + down)).every(Boolean),
      );
    const seed = scatter(Math.floor(column / 16), Math.floor(row / 14)) * 50;
    if (
      (isNorth && isBulge(column, seed + 1)) ||
      (isSouth && isBulge(column, seed + 2)) ||
      (isSide(1) && isBulge(row, seed + 3)) ||
      (isSide(-1) && isBulge(row, seed + 4))
    ) {
      bulges.push([column, row]);
    }
  });
  // A single tooth has no fitting picture.
  const keys = new Set(bulges.map(([column, row]) => `${String(column)},${String(row)}`));
  bulges
    .filter(([column, row]) =>
      [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx = 0, dy = 0]) =>
        keys.has(`${String(column + dx)},${String(row + dy)}`),
      ),
    )
    .forEach(([column, row]) => {
      terrain.set(column, row, '#');
    });
}
