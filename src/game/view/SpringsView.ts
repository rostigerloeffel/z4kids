import type Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import type { Place } from '../../core/place';
import type { GameState } from '../../core/state';
import { TOP_DEPTH } from './depth';

const HEIGHT = 30;
const BOB_MS = 420;

/** Whoever is hurt sees a heart above every fountain: here it gets better. */
export class SpringsView {
  private readonly scene: Phaser.Scene;
  private readonly hearts: readonly Phaser.GameObjects.Image[];
  private readonly top: readonly number[];

  constructor(scene: Phaser.Scene, { springs }: Place) {
    this.scene = scene;
    this.top = springs.map(({ y }) => y - HEIGHT);
    this.hearts = springs.map(({ x, y }) =>
      scene.add.image(x, y - HEIGHT, SHEETS.objects.key, OBJECT_FRAMES.heart[0]).setDepth(TOP_DEPTH),
    );
  }

  render({ player }: GameState): void {
    const bob = Math.floor(this.scene.time.now / BOB_MS) % 2;
    this.hearts.forEach((heart, index) => {
      heart.setVisible(player.health < player.maxHealth).setY((this.top[index] ?? 0) - bob);
    });
  }

  destroy(): void {
    this.hearts.forEach((heart) => {
      heart.destroy();
    });
  }
}
