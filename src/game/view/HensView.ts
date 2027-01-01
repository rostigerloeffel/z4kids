import type Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { FEATHER_FRAMES, henFrame, NET_FRAMES } from '../../content/tilesets/z4kids';
import type { Place, Point } from '../../core/place';
import type { Bird, GameState, HenState } from '../../core/state';
import { figureDepth, insectDepth } from './depth';
import { syncSprites } from './sprites';

const STEP_MS = { walk: 180, hurry: 100, flee: 70 } as const;
const FLAP_MS = 70;
/** Now and then a resting hen pecks twice. */
const PECK = { everyMs: 2100, ms: 150 };
/** The feet stand a little below the middle of the hit area. */
const FEET = 2;
/** Frightened it hops, the flock passes at the height of the hero. */
const HOP = 3;
const HEIGHT = 12;
const SHADOW_DEPTH = 0.4;
const FEATHERS = { ms: 900, spread: 12, rise: 10, fall: 8 };

interface BirdSprite {
  readonly body: Phaser.GameObjects.Image;
  readonly shadow: Phaser.GameObjects.Image;
  destroy(): void;
}

/** Hens on the ground and the flock that stands up for them. */
export class HensView {
  private readonly scene: Phaser.Scene;
  private readonly hens: readonly Phaser.GameObjects.Image[];
  private readonly birds = new Map<number, BirdSprite>();
  private readonly feathers = new Set<Phaser.GameObjects.Image>();

  constructor(scene: Phaser.Scene, { hens }: Place) {
    this.scene = scene;
    this.hens = hens.map(({ x, y }) => scene.add.image(x, y, SHEETS.village.key));
  }

  render(previous: GameState, state: GameState, alpha: number): void {
    const isSame = previous.place === state.place;
    const { now } = this.scene.time;
    state.hens.forEach((hen, index) => {
      const at = between((isSame ? previous.hens[index] : undefined) ?? hen, hen, alpha);
      const isUp = hen.mood === 'flee' && beat(now, 2 * FLAP_MS, index) === 1;
      this.hens[index]
        ?.setFrame(frameOf(hen, index, now))
        .setFlipX(hen.facing === 'right')
        .setPosition(Math.round(at.x), Math.round(at.y) - FEET - (isUp ? HOP : 0))
        .setDepth(figureDepth(at.y));
    });
    const before = new Map((previous.flock?.birds ?? []).map((bird) => [bird.id, bird]));
    syncSprites(
      this.birds,
      state.flock?.birds ?? [],
      () => this.createBird(),
      (sprite, bird) => {
        this.updateBird(sprite, bird, between(before.get(bird.id) ?? bird, bird, alpha));
      },
    );
  }

  /** A few feathers sail to the ground. */
  ruffle({ x, y }: Point): void {
    FEATHER_FRAMES.forEach((frame, index) => {
      const side = index - 1;
      const image = this.scene.add.image(x + 4 * side, y - 4, SHEETS.village.key, frame).setDepth(insectDepth(y));
      this.feathers.add(image);
      const flight = { share: 0 };
      this.scene.tweens.add({
        targets: flight,
        share: 1,
        duration: FEATHERS.ms,
        onUpdate: () => {
          const { share } = flight;
          const height = FEATHERS.rise * Math.sin(share * Math.PI) - FEATHERS.fall * share;
          image.setPosition(Math.round(x + side * (4 + FEATHERS.spread * share)), Math.round(y - 4 - height));
        },
        onComplete: () => {
          this.feathers.delete(image);
          image.destroy();
        },
      });
    });
  }

  destroy(): void {
    [...this.hens, ...this.birds.values(), ...this.feathers].forEach((image) => {
      image.destroy();
    });
    this.birds.clear();
    this.feathers.clear();
  }

  private createBird(): BirdSprite {
    const shadow = this.scene.add.image(0, 0, SHEETS.insects.key, NET_FRAMES.shadow).setDepth(SHADOW_DEPTH);
    const body = this.scene.add.image(0, 0, SHEETS.village.key);
    return {
      body,
      shadow,
      destroy: () => {
        body.destroy();
        shadow.destroy();
      },
    };
  }

  private updateBird({ body, shadow }: BirdSprite, { id, heading }: Bird, at: Point): void {
    const [x, y] = [Math.round(at.x), Math.round(at.y)];
    body
      .setFrame(henFrame(id, 'flap', beat(this.scene.time.now, FLAP_MS, id)))
      .setFlipX(heading.x > 0)
      .setPosition(x, y - HEIGHT)
      .setDepth(insectDepth(at.y));
    shadow.setPosition(x, y + FEET);
  }
}

function frameOf({ mood }: HenState, index: number, now: number): number {
  if (mood === 'flee') return henFrame(index, 'flap', beat(now, FLAP_MS, index));
  if (mood !== 'rest') return henFrame(index, beat(now, STEP_MS[mood], index) === 1 ? 'step' : 'stand');
  const since = (now + index * 530) % PECK.everyMs;
  return henFrame(index, since < 4 * PECK.ms && Math.floor(since / PECK.ms) % 2 === 0 ? 'peck' : 'stand');
}

/** 0 or 1 in turns, not for all hens at the same time. */
function beat(now: number, duration: number, index: number): number {
  return Math.floor(now / duration + index * 0.37) % 2;
}

function between(from: Point, to: Point, alpha: number): Point {
  return { x: from.x + (to.x - from.x) * alpha, y: from.y + (to.y - from.y) * alpha };
}
