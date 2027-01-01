import type Phaser from 'phaser';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { SWAYING_PROPS } from '../../content/tilesets/armm1998/props';
import { tuftFrames } from '../../content/tilesets/z4kids';

/** Upper rows of a tile that bend in the wind. The roots stay in place. */
const BENDING_ROWS = 10;
/** Every land has its own colors for the flowers of `overworld`. */
const FLOWER_SHEETS: readonly SheetName[] = ['overworld', 'snow', 'desert', 'autumn', 'village'];

const swayKey = (key: string): string => `${key}-sway`;

/** Second picture of all flowers and tufts, bent by one pixel. Has the same frame numbers. */
export function createSwayTextures(scene: Phaser.Scene): void {
  FLOWER_SHEETS.forEach((name) => {
    const flowers = SWAYING_PROPS.filter(({ sheet }) => sheet === (name === 'village' ? name : 'overworld'));
    bend(scene, name, flowers.flatMap(({ frames }) => frames.flat()));
  });
  bend(scene, 'breakables', tuftFrames());
}

function bend(scene: Phaser.Scene, name: SheetName, frames: readonly number[]): void {
  const { key, frameWidth, frameHeight } = SHEETS[name];
  const source = scene.textures.get(key).getSourceImage() as HTMLImageElement;
  const texture = scene.textures.createCanvas(swayKey(key), source.width, source.height);
  if (!texture) return;
  const columns = Math.floor(source.width / frameWidth);
  for (const frame of frames) {
    const [x, y] = [(frame % columns) * frameWidth, Math.floor(frame / columns) * frameHeight];
    const roots = frameHeight - BENDING_ROWS;
    texture.context.drawImage(source, x, y, frameWidth - 1, BENDING_ROWS, x + 1, y, frameWidth - 1, BENDING_ROWS);
    texture.context.drawImage(source, x, y + BENDING_ROWS, frameWidth, roots, x, y + BENDING_ROWS, frameWidth, roots);
    texture.add(frame, 0, x, y, frameWidth, frameHeight);
  }
  texture.refresh();
}

/** Shows the picture that fits the wind. Gusts travel across the land from west to east. */
export function sway(
  image: Pick<Phaser.GameObjects.Image, 'x' | 'y' | 'texture' | 'frame' | 'setTexture'>,
  key: string,
  frame: number,
  seconds: number,
): void {
  const gust = Math.sin(seconds * 1.7 - image.x / 45 - image.y / 110) + 0.5 * Math.sin(seconds * 2.9 - image.x / 21);
  const shown = gust > 0.55 ? swayKey(key) : key;
  // Changing the texture is not free and most plants stay as they are.
  if (image.texture.key !== shown || Number(image.frame.name) !== frame) image.setTexture(shown, frame);
}
