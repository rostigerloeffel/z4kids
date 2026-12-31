import type Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { OBSTACLE_FRAMES } from '../../content/tilesets/z4kids';
import type { Place } from '../../core/place';
import type { GameState } from '../../core/state';

/** What blocks a way until the matching gear removes it. One image per tile. */
export class ObstaclesView {
  private readonly images: readonly (readonly Phaser.GameObjects.Image[])[];

  constructor(scene: Phaser.Scene, { obstacles, tileSize }: Place) {
    this.images = obstacles.map(({ kind, tiles }) => {
      const bottom = Math.max(...tiles.map(({ y }) => y)) + tileSize / 2;
      return tiles.map(({ x, y }, index) =>
        scene.add.image(x, y, SHEETS.obstacles.key, OBSTACLE_FRAMES[kind][index]).setDepth(bottom),
      );
    });
  }

  render(state: GameState): void {
    const cleared = state.cleared[state.place] ?? [];
    this.images.forEach((images, index) => {
      const isGone = cleared.includes(index);
      images.forEach((image) => image.setVisible(!isGone));
    });
  }

  destroy(): void {
    this.images.flat().forEach((image) => {
      image.destroy();
    });
  }
}
