import { isBoss, traitsOf } from './bosses';
import type { GameState, PlayerCommand, SimulationConfig, StepResult, Tip } from './state';

/**
 * The player has lost against a boss. The companion knows what would have helped in this phase: the first time
 * a hint, from then on what to do. Before it has introduced itself it keeps quiet.
 */
export function giveTip(state: GameState, config: SimulationConfig): StepResult {
  const boss = state.monsters.find((monster) => monster.scene === state.scene && isBoss(monster, config));
  if (!boss || state.told === undefined) return { state, events: [] };
  const [first, second] = state.losses[boss.kind] ?? [0, 0];
  const isSecondPhase = boss.phase === 1;
  const before = isSecondPhase ? second : first;
  const text = traitsOf(boss, config).tips?.[before === 0 ? 0 : 1];
  if (text === undefined) return { state, events: [] };
  return {
    state: {
      ...state,
      losses: { ...state.losses, [boss.kind]: isSecondPhase ? [first, second + 1] : [first + 1, second] },
      talk: { part: 'tip', text, remaining: config.talk.tipSeconds },
    },
    events: [{ type: 'talk-started', part: 'tip' }],
  };
}

/** The boss waits until the player has read it. */
export function continueTip(state: GameState, tip: Tip, { use }: PlayerCommand, stepSeconds: number): StepResult {
  if (tip.remaining === 0 && use) return { state: { ...state, talk: undefined }, events: [] };
  return { state: { ...state, talk: { ...tip, remaining: Math.max(0, tip.remaining - stepSeconds) } }, events: [] };
}
