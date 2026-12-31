import type Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import type { Point } from '../../core/place';
import { play } from './sprites';

const SPIN_FPS = 6;

/** Shows the coins still lying around. */
export class CoinsView {
  private readonly sprites = new Map<Point, Phaser.GameObjects.Sprite>();

  constructor(scene: Phaser.Scene, coins: readonly Point[]) {
    coins.forEach((coin) => {
      const sprite = scene.add.sprite(coin.x, coin.y, SHEETS.objects.key).setDepth(coin.y);
      play(sprite, 'objects', OBJECT_FRAMES.coin, SPIN_FPS);
      this.sprites.set(coin, sprite);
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
}
