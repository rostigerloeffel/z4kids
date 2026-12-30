import Phaser from 'phaser';
import { HERO_WALK_FRAMES, SHEETS } from '../../content/tilesets/armm1998';
import type { Direction } from '../../core/place';
import type { PlayerState } from '../../core/simulation';

const WALK_FPS = 8;
/** Die Position im Kern liegt an den Füßen, nicht in der Bildmitte. */
const FEET_ORIGIN_Y = 0.625;

/** Zeichnet den Helden. Liest den Zustand aus dem Kern und verändert ihn nie. */
export class PlayerView {
  readonly sprite: Phaser.GameObjects.Sprite;

  constructor(scene: Phaser.Scene) {
    this.sprite = scene.add.sprite(0, 0, SHEETS.hero.key).setOrigin(0.5, FEET_ORIGIN_Y);

    for (const [direction, frames] of Object.entries(HERO_WALK_FRAMES)) {
      this.sprite.anims.create({
        key: walkKey(direction as Direction),
        frames: frames.map((frame) => ({ key: SHEETS.hero.key, frame })),
        frameRate: WALK_FPS,
        repeat: -1,
      });
    }
  }

  render(previous: PlayerState, current: PlayerState, alpha: number): void {
    this.sprite.setPosition(
      Math.round(Phaser.Math.Linear(previous.x, current.x, alpha)),
      Math.round(Phaser.Math.Linear(previous.y, current.y, alpha)),
    );
    this.sprite.setDepth(current.y);
    if (current.moving) {
      this.sprite.anims.play(walkKey(current.facing), true);
    } else {
      this.sprite.anims.stop();
      this.sprite.setFrame(HERO_WALK_FRAMES[current.facing][0]);
    }
  }
}

function walkKey(direction: Direction): string {
  return `walk-${direction}`;
}
