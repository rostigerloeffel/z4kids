import { noise, noise2, scatter, type Tile, type TileArea } from './terrain';

/** Share of an area that trees of 2 x 2 tiles cover when they stand as they like. */
const FULL = 0.8;
/** The edge of a wood reaches up to this far beyond its plan, or stays one tile behind it. */
const FRAY = 5;

/**
 * Corners of trees of 2 x 2 tiles. Nobody planted them, so they stand in no rows: each one takes
 * the next free spot in a random order, and the edge towards the open land frays. Along the border
 * of a scene the trees on both sides mirror each other, gaps included. Otherwise one could walk
 * against trees that are not in the picture. At the edge of the world there are no gaps.
 */
export function growWood(
  area: TileArea,
  scene: TileArea,
  world: { readonly columns: number; readonly rows: number },
  density: number,
  isFree: (tile: Tile) => boolean,
): Tile[] {
  const spots: { readonly tile: Tile; readonly rank: number; readonly isAtBorder: boolean }[] = [];
  const right = scene.column + scene.columns - 2;
  const bottom = scene.row + scene.rows - 2;
  for (let row = Math.max(scene.row, area.row - FRAY); row <= Math.min(bottom, area.row + area.rows + FRAY - 2); row++) {
    for (let column = Math.max(scene.column, area.column - FRAY); column <= Math.min(right, area.column + area.columns + FRAY - 2); column++) {
      // Distance, position along the border and its line, the same from both sides.
      const borders = (
        [
          [column - scene.column, row, scene.column, scene.column === 0],
          [right - column, row, right + 2, right + 2 === world.columns],
          [row - scene.row, column, scene.row + 0.5, scene.row === 0],
          [bottom - row, column, bottom + 2.5, bottom + 2 === world.rows],
        ] as const
      ).filter(([distance]) => distance < 2);
      const isAtBorder = density > 0.5 && borders.length > 0;
      const edges = borders.filter(([, , , isClosed]) => isClosed);
      const lines = edges.length > 0 ? edges : borders;
      if (isAtBorder && !lines.every((border) => isInLine(...border))) continue;
      if (!isInside(area, [column, row], isAtBorder)) continue;
      const group = noise2(column / 4, row / 4, 21);
      // In a dense wood chance decides, in a light one the groups.
      const rank = scatter(column + 0.3, row) * density + group * (1 - density) * 2;
      spots.push({ tile: [column, row], rank: isAtBorder ? rank - 10 : rank, isAtBorder });
    }
  }
  spots.sort((a, b) => a.rank - b.rank);
  let wanted = Math.ceil((density * FULL * spots.length) / 4);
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

/**
 * Whether a tree starts here near a border: two tiles per tree, now and then a gap of one. Some trees stand
 * back by one tile, but never two in a row: together with the other side they would leave a lane along the border.
 */
function isInLine(distance: number, along: number, line: number, isClosed: boolean): boolean {
  if (isClosed) return distance === 0 && along % 2 === 0;
  let start = 0;
  let isBack = false;
  for (let index = 0; start < along; index++) {
    start += scatter(index, line) < 0.45 ? 3 : 2;
    isBack = !isBack && scatter(start + 0.7, line) < 0.5;
  }
  return start === along && distance === (isBack ? 1 : 0);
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
