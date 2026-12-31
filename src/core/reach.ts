import type { Point } from './place';
import type { GameState } from './state';

/** Everything that picks up loose things: the player and whatever fetches for them. */
export function collectors({ player, boomerang }: Pick<GameState, 'player' | 'boomerang'>): Point[] {
  return boomerang ? [player, boomerang] : [player];
}

export function isWithin(reach: number, state: Pick<GameState, 'player' | 'boomerang'>, { x, y }: Point): boolean {
  return collectors(state).some((hand) => Math.hypot(x - hand.x, y - hand.y) <= reach);
}
