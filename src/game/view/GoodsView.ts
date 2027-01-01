import type Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { GOODS_FRAMES, GOODS_SHADOW_FRAME, ITEM_FRAMES } from '../../content/tilesets/z4kids';
import type { LooseKind, Place, Point } from '../../core/place';
import type { GameState } from '../../core/state';
import { snap } from './sprites';

/** Lower edge of the goods, where they touch the ground. */
const SHADOW_OFFSET = 7;
const BOB_MS = 700;
const RISE = 22;
const RISE_MS = 900;

/** Goods still lying around. They bob to stand out from decoration. */
export class GoodsView {
  private readonly scene: Phaser.Scene;
  private readonly images: Phaser.GameObjects.Image[];
  /** They stay on the ground, which makes the bobbing visible. */
  private readonly shadows: Phaser.GameObjects.Image[];

  constructor(scene: Phaser.Scene, place: Place) {
    this.scene = scene;
    this.shadows = place.goods.map(({ position: { x, y } }) =>
      scene.add.image(x, y + SHADOW_OFFSET, SHEETS.goods.key, GOODS_SHADOW_FRAME).setDepth(0.2),
    );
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
      this.shadows[index]?.setVisible(!taken.includes(index));
    });
  }

  /** The find rises like the content of a chest. */
  showFound(at: Point, kind: LooseKind): void {
    const image = this.add(at, kind).setDepth(at.y + 100);
    this.scene.tweens.add({
      targets: image,
      y: at.y - RISE,
      duration: RISE_MS,
      ease: 'Cubic.easeOut',
      onUpdate: snap(image),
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
    this.shadows.forEach((shadow) => {
      shadow.destroy();
    });
  }

  private add({ x, y }: Point, kind: LooseKind): Phaser.GameObjects.Image {
    return kind === 'key'
      ? this.scene.add.image(x, y, SHEETS.items.key, ITEM_FRAMES.key)
      : this.scene.add.image(x, y, SHEETS.goods.key, GOODS_FRAMES[kind]);
  }
}
