import type { Place } from './place';
import type { GameState, SimulationConfig, StepResult } from './state';

/** Is somebody hurt and close enough to a fountain? */
export function isAtSpring({ player }: Pick<GameState, 'player'>, { springs }: Place, reach: number): boolean {
  return player.health < player.maxHealth && springs.some(({ x, y }) => Math.hypot(x - player.x, y - player.y) <= reach);
}

/** Beside a fountain one half of a heart after the other comes back, without a key and as often as needed. */
export function restAtSpring(state: GameState, { spring }: SimulationConfig, place: Place, stepSeconds: number): StepResult {
  if (!isAtSpring(state, place, spring.reach)) {
    return { state: state.rested === 0 ? state : { ...state, rested: 0 }, events: [] };
  }
  const rested = state.rested + stepSeconds;
  if (rested < spring.seconds) return { state: { ...state, rested }, events: [] };
  const { player } = state;
  return {
    state: { ...state, rested: 0, player: { ...player, health: player.health + 1 } },
    events: [{ type: 'heart-collected', at: { x: player.x, y: player.y } }],
  };
}
