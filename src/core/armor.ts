import type { GameState, StepResult } from './state';
import { isDressedAs } from './wardrobe';

/** The armor of a complete knight holds off one hit from any side, then it needs a rest. */
export function isArmored(state: Pick<GameState, 'wardrobe' | 'armorRest'>): boolean {
  return isDressedAs(state, 'knight') && state.armorRest <= 0;
}

/** It rests no matter what the player wears, so changing clothes does not help. */
export function restArmor(state: GameState, stepSeconds: number): StepResult {
  if (state.armorRest <= 0) return { state, events: [] };
  const next = { ...state, armorRest: Math.max(0, state.armorRest - stepSeconds) };
  const { x, y } = next.player;
  return { state: next, events: isArmored(next) ? [{ type: 'armor-ready', at: { x, y } }] : [] };
}
