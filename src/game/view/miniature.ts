import { sheetOf, type SheetName } from '../../content/tilesets';
import { baseOf } from '../../content/tilesets/armm1998/props';
import { sheetAt, type PlaceMap } from '../../content/world/assemble';
import type { Tile, TileArea } from '../../content/world/terrain';

const TILE = 16;
/** Pixels of a tile in each direction, in which the map is drawn before it gets its final size. */
export type Detail = 2 | 4;

/** Colors as red, green, blue and alpha. */
export interface Pixels {
  readonly width: number;
  readonly height: number;
  readonly data: Uint8ClampedArray;
}

/** A tile of a tileset somewhere on the map. */
export interface PlacedTile {
  readonly sheet: SheetName;
  readonly frame: number;
  readonly tile: Tile;
}

/** The smallest drawing with at least `scale` pixels per tile. */
export function detailFor(scale: number): Detail {
  return scale > 2 ? 4 : 2;
}

/** Shrinks a tileset until a tile has `detail` pixels in each direction. */
export function shrink(sheet: Pixels, detail: Detail): Pixels {
  const block = TILE / detail;
  return resample(sheet, Math.floor(sheet.width / block), Math.floor(sheet.height / block));
}

/** Every pixel gets the mean color of what it covers. */
export function resample({ width, height, data }: Pixels, columns: number, rows: number): Pixels {
  if (columns === width && rows === height) return { width, height, data };
  const across = sharesOf(width, columns);
  const down = sharesOf(height, rows);
  const small = { width: columns, height: rows, data: new Uint8ClampedArray(columns * rows * 4) };
  down.forEach((lines, y) => {
    across.forEach((parts, x) => {
      const sum = [0, 0, 0];
      let [alpha, area] = [0, 0];
      for (const [row, tall] of lines) {
        for (const [column, wide] of parts) {
          const from = (row * width + column) * 4;
          const weight = (data[from + 3] ?? 0) * tall * wide;
          area += tall * wide;
          alpha += weight;
          // Light mixes in squares, otherwise everything turns out too dark.
          sum.forEach((total, channel) => (sum[channel] = total + weight * (data[from + channel] ?? 0) ** 2));
        }
      }
      const to = (y * columns + x) * 4;
      if (alpha > 0) small.data.set(sum.map((total) => Math.sqrt(total / alpha)), to);
      small.data[to + 3] = alpha / area;
    });
  });
  return small;
}

/** Which of the old pixels each new one covers, and how much of them. */
function sharesOf(from: number, to: number): (readonly [index: number, share: number])[][] {
  const step = from / to;
  return Array.from({ length: to }, (_, index) => {
    const [start, end] = [index * step, (index + 1) * step];
    return Array.from({ length: Math.ceil(end - 1e-6) - Math.floor(start + 1e-6) }, (_, offset) => {
      const pixel = Math.floor(start + 1e-6) + offset;
      return [pixel, Math.min(end, pixel + 1) - Math.max(start, pixel)] as const;
    });
  });
}

/**
 * Draws a section of the world from its own tiles, seen from high above. So the map always looks like the world,
 * whatever is built there. `smallSheet` returns a tileset after `shrink`.
 */
