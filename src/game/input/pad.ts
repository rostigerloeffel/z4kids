import type { PlayerCommand } from '../../core/state';

type Movement = Pick<PlayerCommand, 'moveX' | 'moveY'>;

export const NO_MOVEMENT: Movement = { moveX: 0, moveY: 0 };

/** tan(30°): straight directions cover 60° each, diagonals only 30°. Blocks can only be pushed straight. */
const DIAGONAL_FROM = Math.tan(Math.PI / 6);

/** Turns the offset of a finger from the center of the pad into one of eight directions. */
export function movementFor(x: number, y: number, deadZone: number): Movement {
  if (Math.hypot(x, y) < deadZone) return NO_MOVEMENT;
  const isHorizontal = Math.abs(x) > Math.abs(y) * DIAGONAL_FROM;
  const isVertical = Math.abs(y) > Math.abs(x) * DIAGONAL_FROM;
  return {
    moveX: isHorizontal ? Math.sign(x) : 0,
    moveY: isVertical ? Math.sign(y) : 0,
  };
}
