import type Phaser from 'phaser';
import type { SheetName } from '../../content/tilesets';
import { HERO_WALK_FRAMES } from '../../content/tilesets/armm1998';
import type { Area, Direction } from '../../core/place';
import { dressedKey } from './outfit';

const TILE = 16;
/** Edge of the stage. */
const BORDER = 3;
const GRASS = 0;
/** Here everything is twice as large, so that a child sees every detail of the clothes. Very low stages have no room for it. */
const CLOSE = 2;
const CLOSE_HEIGHT = 48;
/** From the middle of the picture down to the middle of the figure with a hat. */
const HALF_HERO = 1;

/** Walking on the spot, seen from all sides. */
const PARADE: readonly Direction[] = ['down', 'right', 'up', 'left'];
const TURN_SECONDS = 1.5;
const STRIDE_SECONDS = 0.5;

/** Stage above the costumes: only the hero, who turns around in what is worn. */
export class CostumeStage {
  private readonly scene: Phaser.Scene;
  private readonly images: Phaser.GameObjects.Image[] = [];
  private readonly hero: Phaser.GameObjects.Image;
  private readonly textures = new Set<string>();
  private readonly size: number;

  constructor(scene: Phaser.Scene, stage: Area) {
    this.scene = scene;
    const [width, height] = [stage.width - 2 * BORDER, stage.height - 2 * BORDER];
    this.size = height < CLOSE_HEIGHT ? 1 : CLOSE;
    const [left, top] = [stage.x + BORDER, stage.y + BORDER];
    this.addGround(left, top, width, height);
    this.hero = this.add('hero', HERO_WALK_FRAMES.down[0]).setPosition(
      left + Math.round(width / 2),
      top + Math.round(height / 2) + HALF_HERO * this.size,
    );
  }

  render(seconds: number): void {
    const frames = HERO_WALK_FRAMES[PARADE[Math.floor(seconds / TURN_SECONDS) % PARADE.length] ?? 'down'];
    const stride = Math.floor(((seconds % STRIDE_SECONDS) / STRIDE_SECONDS) * frames.length);
    this.hero.setTexture(this.textureOf('hero', frames[stride] ?? frames[0]));
  }

  destroy(): void {
    this.images.forEach((image) => {
      image.destroy();
    });
    this.textures.forEach((key) => {
      this.scene.textures.remove(key);
    });
  }

  private addGround(left: number, top: number, width: number, height: number): void {
    const step = TILE * this.size;
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        this.add('overworld', GRASS)
          .setOrigin(0)
          .setPosition(left + x, top + y)
          .setCrop(0, 0, Math.min(step, width - x), Math.min(step, height - y));
      }
    }
  }

  private add(sheet: SheetName, frame: number): Phaser.GameObjects.Image {
    const image = this.scene.add.image(0, 0, this.textureOf(sheet, frame));
    this.images.push(image);
    return image;
  }

  /** A single picture drawn in the size of this stage, one pixel becomes a square of them. */
  private textureOf(sheet: SheetName, frame: number): string {
    const key = `costume-stage-${sheet}-${String(frame)}`;
    if (this.textures.has(key)) return key;
    const { cutX, cutY, cutWidth, cutHeight, source } = this.scene.textures.getFrame(dressedKey(sheet), frame);
    const [width, height] = [cutWidth * this.size, cutHeight * this.size];
    const texture = this.scene.textures.createCanvas(key, width, height);
    if (texture) {
      texture.context.imageSmoothingEnabled = false;
      texture.context.drawImage(source.image as HTMLImageElement, cutX, cutY, cutWidth, cutHeight, 0, 0, width, height);
      texture.refresh();
    }
    this.textures.add(key);
    return key;
  }
}
