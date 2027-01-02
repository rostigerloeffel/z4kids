import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import { createInitialState, step, type GameState, type PlayerCommand, type SimulationConfig } from './simulation';
import type { BossPhase, MonsterState, MonsterTraits } from './state';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };
const STACK: BossPhase = { opensBy: 'hook', rounds: 2, balls: { waitSeconds: 2, rollSpeed: 60 } };
const TRAITS: MonsterTraits = {
  size: 16, health: 8, speed: 0, chaseSpeed: 0, sight: 0,
  restSeconds: 0.5, windupSeconds: 0.5, walkSeconds: 1, movement: 'any', sleeps: false, phases: [STACK, { opensBy: 'hook' }],
};

/** The snowman stands to the right of the player, who has the hook. */
function setup() {
  const field = createPlace({ monsters: [{ kind: 'yeti', position: { x: 130, y: 80 }, deed: 'yeti' }] });
  const base = createConfig({ field });
  const config: SimulationConfig = { ...base, combat: { ...base.combat, monsters: { ...base.combat.monsters, yeti: TRAITS } } };
  const initial = createInitialState(config);
  const start: GameState = {
    ...initial,
    player: { ...initial.player, x: 80, y: 80, facing: 'right' },
    gear: { ...initial.gear, owned: ['sword', 'hook'], item: 'hook' },
  };
  const run = (state: GameState, seconds: number, command: PlayerCommand = idle) => {
    let current = state;
    const events: string[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      const result = step(current, i === 0 ? command : idle, config, STEP);
      current = result.state;
      events.push(...result.events.map(({ type }) => type));
    }
    return { state: current, events };
  };
  return { start, run };
}

const bossOf = (state: GameState): MonsterState => {
  const [boss] = state.monsters;
  if (!boss) throw new Error('The boss is gone.');
  return boss;
};
const withBall = (state: GameState, health: number, waiting = 2): GameState => ({
  ...state, monsters: [{ ...bossOf(state), health, mood: 'open', ball: { x: 96, y: 80, waiting } }],
});

describe('Loose balls', () => {
  it('come along with the hook up to the player, the rest stays helpless', () => {
    const { start, run } = setup();
    const { state, events } = run(start, 1, { ...idle, use: 'item' });
    expect(events).toContain('boss-opened');
    expect(bossOf(state)).toMatchObject({ x: 130, mood: 'open', health: 8 });
    expect(bossOf(state).ball?.x).toBeLessThan(105);
    expect(state.hook).toBeUndefined();
  });

  it('roll back after a while and make it whole again', () => {
    const { start, run } = setup();
    const { state } = run(withBall(start, 8, 0.2), 1);
    expect(bossOf(state).ball).toBeUndefined();
    expect(bossOf(state)).toMatchObject({ health: 8, mood: 'rest' });
  });

  it('burst after their share of the blows', () => {
    const { start, run } = setup();
    const first = run(withBall(start, 8), 0.3, { ...idle, use: 'weapon' });
    expect(bossOf(first.state)).toMatchObject({ health: 7, mood: 'open' });
    expect(first.events).not.toContain('ball-burst');
    const second = run(withBall(start, 7), 0.3, { ...idle, use: 'weapon' });
    expect(second.events).toContain('ball-burst');
    expect(bossOf(second.state)).toMatchObject({ health: 6, mood: 'rest', ball: undefined });
  });

  it('change the boss with the last one', () => {
    const { start, run } = setup();
    const { state, events } = run(withBall(start, 5), 0.3, { ...idle, use: 'weapon' });
    expect(events).toEqual(expect.arrayContaining(['ball-burst', 'boss-changed']));
    expect(bossOf(state)).toMatchObject({ health: 4, phase: 1, ball: undefined });
  });
});
