import Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import type { Direction } from '../../core/place';
import type { GameState } from '../../core/state';
import { addItem, play, syncSprites } from './sprites';

const HEART_FPS = 6;

/** Der Pfeil ist nach rechts gezeichnet. */
export const ANGLES: Readonly<Record<Direction, number>> = { right: 0, down: 90, left: 180, up: -90 };

/** Fliegende Pfeile und Herzen, die am Boden liegen. */
export class ItemsView {
  private readonly scene: Phaser.Scene;
  private readonly arrows = new Map<number, Phaser.GameObjects.Image>();
  private readonly hearts = new Map<number, Phaser.GameObjects.Sprite>();

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  render(
    previous: Pick<GameState, 'arrows'>,
    current: Pick<GameState, 'arrows' | 'hearts'>,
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
    syncSprites(
      this.hearts,
      current.hearts,
      (heart) => {
        const sprite = this.scene.add.sprite(heart.x, heart.y, SHEETS.objects.key).setDepth(heart.y);
        play(sprite, 'objects', OBJECT_FRAMES.heart, HEART_FPS);
        return sprite;
      },
      () => undefined,
    );
  }

  destroy(): void {
    this.render({ arrows: [] }, { arrows: [], hearts: [] }, 1);
  }
}