export function drawMiniature(
  map: PlaceMap,
  area: TileArea,
  smallSheet: (name: SheetName) => Pixels,
  detail: Detail,
  extra: readonly PlacedTile[] = [],
): Pixels {
  const [width, height] = [area.columns * detail, area.rows * detail];
  const data = new Uint8ClampedArray(width * height * 4);
  const draw = ({ sheet, frame, tile: [column, row] }: PlacedTile): void => {
    const [left, top] = [column - area.column, row - area.row];
    if (frame < 0 || left < 0 || top < 0 || left >= area.columns || top >= area.rows) return;
    const small = smallSheet(sheetOf(sheet, sheetAt(map, [column, row])));
    const perRow = Math.floor(small.width / detail);
    for (let index = 0; index < detail ** 2; index++) {
      const [dx, dy] = [index % detail, Math.floor(index / detail)];
      const from = ((Math.floor(frame / perRow) * detail + dy) * small.width + (frame % perRow) * detail + dx) * 4;
      const to = ((top * detail + dy) * width + left * detail + dx) * 4;
      const alpha = (small.data[from + 3] ?? 0) / 255;
      for (let channel = 0; channel < 3; channel++) {
        data[to + channel] = (small.data[from + channel] ?? 0) * alpha + (data[to + channel] ?? 0) * (1 - alpha);
      }
      data[to + 3] = Math.max(data[to + 3] ?? 0, 255 * alpha);
    }
  };
  for (const layer of map.layers) {
    layer.forEach((line, row) => {
      line.forEach((frame, column) => {
        draw({ sheet: sheetAt(map, [column, row]), frame, tile: [column, row] });
      });
    });
  }
  const things = map.props.flatMap((item) =>
    item.prop.frames.flatMap((line, row) =>
      line.map((frame, column) => ({
        sheet: item.prop.sheet,
        frame,
        tile: [item.column + column, item.row + row] as const,
        base: baseOf(item, row),
      })),
    ),
  );
  const plants = map.breakables.filter(({ kind }) => kind !== 'grass').map((item) => ({ ...item, base: item.tile[1] + 1 }));
  [...things, ...plants, ...extra.map((item) => ({ ...item, base: item.tile[1] + 1 }))]
    .sort((a, b) => a.base - b.base)
    .forEach(draw);
  return { width, height, data };
}

/** Solid rock in the caves, the same frame in all of their sheets. */
const ROCK_FRAME = 42;
/** Largest difference in one color that still counts as rock. */
const ROCK_TOLERANCE = 6;

/** Takes the rock away, so only the rooms stay on the paper. A chasm is as dark, but belongs to its room. */
export function clearRock({ width, data }: Pixels, smallSheet: Pixels, pits: readonly Tile[], detail: Detail): void {
  const perRow = Math.floor(smallSheet.width / detail);
  const [left, top] = [(ROCK_FRAME % perRow) * detail, Math.floor(ROCK_FRAME / perRow) * detail];
  const kept = new Set(pits.map(([column, row]) => `${String(column)},${String(row)}`));
  for (let index = 0; index < data.length / 4; index++) {
    const [x, y] = [index % width, Math.floor(index / width)];
    const rock = ((top + (y % detail)) * smallSheet.width + left + (x % detail)) * 4;
    const isRock = [0, 1, 2].every((channel) => Math.abs((data[index * 4 + channel] ?? 0) - (smallSheet.data[rock + channel] ?? 0)) <= ROCK_TOLERANCE);
    if (isRock && !kept.has(`${String(Math.floor(x / detail))},${String(Math.floor(y / detail))}`)) data[index * 4 + 3] = 0;
  }
}

/** Less than that is the edge of a pixel next to nothing. */
const SOLID = 128;

/**
 * Leaves only what has been seen and draws a line around it. The tiles count from the corner of the picture, each
 * takes `scale` pixels.
 */
export function sketchEdge(
  { width, height, data }: Pixels,
  isSeen: (column: number, row: number) => boolean,
  [red, green, blue]: readonly [number, number, number],
  scale: number,
): void {
  const isDrawn = Array.from({ length: width * height }, (_, index) => {
    const [x, y] = [index % width, Math.floor(index / width)];
    return (data[index * 4 + 3] ?? 0) >= SOLID && isSeen(Math.floor(x / scale), Math.floor(y / scale));
  });
  isDrawn.forEach((drawn, index) => {
    if (drawn) {
      data[index * 4 + 3] = 255;
      return;
    }
    const x = index % width;
    const neighbours = [x > 0 && isDrawn[index - 1], x < width - 1 && isDrawn[index + 1], isDrawn[index - width], isDrawn[index + width]];
    const isBeside = neighbours.some((neighbour) => neighbour === true);
    data.set(isBeside ? [red, green, blue, 255] : [0, 0, 0, 0], index * 4);
  });
}
