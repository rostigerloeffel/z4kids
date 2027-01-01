import Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import {
  LOG_SLEEP_FRAMES,
  LOG_WALK_FRAMES,
  OBJECT_FRAMES,
} from '../../content/tilesets/armm1998';
import { GUARDIAN_FRAMES, HEAP_FRAME, isGuardian, MAGIC_FRAMES, MONSTER_FRAMES } from '../../content/tilesets/z4kids';
import type { MonsterState } from '../../core/state';
import { syncSprites } from './sprites';

const WALK_MS = 150;
const SLEEP_MS = 500;
/** The position in the core is the center of the hit area, i.e. slightly above the feet. */
const SMALL_ORIGIN_Y = 0.6;
const LOG_ORIGIN_Y = 0.75;
const ALERT_OFFSET = 18;
const HURT_ALPHA = 0.5;
const SHIVER_SECONDS = 0.6;
const SHIVER_MS = 80;

interface MonsterSprite {
  readonly body: Phaser.GameObjects.Sprite;
  /** Exclamation mark when the monster winds up for an attack. */
  readonly alert: Phaser.GameObjects.Image;
  /** Ice or vines around it. */
  readonly bond: Phaser.GameObjects.Image;
  destroy(): void;
}

export class MonstersView {
  private readonly scene: Phaser.Scene;
  private readonly sprites = new Map<number, MonsterSprite>();

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  render(previous: readonly MonsterState[], current: readonly MonsterState[], alpha: number): void {
    const before = new Map(previous.map((monster) => [monster.id, monster]));
    syncSprites(
      this.sprites,
      current,
      (monster) => this.create(monster),
      ({ body, alert, bond }, monster) => {
        const from = before.get(monster.id) ?? monster;
        const x = Math.round(Phaser.Math.Linear(from.x, monster.x, alpha));
        const y = Math.round(Phaser.Math.Linear(from.y, monster.y, alpha));
        body
          .setPosition(x, y)
          .setDepth(monster.y)
          .setFrame(this.frameOf(monster))
          // It shivers right before it gets up again.
          .setX(monster.mood === 'heap' && monster.remaining < SHIVER_SECONDS ? x + this.shiver() : x)
          .setAlpha(monster.hurt && !monster.hurt.isUnharmed ? HURT_ALPHA : 1);
        alert
          .setPosition(x, y - ALERT_OFFSET)
          .setDepth(monster.y + 1)
          .setVisible(monster.mood === 'windup' && monster.chasing && !monster.bound);
        bond.setVisible(monster.bound !== undefined);
        if (monster.bound) {
          bond.setPosition(x, y).setDepth(monster.y + 1).setFrame(MAGIC_FRAMES.bound[monster.bound.by]);
        }
      },
    );
  }

  destroy(): void {
    this.render([], [], 1);
  }

  private create({ kind }: MonsterState): MonsterSprite {
    const isBig = kind === 'log' || isGuardian(kind);
    const sheet = kind === 'log' ? SHEETS.log : isGuardian(kind) ? SHEETS.guardians : SHEETS.monsters;
    const body = this.scene.add
      .sprite(0, 0, sheet.key)
      .setOrigin(0.5, isBig ? LOG_ORIGIN_Y : SMALL_ORIGIN_Y);
    const alert = this.scene.add.image(0, 0, SHEETS.objects.key, OBJECT_FRAMES.exclamation);
    const bond = this.scene.add.image(0, 0, SHEETS.magic.key);
    return {
      body,
      alert,
      bond,
      destroy: () => {
        body.destroy();
        alert.destroy();
        bond.destroy();
      },
    };
  }

  private shiver(): number {
    return Math.floor(this.scene.time.now / SHIVER_MS) % 2;
  }

  private frameOf({ kind, mood, facing, id, bound }: MonsterState): number {
    const beat = (duration: number, count: number): number =>
      bound ? 0 : (Math.floor(this.scene.time.now / duration) + id) % count;
    if (kind === 'log') {
      if (mood === 'sleep') return LOG_SLEEP_FRAMES[beat(SLEEP_MS, 4)] ?? LOG_SLEEP_FRAMES[0];
      const frames = LOG_WALK_FRAMES[facing];
      return frames[mood === 'walk' ? beat(WALK_MS, 4) : 0] ?? frames[0];
    }
    if (mood === 'heap') return HEAP_FRAME;
    if (isGuardian(kind)) {
      const steps = GUARDIAN_FRAMES[kind];
      return steps[mood === 'walk' ? beat(WALK_MS, 2) : 0] ?? steps[0];
    }
    const frames = MONSTER_FRAMES[kind];
    // Bats always flutter and flames always flicker, the others only move while walking.
    return frames[mood === 'walk' || kind === 'bat' || kind === 'ember' ? beat(WALK_MS, 2) : 0] ?? frames[0];
  }
}
