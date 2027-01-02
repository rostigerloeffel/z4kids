import Phaser from 'phaser';
import { BALANCING } from '../../content/balancing';
import { SHEETS } from '../../content/tilesets';
import {
  LOG_SLEEP_FRAMES,
  LOG_WALK_FRAMES,
  OBJECT_FRAMES,
} from '../../content/tilesets/armm1998';
import { bossFrame, bossShotFrame, GOODS_SHADOW_FRAME, BOSS_EXTRAS, CART_FRAMES, hasBossLook, HEAP_FRAME, MAGIC_FRAMES, MONSTER_FRAMES, RIDER_FRAMES, SNOWMAN_FRAMES } from '../../content/tilesets/z4kids';
import { cupSpots } from '../../core/cups';
import { roundsLeft, spotsOf } from '../../core/bosses';
import { FALL_SECONDS, HOP_SHARE } from '../../core/outbursts';
import { isInTunnel } from '../../core/train';
import type { Point } from '../../core/place';
import type { Heap, MonsterState, TrainTraits } from '../../core/state';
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
const RIDER_ALERT_OFFSET = 54;
/** Mirror images of the witch. */
const IMAGE_ALPHA = 0.55;
/** The wheels stand as low as those of the engine. */
const CART_ORIGIN_Y = 20 / 32;
const RIDER_ORIGIN_Y = 48 / 60;
/** From the middle of a cart to the lower edge of its wheels. */
const WHEELS = 10;
/** Measured from where a tunnel lets out a train: the foot of the wall, the upper edge of the opening, the sign above it. */
const TUNNEL = { foot: -12, lintel: -39, sign: -48 };
/** On this way out of the tunnel the boss straightens up. */
const STRETCH = 16;
/** Further in it is darker. */
const DUSK = { length: 26, darkest: 70 };
/** A heap is flat, it lies at the lower edge of its picture. */
const HEAP_ORIGIN_Y = 39 / 48;
const GLOW_MS = 260;
const HURT_ALPHA = 0.5;
const SHIVER_SECONDS = 0.6;
const SHIVER_MS = 80;
/** So long the flames on a flag are to be seen. */
const BURN_SECONDS = 0.8;
const PEEP_SECONDS = 2;
const FALL_HEIGHT = 110;
const HOP_HEIGHT = 18;
/** More never are in the air at the same time. */
const MAX_DROPS = 4;

/** Light of a monster with flames on its head, of the fire in a chimney and of a boss that glows all over. `rise` is the distance to its middle. */
const HEAT = { small: { radius: 30, rise: 6 }, chimney: { radius: 22, rise: 30 }, boss: { radius: 46, rise: 10 }, cart: { radius: 26, rise: 8 }, rider: { radius: 22, rise: 42 } } as const;

type Picture = Phaser.GameObjects.Image | Phaser.GameObjects.Sprite;

