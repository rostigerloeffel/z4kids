import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import { createInitialState, step, type GameState, type PlayerCommand, type SimulationConfig } from './simulation';
import type { BossPhase, CupTraits, Cups, MonsterState, MonsterTraits } from './state';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };
const strike = { ...idle, use: 'weapon' } as const;
const CUPS: CupTraits = { count: 3, gap: 30, swaps: 3, swapSeconds: 0.5, waitSeconds: 2 };
const HIDING: BossPhase = { opensBy: 'pot', openSeconds: 2, throws: true, shots: 2, chaseSpeed: 90, cups: CUPS };
const TRAITS: MonsterTraits = {
  size: 16, health: 8, speed: 0, chaseSpeed: 0, sight: 300,
  restSeconds: 0.5, windupSeconds: 0.5, walkSeconds: 1, movement: 'any', sleeps: false, phases: [{ opensBy: 'pot' }, HIDING],
};
const SETTLED: Cups = { under: 0, swapsLeft: 0, waiting: 2 };

/** The crab is at home at 80, 60. The player stands far below it. */
function setup() {
  const field = createPlace({ monsters: [{ kind: 'hermit', position: { x: 80, y: 60 }, deed: 'hermit' }] });
  const base = createConfig({ field });
  const config: SimulationConfig = { ...base, combat: { ...base.combat, monsters: { ...base.combat.monsters, hermit: TRAITS } } };
  const initial = createInitialState(config);
  const crab = (changes: Partial<MonsterState>): GameState => ({
    ...initial,
    player: { ...initial.player, x: 80, y: 130, facing: 'up' },
    monsters: initial.monsters.map((monster) => ({ ...monster, phase: 1, health: 4, ...changes })),
  });
  const run = (state: GameState, seconds: number, command: PlayerCommand = idle) => {
    let current = state;
    const events: string[] = [];
    const states: GameState[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      const result = step(current, i === 0 ? command : idle, config, STEP);
      current = result.state;
      states.push(current);
      events.push(...result.events.map(({ type }) => type));
    }
    return { state: current, events, states };
  };
  return { crab, run };
}

const at = (state: GameState, x: number, y: number): GameState => ({ ...state, player: { ...state.player, x, y } });

describe('Shell game', () => {
  it('begins at home, shuffles and waits for a guess', () => {
    const { crab, run } = setup();
    const { states, events, state } = run(crab({ x: 60, y: 80, mood: 'rest', remaining: 0.1 }), 4);
    expect(events).toContain('cups-placed');
    const swaps = states.filter(({ monsters }) => monsters[0]?.cups?.swap?.done === 0);
    expect(swaps).toHaveLength(3);
    expect(state.monsters[0]?.cups).toMatchObject({ swapsLeft: 0 });
  });

  it('never lets the boss jump, so that one can follow its chest', () => {
    const { crab, run } = setup();
    const { states } = run(crab({ mood: 'rest', remaining: 0 }), 3);
    states.reduce((before, state) => {
      const [a, b] = [before.monsters[0], state.monsters[0]];
      expect(Math.hypot((a?.x ?? 0) - (b?.x ?? 0), (a?.y ?? 0) - (b?.y ?? 0))).toBeLessThan(6);
      return state;
    });
  });

  it('opens the right chest with a blow', () => {
    const { crab, run } = setup();
    const { state, events } = run(at(crab({ x: 50, cups: SETTLED }), 50, 80), 0.1, strike);
    expect(events).toEqual(expect.arrayContaining(['cup-opened', 'boss-opened']));
    expect(state.monsters[0]).toMatchObject({ mood: 'open', cups: undefined });
  });

  it('spits after a wrong guess', () => {
    const { crab, run } = setup();
    const { state, events } = run(at(crab({ x: 50, cups: SETTLED }), 110, 80), 0.1, strike);
    expect(events).toContain('cup-opened');
    expect(state.monsters[0]).toMatchObject({ x: 50, mood: 'windup', cups: undefined, health: 4 });
    expect(run(state, 0.7).events).toContain('shot-thrown');
  });

  it('keeps the chests shut while they move, and bumps into whoever stands between them', () => {
    const { crab, run } = setup();
    const moving: Cups = { under: 0, swapsLeft: 2, waiting: 0, swap: { from: 0, to: 1, done: 0.1 } };
    const { events } = run(at(crab({ x: 50, cups: moving }), 50, 82), 0.1, strike);
    expect(events).toContain('blow-blocked');
    expect(events).not.toContain('cup-opened');
    expect(run(at(crab({ x: 50, cups: moving }), 52, 62), 0.1).events).toContain('player-hurt');
    expect(run(at(crab({ x: 50, cups: SETTLED }), 52, 62), 0.1).events).not.toContain('player-hurt');
  });

  it('comes out by itself if nobody guesses', () => {
    const { crab, run } = setup();
    expect(run(crab({ cups: { ...SETTLED, waiting: 0.1 } }), 0.2).state.monsters[0]).toMatchObject({ mood: 'windup', cups: undefined });
  });
});
