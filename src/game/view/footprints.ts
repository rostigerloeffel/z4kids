import { DIRECTIONS, type Direction, type Point } from '../../core/place';
import type { SoftGround } from '../../content/tilesets';

/** Pixels from one print to the next. */
const STRIDE = 12;
/** Whoever gets further than this at once has not walked there. */
const LEAP = 16;
/** From the middle of the body to each foot. */
const FOOT_DISTANCE = 3;
const FRESH_SECONDS = 2.5;
const FADING_SECONDS = 2;

export interface Footprint extends Point {
  readonly facing: Direction;
  readonly ground: SoftGround;
  readonly age: number;
}

/** What the hero leaves behind. Only for the eye, so it is not part of the state. */
export class Footprints {
  private trail: readonly Footprint[] = [];
  private last?: Point | undefined;
  private walked = 0;
  private isLeft = false;

  get prints(): readonly Footprint[] {
    return this.trail;
  }

  clear(): void {
    this.trail = [];
    this.last = undefined;
  }

  age(seconds: number): void {
    this.trail = this.trail
      .map((print) => ({ ...print, age: print.age + seconds }))
      .filter(({ age }) => age < FRESH_SECONDS + FADING_SECONDS);
  }

  /** `feet` is where the hero is now. `groundAt` tells for each foot whether it sinks in. */
  follow(feet: Point, facing: Direction, isWalking: boolean, groundAt: (foot: Point) => SoftGround | undefined): void {
    const { last } = this;
    this.last = feet;
    const distance = last ? Math.hypot(feet.x - last.x, feet.y - last.y) : 0;
    if (!isWalking || distance > LEAP) return;
    this.walked += distance;
    if (this.walked < STRIDE) return;
    this.walked %= STRIDE;
    this.isLeft = !this.isLeft;
    const ahead = DIRECTIONS[facing];
    const side = this.isLeft ? -FOOT_DISTANCE : FOOT_DISTANCE;
    const foot = { x: Math.round(feet.x - ahead.y * side), y: Math.round(feet.y + ahead.x * side) };
    const ground = groundAt(foot);
    if (ground) this.trail = [...this.trail, { ...foot, facing, ground, age: 0 }];
  }
}

/** From 1 for a fresh print to 0. */
export function strengthOf({ age }: Footprint): number {
  return Math.min(1, Math.max(0, 1 - (age - FRESH_SECONDS) / FADING_SECONDS));
}
