import type Phaser from 'phaser';
import { isCave, SHEETS, type SheetName } from '../../content/tilesets';
import { sheetAt, type PlaceMap } from '../../content/world/assemble';

/** Picture of nothing but the darkness around the rooms, the same in all sheets of rooms. */
const NIGHT_FRAME = 42;

/** Tells for every pixel of a place whether there is only the darkness around a room. Each tile is looked at once. */
export function nightOf(scene: Phaser.Scene, map: PlaceMap, tileSize: number): (x: number, y: number) => boolean {
  const canvas = document.createElement('canvas');
  canvas.width = tileSize;
  canvas.height = tileSize;
  const context = canvas.getContext('2d', { willReadFrequently: true });
  const tiles = new Map<number, readonly boolean[] | undefined>();

  const draw = (sheet: SheetName, frame: number): void => {
    const { cutX, cutY, source } = scene.textures.getFrame(SHEETS[sheet].key, frame);
    context?.drawImage(source.image as HTMLImageElement, cutX, cutY, tileSize, tileSize, 0, 0, tileSize, tileSize);
  };
  const look = (column: number, row: number): readonly boolean[] | undefined => {
    const sheet = sheetAt(map, [column, row]);
    if (!context || (!isCave(sheet) && sheet !== 'interior')) return undefined;
    draw(sheet, NIGHT_FRAME);
    const [red, green, blue] = context.getImageData(0, 0, 1, 1).data;
    context.clearRect(0, 0, tileSize, tileSize);
    for (const layer of map.layers) {
      const frame = layer[row]?.[column] ?? -1;
      if (frame >= 0) draw(sheet, frame);
    }
    const { data } = context.getImageData(0, 0, tileSize, tileSize);
    return Array.from({ length: tileSize * tileSize }, (_, index) =>
      data[4 * index] === red && data[4 * index + 1] === green && data[4 * index + 2] === blue,
    );
  };

  return (x, y) => {
    const [column, row] = [Math.floor(x / tileSize), Math.floor(y / tileSize)];
    if (column < 0 || row < 0 || column >= map.columns || row >= map.rows) return false;
    const key = row * map.columns + column;
    if (!tiles.has(key)) tiles.set(key, look(column, row));
    return tiles.get(key)?.[(y - row * tileSize) * tileSize + x - column * tileSize] ?? false;
  };
}
