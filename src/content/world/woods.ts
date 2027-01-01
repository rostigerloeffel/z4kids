import { noise, noise2, scatter, type Tile, type TileArea } from './terrain';

/** Share of an area that trees of 2 x 2 tiles cover when they stand as they like. */
const FULL = 0.8;
/** The edge of a wood reaches up to this far beyond its plan, or stays one tile behind it. */
const FRAY = 5;

/**
 * Corners of trees of 2 x 2 tiles. In a light wood they stand in no rows: each one takes the next free spot
 * in a random order. A dense wood has to be closed although one can walk below the crowns, so it grows in
 * staggered rows. The edge towards the open land frays in both.
 */
export function growWood(
  area: TileArea,
  scene: TileArea,
  density: number,
  isFree: (tile: Tile) => boolean,
): Tile[] {
  const isDense = density > 0.5;
  const spots: { readonly tile: Tile; readonly rank: number; readonly isAtBorder: boolean }[] = [];
  const right = scene.column + scene.columns - 2;
  const bottom = scene.row + scene.rows - 2;
  // At the upper border of a scene the foot of a tree behind it may be in the picture.
  for (let row = Math.max(isDense && scene.row > 0 ? scene.row - 1 : scene.row, area.row - FRAY); row <= Math.min(bottom, area.row + area.rows + FRAY - 2); row++) {
    for (let column = Math.max(scene.column, area.column - FRAY); column <= Math.min(right, area.column + area.columns + FRAY - 2); column++) {
      if (isDense && !isStaggered(column, row)) continue;
      const isAtBorder = isDense && Math.min(column - scene.column, right - column, row - scene.row, bottom - row) < 2;
      if (!isInside(area, [column, row], isAtBorder)) continue;
      const group = noise2(column / 4, row / 4, 21);
      // In a dense wood chance decides, in a light one the groups.
      const rank = scatter(column + 0.3, row) * density + group * (1 - density) * 2;
      spots.push({ tile: [column, row], rank: isAtBorder ? rank - 10 : rank, isAtBorder });
    }
  }
  spots.sort((a, b) => a.rank - b.rank);
  let wanted = Math.ceil(isDense ? density * spots.length : (density * FULL * spots.length) / 4);
  const taken = new Set<string>();
  const trees: Tile[] = [];
  for (const { tile, isAtBorder } of spots) {
    if (wanted <= 0) break;
    const cover = square(tile).map(([column, row]) => `${String(column)},${String(row)}`);
    if (cover.some((name) => taken.has(name)) || !isFree(tile)) continue;
    cover.forEach((name) => taken.add(name));
    trees.push(tile);
    if (!isAtBorder) wanted--;
  }
  return trees;
}

/** Columns of trees, every other one a row further down: the trunks of one stand beside the crowns of the next. */
function isStaggered(column: number, row: number): boolean {
  return column % 2 === 0 && (row + column / 2) % 2 === 0;
}

function isInside(area: TileArea, [column, row]: Tile, isAtBorder: boolean): boolean {
  const reach = (along: number, seed: number): number =>
    Math.max(isAtBorder ? 0 : -1, Math.round(noise(along / 3, seed + area.column + area.row) * (FRAY + 1.5) - 1.5));
  return (
    column >= area.column - reach(row, 31) &&
    column + 2 <= area.column + area.columns + reach(row, 32) &&
    row >= area.row - reach(column, 33) &&
    row + 2 <= area.row + area.rows + reach(column, 34)
  );
}

function square([column, row]: Tile): Tile[] {
  return [[column, row], [column + 1, row], [column, row + 1], [column + 1, row + 1]];
}
