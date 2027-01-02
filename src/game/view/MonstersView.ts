import Phaser from 'phaser';
import { BALANCING } from '../../content/balancing';
import { SHEETS } from '../../content/tilesets';
import {
  LOG_SLEEP_FRAMES,
  LOG_WALK_FRAMES,
  OBJECT_FRAMES,
} from '../../content/tilesets/armm1998';
import { bossFrame, CART_FRAMES, hasBossLook, HEAP_FRAME, MAGIC_FRAMES, MONSTER_FRAMES } from '../../content/tilesets/z4kids';
import { isUnder, spotsOf } from '../../core/bosses';
import type { MonsterState } from '../../core/state';
import { monsterDepth } from './depth';
import type { Fire } from './GlowView';
import { syncSprites } from './sprites';

const WALK_MS = 150;
/** Standing bosses still move a little. */
const BREATH_MS = 450;
/** Nobody gets further within one step. */
const MAX_STEP = 12;
const SLEEP_MS = 500;
/** The position in the core is the center of the hit area, i.e. slightly above the feet. */
const SMALL_ORIGIN_Y = 14 / 24;
const LOG_ORIGIN_Y = 0.75;
const BOSS_ORIGIN_Y = 34 / 48;
const ALERT_OFFSET = 22;
const BOSS_ALERT_OFFSET = 42;
/** Mirror images of the witch. */
const IMAGE_ALPHA = 0.55;
/** The wheels stand as low as those of the engine. */
const CART_ORIGIN_Y = 20 / 32;
const GLOW_MS = 260;
const HURT_ALPHA = 0.5;
const SHIVER_SECONDS = 0.6;
const SHIVER_MS = 80;

/** Light of a monster with flames on its head, of the fire in a chimney and of a boss that glows all over. `rise` is the distance to its middle. */
const HEAT = { small: { radius: 30, rise: 6 }, chimney: { radius: 22, rise: 30 }, boss: { radius: 46, rise: 10 }, cart: { radius: 26, rise: 8 } } as const;

