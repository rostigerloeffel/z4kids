import type Phaser from 'phaser';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { CAVE_FRAMES } from '../../content/tilesets/z4kids';
import type { Place } from '../../core/place';
import type { GameState } from '../../core/state';

/** Shows cracked floor breaking away. The cracks themselves are part of the map. */
export class CracksView {
  private readonly tiles: readonly Phaser.GameObjects.Image[];

  constructor(scene: Phaser.Scene, { cracks }: Place, sheet: SheetName) {
    this.tiles = cracks.map(({ x, y }) =>
      scene.add.image(x, y, SHEETS[sheet].key, CAVE_FRAMES.breaking).setDepth(-0.5),
    );
  }

  render({ breaking }: GameState): void {
    this.tiles.forEach((tile, index) => {
      const crack = breaking.find((other) => other.index === index);
      tile.setVisible(crack !== undefined);
      if (crack) tile.setFrame(crack.remaining > 0 ? CAVE_FRAMES.breaking : CAVE_FRAMES.hole);
    });
  }

  destroy(): void {
    this.tiles.forEach((tile) => {
      tile.destroy();
    });
  }
}
