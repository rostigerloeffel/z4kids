import type Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { GOODS_FRAMES } from '../../content/tilesets/z4kids';
import type { GoodsKind, Place, Point } from '../../core/place';
import type { GameState } from '../../core/state';

const BOB_MS = 700;
const RISE = 22;
const RISE_MS = 900;

/** Mitbringsel, die noch liegen. Sie wippen, damit man sie von Dekoration unterscheidet. */
export class GoodsView {
  private readonly scene: Phaser.Scene;
  private readonly images: Phaser.GameObjects.Image[];

  constructor(scene: Phaser.Scene, place: Place) {
    this.scene = scene;
    this.images = place.goods.map(({ kind, position }) => {
      const image = this.add(position, kind).setDepth(position.y);
      scene.tweens.add({
        targets: image,
        y: position.y - 2,
        duration: BOB_MS,
        ease: 'Stepped',
        easeParams: [2],
        yoyo: true,
        repeat: -1,
      });
      return image;
    });
  }

  render(state: GameState): void {
    const taken = state.taken[state.place] ?? [];
    this.images.forEach((image, index) => {
      image.setVisible(!taken.includes(index));
    });
  }

  /** Das Gefundene steigt auf wie der Inhalt einer Truhe. */
  showFound(at: Point, kind: GoodsKind): void {
    const image = this.add(at, kind).setDepth(at.y + 100);
    this.scene.tweens.add({
      targets: image,
      y: at.y - RISE,
      duration: RISE_MS,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        image.destroy();
      },
    });
  }

  destroy(): void {
    this.images.forEach((image) => {
      this.scene.tweens.killTweensOf(image);
      image.destroy();
    });
  }

  private add({ x, y }: Point, kind: GoodsKind): Phaser.GameObjects.Image {
    return this.scene.add.image(x, y, SHEETS.goods.key, GOODS_FRAMES[kind]);
  }
}
