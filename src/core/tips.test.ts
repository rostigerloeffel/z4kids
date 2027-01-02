import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import { createInitialState, step, type GameState, type PlayerCommand, type SimulationConfig } from './simulation';

const STEP = 1 / 60;
const idle: PlayerCommand = { moveX: 0, moveY: 0 };
const press: PlayerCommand = { ...idle, use: 'weapon' };

function setup(kind: 'treant' | 'slime' = 'treant') {
  const field = createPlace({ monsters: [{ kind, position: { x: 100, y: 75 }, ...(kind === 'treant' && { deed: 'treant' }) }] });
  const base = createConfig({ field });
  const phases = [{ tips: ['look', 'shoot'] }, { tips: ['dodge', 'strike'] }] as const;
  const monsters = { ...base.combat.monsters, treant: { ...base.combat.monsters.treant, phases } };
  const config: SimulationConfig = { ...base, combat: { ...base.combat, monsters } };
  return { config, start: { ...createInitialState(config), told: 'bow' } satisfies GameState };
}

function run(state: GameState, command: PlayerCommand, seconds: number, config: SimulationConfig): GameState {
  let current = state;
  for (let i = 0; i < Math.round(seconds / STEP); i++) current = step(current, command, config, STEP).state;
  return current;
}

/** Loses in the given phase and returns what the companion says. */
function lose(state: GameState, phase: 0 | 1, config: SimulationConfig) {
  const monsters = state.monsters.map((monster) => ({ ...monster, ...(phase === 1 && { phase }) }));
  const result = step({ ...state, talk: undefined, transition: undefined, monsters, player: { ...state.player, health: 0 } }, idle, config, STEP);
  const { talk } = result.state;
  return { state: result.state, events: result.events.map(({ type }) => type), text: talk?.part === 'tip' ? talk.text : undefined };
}

describe('Tip after a defeat', () => {
  it('starts with a hint and then says what to do', () => {
    const { config, start } = setup();
    const first = lose(start, 0, config);
    expect(first.text).toBe('look');
    expect(first.events).toEqual(['player-fainted', 'talk-started']);
    const second = lose(first.state, 0, config);
    expect(second.text).toBe('shoot');
    expect(lose(second.state, 0, config).text).toBe('shoot');
  });

  it('belongs to the phase in which the player has lost', () => {
    const { config, start } = setup();
    const first = lose(start, 1, config);
    expect(first.text).toBe('dodge');
    const other = lose(first.state, 0, config);
    expect(other.text).toBe('look');
    expect(lose(other.state, 1, config).text).toBe('strike');
  });

  it('lets the boss wait and cannot be skipped by accident', () => {
    const { config, start } = setup();
    const { state } = lose(start, 0, config);
    const hasty = run(state, press, config.doorSeconds + 0.2, config);
    expect(hasty.talk).toBeDefined();
    const later = run(hasty, idle, 5, config);
    expect(later.talk).toBeDefined();
    expect(later.monsters).toEqual(state.monsters);
    expect(step(later, press, config, STEP).state.talk).toBeUndefined();
  });

  it('is only for bosses, and only once the companion is there', () => {
    const { config, start } = setup();
    expect(lose({ ...start, told: undefined }, 0, config).text).toBeUndefined();
    const weak = setup('slime');
    expect(lose(weak.start, 0, weak.config).text).toBeUndefined();
  });

  it('stays away when the boss is already beaten', () => {
    const { config, start } = setup();
    expect(lose({ ...start, monsters: [] }, 0, config).text).toBeUndefined();
  });
});