interface MonsterSprite {
  readonly body: Phaser.GameObjects.Sprite;
  /** Exclamation mark when the monster winds up for an attack. */
  readonly alert: Phaser.GameObjects.Image;
  /** Ice or vines around it. */
  readonly bond: Phaser.GameObjects.Image;
  /** Mirror images at the other spots. */
  readonly images: readonly Phaser.GameObjects.Image[];
  /** Behind the engine, from the front to the back. */
  readonly carts: readonly Phaser.GameObjects.Image[];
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
      ({ body, alert, bond, images, carts }, monster) => {
        const from = before.get(monster.id) ?? monster;
        const depth = monsterDepth(monster.kind, monster.y);
        // Whoever jumps somewhere else does not slide there.
        const share = Math.hypot(monster.x - from.x, monster.y - from.y) > MAX_STEP ? 1 : alpha;
        const x = Math.round(Phaser.Math.Linear(from.x, monster.x, share));
        const y = Math.round(Phaser.Math.Linear(from.y, monster.y, share));
        body
          .setPosition(x, y)
          .setDepth(depth)
          .setFrame(this.frameOf(monster))
          // It shivers right before it gets up again.
          .setX(monster.mood === 'heap' && monster.remaining < SHIVER_SECONDS ? x + this.shiver() : x)
          .setAlpha(monster.hurt && !monster.hurt.isUnharmed ? HURT_ALPHA : 1);
        alert
          .setPosition(x, y - (hasBossLook(monster.kind) ? BOSS_ALERT_OFFSET : ALERT_OFFSET))
          .setDepth(depth + 1)
          .setVisible(monster.mood === 'windup' && monster.chasing && !monster.bound);
        const spots = spotsOf(monster, BALANCING).filter((spot) => Math.hypot(spot.x - monster.x, spot.y - monster.y) > 1);
        images.forEach((image, index) => {
          const spot = spots[index];
          image.setVisible(spot !== undefined && !monster.hurt);
          if (spot) image.setPosition(Math.round(spot.x), Math.round(spot.y)).setDepth(monsterDepth(monster.kind, spot.y)).setFrame(body.frame.name);
        });
        carts.forEach((cart, index) => {
          const now = monster.carts?.[index];
          cart.setVisible(now !== undefined);
          if (!now) return;
          const then = from.carts?.[index] ?? now;
          const isLast = index === monster.carts.length - 1;
          const ahead = monster.carts[index - 1] ?? monster;
          const isUpright = Math.abs(ahead.y - now.y) > Math.abs(ahead.x - now.x);
          const isBright = (Math.floor(this.scene.time.now / GLOW_MS) + index) % 2 === 1;
          cart
            .setPosition(Math.round(Phaser.Math.Linear(then.x, now.x, share)), Math.round(Phaser.Math.Linear(then.y, now.y, share)))
            .setDepth(monsterDepth(monster.kind, now.y))
            .setFrame((isLast ? CART_FRAMES.empty : CART_FRAMES.full[isBright ? 1 : 0]) + (isUpright ? CART_FRAMES.upright : 0));
        });
        bond.setVisible(monster.bound !== undefined);
        if (monster.bound) {
          bond.setPosition(x, y).setDepth(depth + 1).setFrame(MAGIC_FRAMES.bound[monster.bound.by]);
        }
      },
    );
  }

  /** Whoever is hot shines, except for a boss that has just cooled down. */
  fires(monsters: readonly MonsterState[]): Fire[] {
    return monsters.flatMap(({ id, kind, mood, phase, carts = [] }) => {
      const { body, carts: images = [] } = this.sprites.get(id) ?? {};
      if (!body || mood === 'open' || !BALANCING.combat.monsters[kind].isHot) return [];
      const { radius, rise } = HEAT[!hasBossLook(kind) ? 'small' : phase === 1 ? 'boss' : 'chimney'];
      const coal = images.slice(0, Math.max(0, carts.length - 1));
      return [
        { id: `monster-${String(id)}`, x: body.x, y: body.y - rise, radius },
        ...coal.map(({ x, y }, index) => ({ id: `monster-${String(id)}-${String(index)}`, x, y: y - HEAT.cart.rise, radius: HEAT.cart.radius })),
      ];
    });
  }

  destroy(): void {
    this.render([], [], 1);
  }

  private create({ kind }: MonsterState): MonsterSprite {
    const isBoss = hasBossLook(kind);
    const sheet = kind === 'log' ? SHEETS.log : isBoss ? SHEETS.bosses : SHEETS.monsters;
    const originY = kind === 'log' ? LOG_ORIGIN_Y : isBoss ? BOSS_ORIGIN_Y : SMALL_ORIGIN_Y;
    const body = this.scene.add
      .sprite(0, 0, sheet.key)
      .setOrigin(0.5, originY);
    const alert = this.scene.add.image(0, 0, SHEETS.objects.key, OBJECT_FRAMES.exclamation);
    const bond = this.scene.add.image(0, 0, SHEETS.magic.key);
    const spots = Math.max(...(BALANCING.combat.monsters[kind].phases ?? []).map(({ blinks = [] }) => blinks.length), 1) - 1;
    const images = Array.from({ length: spots }, () =>
      this.scene.add.image(0, 0, sheet.key).setOrigin(0.5, originY).setAlpha(IMAGE_ALPHA).setVisible(false),
    );
    const length = BALANCING.combat.monsters[kind].phases?.[0].train?.carts ?? 0;
    const carts = Array.from({ length }, () => this.scene.add.image(0, 0, SHEETS.carts.key).setOrigin(0.5, CART_ORIGIN_Y));
    return {
      body,
      alert,
      bond,
      images,
      carts,
      destroy: () => {
        body.destroy();
        alert.destroy();
        bond.destroy();
        [...images, ...carts].forEach((image) => {
          image.destroy();
        });
      },
    };
  }

  private shiver(): number {
    return Math.floor(this.scene.time.now / SHIVER_MS) % 2;
  }

  private frameOf(monster: MonsterState): number {
    const { kind, mood, facing, id, bound, phase = 0 } = monster;
    const beat = (duration: number, count: number): number =>
      bound ? 0 : (Math.floor(this.scene.time.now / duration) + id) % count;
    if (kind === 'log') {
      if (mood === 'sleep') return LOG_SLEEP_FRAMES[beat(SLEEP_MS, 4)] ?? LOG_SLEEP_FRAMES[0];
      const frames = LOG_WALK_FRAMES[facing];
      return frames[mood === 'walk' ? beat(WALK_MS, 4) : 0] ?? frames[0];
    }
    if (mood === 'heap') return HEAP_FRAME;
    if (hasBossLook(kind)) {
      if (mood === 'open' || (monster.hurt && !monster.hurt.isUnharmed)) return bossFrame(kind, phase, 'open');
      // Up again after a dive it looks the same as when it winds up.
      if (mood === 'windup' || (!isUnder(monster, BALANCING) && isDiver(kind, phase))) return bossFrame(kind, phase, 'windup');
      return bossFrame(kind, phase, 'step', mood === 'walk' ? beat(WALK_MS, 2) : beat(BREATH_MS, 2));
    }
    const frames = MONSTER_FRAMES[kind];
    // Bats always flutter and flames always flicker, the others only move while walking.
    return frames[mood === 'walk' || kind === 'bat' || kind === 'ember' ? beat(WALK_MS, 2) : 0] ?? frames[0];
  }
}

function isDiver(kind: MonsterState['kind'], phase: 0 | 1): boolean {
  return BALANCING.combat.monsters[kind].phases?.[phase].dives === true;
}
