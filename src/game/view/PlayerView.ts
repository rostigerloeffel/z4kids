import Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { HERO_SWORD_FRAMES, HERO_WALK_FRAMES } from '../../content/tilesets/armm1998';
import { DIRECTIONS, type Direction } from '../../core/place';
import type { PlayerState } from '../../core/state';
import { ANGLES } from './ItemsView';
import { addItem } from './sprites';

const WALK_FPS = 8;
/** The position in the core is at the feet, not in the center of the picture. */
const FEET_ORIGIN_Y = 0.625;
const BOW_DISTANCE = 9;
const HURT_ALPHA = 0.55;

/** Draws the hero. Reads the state from the core and never changes it. */
export class PlayerView {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly bow: Phaser.GameObjects.Image;
  private readonly swordSeconds: number;

  constructor(scene: Phaser.Scene, swordSeconds: number) {
    this.swordSeconds = swordSeconds;
    this.bow = addItem(scene, { x: 0, y: 0 }, 'bow');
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
    this.sprite.setAlpha(current.invulnerable > 0 ? HURT_ALPHA : 1);

    const { action, facing } = current;
    const ahead = DIRECTIONS[facing];
    this.bow
      .setVisible(action?.weapon === 'bow')
      .setPosition(this.sprite.x + ahead.x * BOW_DISTANCE, this.sprite.y + ahead.y * BOW_DISTANCE - 2)
      .setAngle(ANGLES[facing])
      .setDepth(current.y + (facing === 'up' ? -1 : 1));
    if (action?.weapon === 'sword') {
      const frames = HERO_SWORD_FRAMES[facing];
      const progress = 1 - action.remaining / this.swordSeconds;
      const frame = frames[Math.min(frames.length - 1, Math.floor(progress * frames.length))];
      this.sprite.anims.stop();
      this.sprite.setTexture(SHEETS.heroSword.key, frame);
      return;
    }
    if (current.moving) {
      this.sprite.anims.play(walkKey(current.facing), true);
    } else {
      this.sprite.anims.stop();
      this.sprite.setTexture(SHEETS.hero.key, HERO_WALK_FRAMES[facing][0]);
    }
  }
}

function walkKey(direction: Direction): string {
  return `walk-${direction}`;
}
