import { sheetOf, type SheetName } from '../../content/tilesets';
import { baseOf } from '../../content/tilesets/armm1998/props';
import { sheetAt, type PlaceMap } from '../../content/world/assemble';
import type { Tile, TileArea } from '../../content/world/terrain';

/** Pixels of a tile on the map, in each direction. */
export const TILE_PIXELS = 2;
const TILE = 16;
const BLOCK = TILE / TILE_PIXELS;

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

/** Every block of pixels becomes one in their mean color. */
export function shrink({ width, height, data }: Pixels): Pixels {
  const [columns, rows] = [Math.floor(width / BLOCK), Math.floor(height / BLOCK)];
  const small = { width: columns, height: rows, data: new Uint8ClampedArray(columns * rows * 4) };
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < columns; x++) {
      const sum = [0, 0, 0];
      let alpha = 0;
      for (let index = 0; index < BLOCK * BLOCK; index++) {
        const from = ((y * BLOCK + Math.floor(index / BLOCK)) * width + x * BLOCK + (index % BLOCK)) * 4;
        const weight = data[from + 3] ?? 0;
        alpha += weight;
        // Light mixes in squares, otherwise everything turns out too dark.
        sum.forEach((total, channel) => (sum[channel] = total + weight * (data[from + channel] ?? 0) ** 2));
      }
      const to = (y * columns + x) * 4;
      if (alpha > 0) small.data.set(sum.map((total) => Math.sqrt(total / alpha)), to);
      small.data[to + 3] = alpha / BLOCK ** 2;
    }
  }
  return small;
}

/**
 * Draws a section of the world from its own tiles, seen from high above. So the map always looks like the world,
 * whatever is built there. `smallSheet` returns a tileset after `shrink`.
 */
export function drawMiniature(
  map: PlaceMap,
  area: TileArea,
  smallSheet: (name: SheetName) => Pixels,
  extra: readonly PlacedTile[] = [],
): Pixels {
  const [width, height] = [area.columns * TILE_PIXELS, area.rows * TILE_PIXELS];
  const data = new Uint8ClampedArray(width * height * 4);
  const draw = ({ sheet, frame, tile: [column, row] }: PlacedTile): void => {
    const [left, top] = [column - area.column, row - area.row];
    if (frame < 0 || left < 0 || top < 0 || left >= area.columns || top >= area.rows) return;
    const small = smallSheet(sheetOf(sheet, sheetAt(map, [column, row])));
    const perRow = Math.floor(small.width / TILE_PIXELS);
    for (let index = 0; index < TILE_PIXELS ** 2; index++) {
      const [dx, dy] = [index % TILE_PIXELS, Math.floor(index / TILE_PIXELS)];
      const from = ((Math.floor(frame / perRow) * TILE_PIXELS + dy) * small.width + (frame % perRow) * TILE_PIXELS + dx) * 4;
      const to = ((top * TILE_PIXELS + dy) * width + left * TILE_PIXELS + dx) * 4;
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
export function clearRock({ width, data }: Pixels, smallSheet: Pixels, pits: readonly Tile[]): void {
  const perRow = Math.floor(smallSheet.width / TILE_PIXELS);
  const first = (Math.floor(ROCK_FRAME / perRow) * smallSheet.width + (ROCK_FRAME % perRow)) * TILE_PIXELS * 4;
  const rock = smallSheet.data.slice(first, first + 3);
  const kept = new Set(pits.map(([column, row]) => `${String(column)},${String(row)}`));
  for (let index = 0; index < data.length / 4; index++) {
    const [x, y] = [index % width, Math.floor(index / width)];
    const isRock = rock.every((value, channel) => Math.abs((data[index * 4 + channel] ?? 0) - value) <= ROCK_TOLERANCE);
    if (isRock && !kept.has(`${String(Math.floor(x / TILE_PIXELS))},${String(Math.floor(y / TILE_PIXELS))}`)) data[index * 4 + 3] = 0;
  }
}

/** Leaves only what has been seen and draws a line around it. The tiles count from the corner of the picture. */
export function sketchEdge(
  { width, height, data }: Pixels,
  isSeen: (column: number, row: number) => boolean,
  [red, green, blue]: readonly [number, number, number],
): void {
  const isDrawn = Array.from({ length: width * height }, (_, index) => {
    const [x, y] = [index % width, Math.floor(index / width)];
    return (data[index * 4 + 3] ?? 0) > 0 && isSeen(Math.floor(x / TILE_PIXELS), Math.floor(y / TILE_PIXELS));
  });
  isDrawn.forEach((drawn, index) => {
    if (drawn) return;
    const x = index % width;
    const neighbours = [x > 0 && isDrawn[index - 1], x < width - 1 && isDrawn[index + 1], isDrawn[index - width], isDrawn[index + width]];
    const isBeside = neighbours.some((neighbour) => neighbour === true);
    data.set(isBeside ? [red, green, blue, 255] : [0, 0, 0, 0], index * 4);
  });
}
