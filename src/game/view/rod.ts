import type Phaser from 'phaser';
import { HELD_RODS } from '../../content/tilesets/z4kids';
import type { Direction, Point } from '../../core/place';
import { figureDepth } from './depth';

/** The line hangs slack until something pulls. */
export const SLACK = 7;
/** The line is tied to the top of the float. */
export const FLOAT_TOP = 5;
/** Further down than the tile ahead. */
const IN_FRONT = 20;

export interface Holder extends Point {
  readonly facing: Direction;
}

/** Puts the rod into the hand of the hero or a villager. */
export function holdRod(rod: Phaser.GameObjects.Image, { x, y, facing }: Holder, pose: keyof typeof HELD_RODS): void {
  const held = HELD_RODS[pose];
  rod
    .setFrame(held.frame)
    .setFlipX(held.isFlipped ?? false)
    .setPosition(x + held.x, y + held.y)
    // Held out in front it is nearer than anybody who stands there.
    .setDepth(figureDepth(y) + { up: -1, left: 1, right: 1, down: IN_FRONT }[facing]);
}

/** Now and then the float dips by a pixel, the water is never quite still. */
export function floatDip(seconds: number): number {
  return Math.floor(seconds * 1.2) % 2;
}
