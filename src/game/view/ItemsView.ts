import Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { ITEM_FRAMES } from '../../content/tilesets/z4kids';
import type { Direction } from '../../core/place';
import type { GameState } from '../../core/state';
import { addItem, play, syncSprites } from './sprites';

const LOOT_FPS = 6;
const GLOW_MS = 110;

/** The arrow is drawn pointing right. */
export const ANGLES: Readonly<Record<Direction, number>> = { right: 0, down: 90, left: 180, up: -90 };

/** Flying arrows and shots, and what lies around: hearts, coins and shields. */
export class ItemsView {
  private readonly scene: Phaser.Scene;
  private readonly arrows = new Map<number, Phaser.GameObjects.Image>();
  private readonly shots = new Map<number, Phaser.GameObjects.Image>();
  private readonly loot = new Map<number, Phaser.GameObjects.Sprite>();

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  render(
    previous: Pick<GameState, 'arrows' | 'shots'>,
    current: Pick<GameState, 'arrows' | 'shots' | 'loot'>,
    alpha: number,
  ): void {
    const before = new Map(previous.arrows.map((arrow) => [arrow.id, arrow]));
    syncSprites(
      this.arrows,
      current.arrows,
      (arrow) => addItem(this.scene, arrow, 'arrow').setAngle(ANGLES[arrow.direction]),
      (sprite, arrow) => {
        const from = before.get(arrow.id) ?? arrow;
        sprite
          .setPosition(
            Math.round(Phaser.Math.Linear(from.x, arrow.x, alpha)),
            Math.round(Phaser.Math.Linear(from.y, arrow.y, alpha)),
          )
          .setDepth(arrow.y);
      },
    );
    const shotsBefore = new Map(previous.shots.map((shot) => [shot.id, shot]));
    syncSprites(
      this.shots,
      current.shots,
      () => this.scene.add.image(0, 0, SHEETS.items.key),
      (image, shot) => {
        const from = shotsBefore.get(shot.id) ?? shot;
        const { coal } = ITEM_FRAMES;
        image
          .setPosition(
            Math.round(Phaser.Math.Linear(from.x, shot.x, alpha)),
            Math.round(Phaser.Math.Linear(from.y, shot.y, alpha)),
          )
          .setFrame(coal[Math.floor(this.scene.time.now / GLOW_MS) % coal.length] ?? coal[0])
          .setDepth(shot.y + 1);
      },
    );
    syncSprites(
      this.loot,
      current.loot,
      ({ kind, x, y }) => {
        const sprite = this.scene.add.sprite(x, y, SHEETS.objects.key).setDepth(y);
        if (kind === 'shield') sprite.setTexture(SHEETS.items.key, ITEM_FRAMES.woodShield);
        else play(sprite, 'objects', OBJECT_FRAMES[kind], LOOT_FPS);
        return sprite;
      },
      () => undefined,
    );
  }

  destroy(): void {
    this.render({ arrows: [], shots: [] }, { arrows: [], shots: [], loot: [] }, 1);
  }
}
