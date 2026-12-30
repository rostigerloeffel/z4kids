import Phaser from 'phaser';
import { OBJECT_FRAMES, SHEETS } from '../../content/tilesets/armm1998';
import type { Point } from '../../core/place';

const SPIN_FPS = 6;
const SPARKLE_FPS = 12;

/** Zeigt die Münzen aus dem Zustand und ein Funkeln beim Einsammeln. */
export class CoinsView {
  private readonly scene: Phaser.Scene;
  private readonly sprites = new Map<Point, Phaser.GameObjects.Sprite>();

  constructor(scene: Phaser.Scene, coins: readonly Point[]) {
    this.scene = scene;
    coins.forEach((coin) => {
      this.sprites.set(coin, this.animate(coin, OBJECT_FRAMES.coin, SPIN_FPS, -1));
    });
  }

  render(coins: readonly Point[]): void {
    for (const [coin, sprite] of this.sprites) {
      if (!coins.includes(coin)) {
        sprite.destroy();
        this.sprites.delete(coin);
      }
    }
  }

  destroy(): void {
    this.render([]);
  }

  sparkle(at: Point): void {
    const sprite = this.animate(at, OBJECT_FRAMES.sparkle, SPARKLE_FPS, 0);
    sprite.once(Phaser.Animations.Events.ANIMATION_COMPLETE, () => {
      sprite.destroy();
    });
  }

  private animate(
    { x, y }: Point,
    frames: readonly number[],
    frameRate: number,
    repeat: number,
  ): Phaser.GameObjects.Sprite {
    const { key } = SHEETS.objects;
    const sprite = this.scene.add.sprite(x, y, key, frames[0]).setDepth(y);
    sprite.anims.create({
      key: 'play',
      frames: frames.map((frame) => ({ key, frame })),
      frameRate,
      repeat,
    });
    return sprite.play('play');
  }
}
