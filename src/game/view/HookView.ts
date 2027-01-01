import Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { GEAR_FRAMES } from '../../content/tilesets/z4kids';
import { DIRECTIONS, type Direction, type Point } from '../../core/place';
import type { GameState } from '../../core/state';
import { chainLinks } from './chain';
import { figureDepth } from './depth';
import { pointTo } from './upright';

const MAX_LINKS = 24;
/** From the hero to the middle of the grip. Seen from the front the hands are close to the body. */
const GRIP_DISTANCE: Readonly<Record<Direction, number>> = { up: 8, down: 3, left: 7, right: 7 };
const HALF_GRIP = 3;

interface Throw {
  /** The drawn position of whoever holds the grip. */
  readonly hand: Point;
  readonly hook: Point;
  readonly direction: Direction;
}

/** Hook, chain and grip as one picture, for the world and for the stage in the inventory. */
export class ChainedHook {
  private readonly links: readonly Phaser.GameObjects.Image[];
  private readonly head: Phaser.GameObjects.Image;
  private readonly grip: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene) {
    const add = (frame: number): Phaser.GameObjects.Image => scene.add.image(0, 0, SHEETS.gear.key, frame).setVisible(false);
    // The chain ends below the head and inside of the grip.
    this.links = Array.from({ length: MAX_LINKS }, () => add(GEAR_FRAMES.link));
    this.head = add(GEAR_FRAMES.hookHead);
    this.grip = add(GEAR_FRAMES.hookGrip);
  }

  show({ hand, hook, direction }: Throw): void {
    const { x, y } = DIRECTIONS[direction];
    const head = { x: Math.round(hook.x), y: Math.round(hook.y) };
    const reach = Math.abs(x === 0 ? head.y - Math.round(hand.y) : head.x - Math.round(hand.x));
    const distance = GRIP_DISTANCE[direction];
    const links = chainLinks(reach, distance + HALF_GRIP);
    // The shank lies one pixel beside the middle of its picture, a link right in it.
    const aside = { x: x === 0 ? 1 : 0, y: y === 0 ? 1 : 0 };
    this.links.forEach((link, index) => {
      const at = links[index];
      link.setVisible(at !== undefined);
      if (at === undefined) return;
      const back = reach - at;
      pointTo(link, 'gear', GEAR_FRAMES.link, direction).setPosition(head.x - x * back + aside.x, head.y - y * back + aside.y);
    });
    pointTo(this.head, 'gear', GEAR_FRAMES.hookHead, direction).setVisible(true).setPosition(head.x, head.y);
    pointTo(this.grip, 'gear', GEAR_FRAMES.hookGrip, direction)
      .setVisible(true)
      .setPosition(Math.round(hand.x) + x * distance, Math.round(hand.y) + y * distance);
  }

  hide(): void {
    this.parts.forEach((part) => part.setVisible(false));
  }

  /** Equal depths keep the order in which the parts were added. */
  setDepth(depth: number): void {
    this.parts.forEach((part) => part.setDepth(depth));
  }

  destroy(): void {
    this.parts.forEach((part) => {
      part.destroy();
    });
  }

  private get parts(): readonly Phaser.GameObjects.Image[] {
    return [...this.links, this.head, this.grip];
  }
}

/** The thrown hook in the world. */
export class HookView {
  private readonly picture: ChainedHook;

  constructor(scene: Phaser.Scene) {
    this.picture = new ChainedHook(scene);
  }

  /** `hero` is the drawn position of the player. */
  render(previous: Pick<GameState, 'hook'>, { hook }: Pick<GameState, 'hook'>, alpha: number, hero: Point): void {
    if (!hook) {
      this.picture.hide();
      return;
    }
    const from = previous.hook ?? hook;
    const at = { x: Phaser.Math.Linear(from.x, hook.x, alpha), y: Phaser.Math.Linear(from.y, hook.y, alpha) };
    this.picture.show({ hand: hero, hook: at, direction: hook.direction });
    // Thrown away from the viewer, the chain starts behind the back of the hero.
    this.picture.setDepth(hook.direction === 'up' ? figureDepth(hero.y) - 1 : figureDepth(Math.max(hero.y, at.y)) + 1);
  }
}
