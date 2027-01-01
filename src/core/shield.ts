import { isShield, isShieldResting, loseShield } from './gear';
import { DIRECTIONS, type Direction, type Point } from './place';
import type { GameState, SimulationConfig, StepResult } from './state';

/** Cosine of the angle to both sides that still counts as the front. Diagonal hits are held off as well. */
const FRONT = 0.5;

/** The shield is up as long as a hand is free for it. */
export function isShieldUp({ player, gear }: GameState): boolean {
  const isBusy = player.action !== undefined || player.knock !== undefined || player.carrying !== undefined;
  return gear.shield !== undefined && !isShieldResting(gear) && !isBusy;
}

/** Whether something lies in front of somebody who looks in this direction, seen from there. */
export function isInFront(facing: Direction, from: Point): boolean {
  const ahead = DIRECTIONS[facing];
  return from.x * ahead.x + from.y * ahead.y >= FRONT * Math.hypot(from.x, from.y);
}

/** It works on its own against everything from the front. */
export function isGuarded(state: GameState, from: Point): boolean {
  return isShieldUp(state) && isInFront(state.player.facing, from);
}

/** The shield holds off a hit. Fire still does no harm, but wood burns afterwards. */
export function holdOff(state: GameState, at: Point, isHot: boolean, config: SimulationConfig): StepResult {
  const { shield } = state.gear;
  if (!shield) return { state, events: [] };
  const blocked = { type: 'shield-blocked', at, shield } as const;
  if (!isHot || shield !== 'wood') return { state, events: [blocked] };
  return {
    state: { ...state, gear: loseShield(state.gear), shieldDue: config.combat.shieldAfterFire },
    events: [blocked, { type: 'shield-burned', at }],
  };
}

/**
 * Whoever has no shield gets one from a defeated monster: by luck, but at the latest when it is due.
 * If it stays behind, the very next monster has another one.
 */
export function dropsShield(
  { gear, shieldDue }: Pick<GameState, 'gear' | 'shieldDue'>,
  luck: () => number,
  { combat }: SimulationConfig,
): { readonly isDropped: boolean; readonly shieldDue: number } {
  if (gear.owned.some(isShield) || isShieldResting(gear)) return { isDropped: false, shieldDue };
  const isDropped = shieldDue <= 1 || luck() < combat.shieldChance;
  return { isDropped, shieldDue: isDropped ? 1 : shieldDue - 1 };
}