interface MonsterSprite {
  readonly body: Phaser.GameObjects.Sprite;
  /** Exclamation mark when the monster winds up for an attack. */
  readonly alert: Phaser.GameObjects.Image;
  /** Ice or vines around it. */
  readonly bond: Phaser.GameObjects.Image;
  /** Mirror images at the other spots. */
  readonly images: readonly Phaser.GameObjects.Image[];
  /** The other carts of its train, from the front to the back. */
  readonly carts: readonly Phaser.GameObjects.Image[];
  readonly heaps: readonly Phaser.GameObjects.Image[];
  /** Chests of a shell game. */
  readonly cups: readonly Phaser.GameObjects.Image[];
  /** What falls from above, and its shadows. */
  readonly drops: readonly { readonly thing: Phaser.GameObjects.Image; readonly shadow: Phaser.GameObjects.Image }[];
  /** Torn out by the hook. */
  readonly ball: Phaser.GameObjects.Image;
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
      ({ body, alert, bond, images, carts, heaps, cups, drops, ball }, monster) => {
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
          .setX((monster.mood === 'heap' && monster.remaining < SHIVER_SECONDS) || isShaking(monster) ? x + this.shiver() : x)
          .setY(y - this.liftOf(monster))
          .setAlpha(monster.hurt && !monster.hurt.isUnharmed && !monster.ball ? HURT_ALPHA : 1);
        this.renderDrops(monster, drops);
        this.renderBall(from, monster, alpha, ball);
        alert
          .setPosition(x, y - (hasBossLook(monster.kind) ? BOSS_ALERT_OFFSET : ALERT_OFFSET))
          .setDepth(depth + 1)
          .setVisible(monster.mood === 'windup' && monster.chasing && !monster.bound);
        body.setVisible(!monster.heaps && !monster.cups);
        this.renderCups(from, monster, alpha, cups);
        this.renderTrain(from, monster, share, { body, carts, alert });
        const spots = spotsOf(monster, BALANCING).filter((spot) => Math.hypot(spot.x - monster.x, spot.y - monster.y) > 1);
        images.forEach((image, index) => {
          const spot = spots[index];
          image.setVisible(spot !== undefined && !monster.hurt);
          if (spot) image.setPosition(Math.round(spot.x), Math.round(spot.y)).setDepth(monsterDepth(monster.kind, spot.y)).setFrame(body.frame.name);
        });
        heaps.forEach((image, index) => {
          const now = monster.heaps?.[index];
          image.setVisible(now !== undefined);
          if (!now) return;
          const then = from.heaps?.[index] ?? now;
          // Sand gets restless before it slides.
          const isRestless = now.burntFor === undefined && now.sliding <= 0 && now.resting < SHIVER_SECONDS;
          image
            .setPosition(
              Math.round(Phaser.Math.Linear(then.x, now.x, alpha)) + (isRestless ? this.shiver() : 0),
              Math.round(Phaser.Math.Linear(then.y, now.y, alpha)),
            )
            .setDepth(monsterDepth(monster.kind, now.y))
            .setFrame(this.heapFrame(now, index));
        });
        bond.setVisible(monster.bound !== undefined);
        if (monster.bound) {
          bond.setPosition(x, y).setDepth(depth + 1).setFrame(MAGIC_FRAMES.bound[monster.bound.by]);
        }
      },
    );
  }

  /** The boss in its cart and the coal before and behind it. Away in the tunnels nobody is to be seen. */
  private renderTrain(from: MonsterState, monster: MonsterState, share: number, { body, carts, alert }: Pick<MonsterSprite, 'body' | 'carts' | 'alert'>): void {
    const { kind, home, heading, hurt, mood, ride } = monster;
    const train = trainOf(monster);
    carts.forEach((cart, index) => {
      const now = monster.carts?.[index];
      cart.setVisible(train !== undefined && ride !== undefined && now !== undefined);
      if (!train || !now) return;
      const then = from.carts?.[index] ?? now;
      const isBright = (Math.floor(this.scene.time.now / GLOW_MS) + index) % 2 === 1;
      cart
        .setPosition(Math.round(Phaser.Math.Linear(then.x, now.x, share)), Math.round(Phaser.Math.Linear(then.y, now.y, share)))
        .setDepth(monsterDepth(kind, now.y))
        .setFrame(CART_FRAMES.full[isBright ? 1 : 0] + (isUpright(now, home) ? CART_FRAMES.upright : 0));
      hideInTunnel(cart, home, train);
    });
    if (!train) {
      if (body.texture.key === SHEETS.riders.key) body.setTexture(SHEETS.bosses.key, this.frameOf(monster)).setOrigin(0.5, BOSS_ORIGIN_Y).setFlipX(false).clearTint().setCrop();
      return;
    }
    const isStunned = mood === 'open' || (hurt !== undefined && !hurt.isUnharmed);
    const frame = !isUpright(monster, home)
      ? RIDER_FRAMES[isStunned ? 'sideOpen' : 'side']
      : isStunned ? RIDER_FRAMES.frontOpen
        : heading.y < 0 ? RIDER_FRAMES.back : RIDER_FRAMES.front[Math.floor(this.scene.time.now / WALK_MS) % 2 === 0 ? 0 : 1];
    body.setTexture(SHEETS.riders.key, frame).setOrigin(0.5, RIDER_ORIGIN_Y).setFlipX(!isUpright(monster, home) && heading.x < 0).setVisible(ride !== undefined);
    hideInTunnel(body, home, train);
    const entrance = ride && train.tunnels[ride.from];
    // Halted on the way it whistles where it stands.
    if (entrance && !isInTunnel(monster, monster, train)) alert.setPosition(body.x, body.y - RIDER_ALERT_OFFSET);
    else if (entrance) alert.setPosition(home.x + entrance.x, home.y + entrance.y + TUNNEL.sign);
  }

  /** Whoever is hot shines, except for a boss that has just cooled down. */
  fires(monsters: readonly MonsterState[]): Fire[] {
    return monsters.flatMap((monster) => {
      const { id, kind, mood, phase } = monster;
      const { body, carts = [] } = this.sprites.get(id) ?? {};
      if (!body || !BALANCING.combat.monsters[kind].isHot) return [];
      const train = trainOf(monster);
      const { radius, rise } = HEAT[!hasBossLook(kind) ? 'small' : train ? 'rider' : phase === 1 ? 'boss' : 'chimney'];
      const isOut = (image: Picture): boolean => image.visible && (!train || !isDeepInside(image, monster.home, train));
      return [
        ...(mood !== 'open' && isOut(body) ? [{ id: `monster-${String(id)}`, x: body.x, y: body.y - rise, radius }] : []),
        ...carts.flatMap((cart, index) => (isOut(cart) ? [{ id: `monster-${String(id)}-${String(index)}`, x: cart.x, y: cart.y - HEAT.cart.rise, radius: HEAT.cart.radius }] : [])),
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
    const { cartsAhead = 0, cartsBehind = 0 } = BALANCING.combat.monsters[kind].phases?.[0].train ?? {};
    const carts = Array.from({ length: cartsAhead + cartsBehind }, () => this.scene.add.image(0, 0, SHEETS.carts.key).setOrigin(0.5, CART_ORIGIN_Y));
    const pieces = BALANCING.combat.monsters[kind].phases?.[1].heaps?.count ?? 0;
    const falling = (BALANCING.combat.monsters[kind].phases ?? []).some(({ outburst }) => outburst?.kind === 'rain') ? MAX_DROPS : 0;
    const drops = Array.from({ length: falling }, () => ({
      shadow: this.scene.add.image(0, 0, SHEETS.goods.key, GOODS_SHADOW_FRAME).setVisible(false),
      thing: this.scene.add.image(0, 0, SHEETS.shots.key, bossShotFrame(kind)).setVisible(false),
    }));
    const places = BALANCING.combat.monsters[kind].phases?.[1].cups?.count ?? 0;
    const cups = Array.from({ length: places }, () => this.scene.add.image(0, 0, sheet.key).setOrigin(0.5, BOSS_ORIGIN_Y).setVisible(false));
    const ball = this.scene.add.image(0, 0, sheet.key).setOrigin(0.5, BOSS_ORIGIN_Y).setVisible(false);
    const heaps = Array.from({ length: pieces }, () => this.scene.add.image(0, 0, sheet.key).setOrigin(0.5, HEAP_ORIGIN_Y));
    return {
      body,
      alert,
      bond,
      images,
      carts,
      heaps,
      cups,
      drops,
      ball,
      destroy: () => {
        body.destroy();
        alert.destroy();
        bond.destroy();
        [...images, ...carts, ...heaps, ...cups, ...drops.flatMap(({ thing, shadow }) => [thing, shadow]), ball].forEach((image) => {
          image.destroy();
        });
      },
    };
  }

  /** First only a shadow tells where something comes down. */
  private renderDrops({ outburst, kind }: MonsterState, pool: MonsterSprite['drops']): void {
    pool.forEach(({ thing, shadow }, index) => {
      const drop = outburst?.drops[index];
      shadow.setVisible(drop !== undefined);
      thing.setVisible(drop !== undefined);
      if (!drop) return;
      const [x, y] = [Math.round(drop.x), Math.round(drop.y)];
      shadow.setPosition(x, y).setDepth(monsterDepth(kind, 0));
      thing.setPosition(x, y - Math.round(FALL_HEIGHT * (drop.remaining / FALL_SECONDS))).setDepth(monsterDepth(kind, y) + 1);
    });
  }

  /** In the air between two spots. */
  private liftOf({ kind, phase, outburst }: MonsterState): number {
    const traits = BALANCING.combat.monsters[kind].phases?.[phase ?? 0].outburst;
    if (!outburst || outburst.warning > 0 || traits?.kind !== 'hop') return 0;
    const share = (outburst.elapsed % traits.beatSeconds) / (traits.beatSeconds * HOP_SHARE);
    return share < 1 ? Math.round(HOP_HEIGHT * Math.sin(Math.PI * share)) : 0;
  }

  /** Whoever watches closely sees it peep out once more before it comes out. */
  private renderCups(from: MonsterState, monster: MonsterState, alpha: number, images: readonly Phaser.GameObjects.Image[]): void {
    const traits = BALANCING.combat.monsters[monster.kind].phases?.[1].cups;
    const [then, now] = traits ? [cupSpots(from, traits), cupSpots(monster, traits)] : [[], []];
    const { swapsLeft = 0, waiting = 0, under, swap } = monster.cups ?? {};
    const isPeeping = !swap && (swapsLeft > 0 ? swapsLeft === traits?.swaps : waiting < PEEP_SECONDS);
    images.forEach((image, slot) => {
      const spot = now[slot];
      image.setVisible(spot !== undefined);
      if (!spot) return;
      // After a swap the chests count from the left again, so nothing slides then.
      const old = from.cups?.swapsLeft === swapsLeft ? then[slot] ?? spot : spot;
      image
        .setPosition(Math.round(Phaser.Math.Linear(old.x, spot.x, alpha)) + (isPeeping && slot === under ? this.shiver() : 0), Math.round(Phaser.Math.Linear(old.y, spot.y, alpha)))
        .setDepth(monsterDepth(monster.kind, spot.y))
        .setFrame(isPeeping && slot === under ? BOSS_EXTRAS.peepingChest : BOSS_EXTRAS.chest);
    });
  }

  private renderBall(from: MonsterState, { ball: now, hurt, kind }: MonsterState, alpha: number, image: Phaser.GameObjects.Image): void {
    image.setVisible(now !== undefined);
    if (!now) return;
    const then = from.ball ?? now;
    const isRolling = now.waiting <= 0;
    // It gets restless before it rolls off.
    const shift = !isRolling && now.waiting < SHIVER_SECONDS ? this.shiver() : 0;
    image
      .setPosition(Math.round(Phaser.Math.Linear(then.x, now.x, alpha)) + shift, Math.round(Phaser.Math.Linear(then.y, now.y, alpha)))
      .setDepth(monsterDepth(kind, now.y))
      .setFrame(SNOWMAN_FRAMES.ball[isRolling ? Math.floor(this.scene.time.now / WALK_MS) % 2 === 0 ? 0 : 1 : 0])
      .setAlpha(hurt ? HURT_ALPHA : 1);
  }

  private heapFrame({ burntFor, sliding }: Heap, index: number): number {
    if (burntFor !== undefined) return burntFor < BURN_SECONDS ? BOSS_EXTRAS.burningFlag : BOSS_EXTRAS.bareHeap;
    const beat = Math.floor(this.scene.time.now / (sliding > 0 ? WALK_MS : BREATH_MS)) + index;
    return bossFrame('golem', 1, 'step', beat % 2);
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
    if (monster.outburst && phase === 0) {
      if (kind === 'yeti') return SNOWMAN_FRAMES.hiding;
      if (kind === 'hermit') return monster.outburst.warning > 0 ? BOSS_EXTRAS.peepingChest : BOSS_EXTRAS.chest;
      // Its mouth stays shut, there is nothing to shoot at.
      if (kind === 'treant') return bossFrame(kind, phase, 'step', beat(WALK_MS, 2));
    }
    const { balls, rounds = 1 } = BALANCING.combat.monsters[kind].phases?.[phase] ?? {};
    if (balls && roundsLeft(monster, BALANCING) < rounds) {
      if (mood === 'open') return SNOWMAN_FRAMES.head;
      return mood === 'windup' ? SNOWMAN_FRAMES.windup : SNOWMAN_FRAMES.step[beat(BREATH_MS, 2) === 0 ? 0 : 1];
    }
    if (hasBossLook(kind)) {
      if (mood === 'open' || (monster.hurt && !monster.hurt.isUnharmed)) return bossFrame(kind, phase, 'open');
      if (mood === 'windup') return bossFrame(kind, phase, 'windup');
      return bossFrame(kind, phase, 'step', mood === 'walk' ? beat(WALK_MS, 2) : beat(BREATH_MS, 2));
    }
    const frames = MONSTER_FRAMES[kind];
    // Bats always flutter and flames always flicker, the others only move while walking.
    return frames[mood === 'walk' || kind === 'bat' || kind === 'ember' ? beat(WALK_MS, 2) : 0] ?? frames[0];
  }
}

/** Something is coming out of its crown, or it is about to break loose. */
function isShaking({ outburst, kind }: MonsterState): boolean {
  return outburst !== undefined && (outburst.warning > 0 || kind === 'treant');
}

function trainOf({ kind, phase }: MonsterState): TrainTraits | undefined {
  return BALANCING.combat.monsters[kind].phases?.[phase ?? 0].train;
}

/** All rails above the lane lead up into a tunnel. */
function isUpright({ y }: Point, home: Point): boolean {
  return y < home.y - 4;
}

function exitAbove({ x, y }: Point, home: Point, { tunnels }: TrainTraits): number | undefined {
  const tunnel = isUpright({ x, y }, home) ? tunnels.find((one) => Math.abs(home.x + one.x - x) <= 1) : undefined;
  return tunnel && home.y + tunnel.y;
}

function isDeepInside(image: Picture, home: Point, train: TrainTraits): boolean {
  const exit = exitAbove(image, home, train);
  return exit !== undefined && image.y + WHEELS < exit + TUNNEL.lintel;
}

/** Cuts off what is behind the wall above the opening. */
function hideInTunnel(image: Picture, home: Point, train: TrainTraits): void {
  const exit = exitAbove(image, home, train);
  const inside = exit === undefined ? -STRETCH : exit + TUNNEL.foot - image.y - WHEELS;
  if (exit === undefined || inside <= -STRETCH) {
    image.setCrop().clearTint();
    return;
  }
  const top = image.y - image.height * image.originY;
  const hidden = Math.max(0, exit + TUNNEL.lintel - top);
  const cut = Math.min(image.height, Math.round(hidden * Math.min(1, (inside + STRETCH) / STRETCH)));
  const light = Math.round(255 - (255 - DUSK.darkest) * Phaser.Math.Clamp(inside / DUSK.length, 0, 1));
  image.setCrop(0, cut, image.width, image.height - cut).setTint(Phaser.Display.Color.GetColor(light, light, light));
}
