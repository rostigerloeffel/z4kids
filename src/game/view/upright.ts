import type Phaser from 'phaser';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { GEAR_FRAMES, ITEM_FRAMES, MAGIC_FRAMES } from '../../content/tilesets/z4kids';
import type { Direction } from '../../core/place';

/** Everything that is drawn pointing right, but also flies or is held up and down. */
const POINTING = {
  items: [ITEM_FRAMES.arrow, ITEM_FRAMES.bow],
  gear: [GEAR_FRAMES.hookHead, GEAR_FRAMES.hookGrip, GEAR_FRAMES.link],
  magic: MAGIC_FRAMES.spell.ice,
} as const satisfies Partial<Record<SheetName, readonly number[]>>;

const uprightKey = (key: string): string => `${key}-upright`;

/**
 * Pictures pointing down, with rows and columns swapped. Other than in a rotated picture the light still comes
 * from the upper left, and every pixel stays on the grid.
 */
export function createUprightTextures(scene: Phaser.Scene): void {
  for (const [name, frames] of Object.entries(POINTING)) {
    const { key, frameWidth: size } = SHEETS[name as keyof typeof POINTING];
    const source = scene.textures.get(key).getSourceImage() as HTMLImageElement;
    const texture = scene.textures.createCanvas(uprightKey(key), frames.length * size, size);
    if (!texture) continue;
    const columns = Math.floor(source.width / size);
    frames.forEach((frame, index) => {
      const [left, top] = [(frame % columns) * size, Math.floor(frame / columns) * size];
      for (let pixel = 0; pixel < size * size; pixel++) {
        const [x, y] = [pixel % size, Math.floor(pixel / size)];
        texture.context.drawImage(source, left + x, top + y, 1, 1, index * size + y, x, 1, 1);
      }
      texture.add(frame, 0, index * size, 0, size, size);
    });
    texture.refresh();
  }
}

/** Shows one of these pictures pointing in any direction. */
export function pointTo(image: Phaser.GameObjects.Image, sheet: keyof typeof POINTING, frame: number, direction: Direction): Phaser.GameObjects.Image {
  const { key } = SHEETS[sheet];
  const isUpright = direction === 'up' || direction === 'down';
  return image.setTexture(isUpright ? uprightKey(key) : key, frame).setFlip(direction === 'left', direction === 'up');
}
