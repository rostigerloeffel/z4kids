import { DIRECTIONS, type Direction, type Point } from './place';
import type { GameState, TalkConfig } from './state';

/** Everything that picks up loose things: the player and whatever fetches for them. */
export function collectors({ player, boomerang }: Pick<GameState, 'player' | 'boomerang'>): Point[] {
  return boomerang ? [player, boomerang] : [player];
}

export function isWithin(reach: number, state: Pick<GameState, 'player' | 'boomerang'>, { x, y }: Point): boolean {
  return collectors(state).some((hand) => Math.hypot(x - hand.x, y - hand.y) <= reach);
}

/** Does the player stand right in front of it and look at it? */
export function isAhead(
  { x, y, facing }: Point & { readonly facing: Direction },
  target: Point,
  { reach, width }: Pick<TalkConfig, 'reach' | 'width'>,
): boolean {
  const { x: dx, y: dy } = DIRECTIONS[facing];
  const ahead = (target.x - x) * dx + (target.y - y) * dy;
  const aside = Math.abs((target.x - x) * dy) + Math.abs((target.y - y) * dx);
  return ahead > 0 && ahead <= reach && aside <= width / 2;
}
