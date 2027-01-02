import { describe, expect, it } from 'vitest';
import { wound } from './bosses';
import { createConfig, createPlace } from './fixtures';
import { createInitialState, step, type GameState, type SimulationConfig } from './simulation';
import type { MonsterState, MonsterTraits, OutburstTraits } from './state';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };

/** The boss stands in the middle of the field and has two rounds in its first phase. */
function setup(outburst: OutburstTraits) {
  const traits: MonsterTraits = {
    size: 16, health: 8, speed: 0, chaseSpeed: 0, sight: 300,
    restSeconds: 0.5, windupSeconds: 0.5, walkSeconds: 1, movement: 'any', sleeps: false,
    phases: [{ opensBy: 'bomb', openSeconds: 2, rounds: 2, outburst }, { opensBy: 'bomb' }],
  };
  const field = createPlace({ monsters: [{ kind: 'golem', position: { x: 80, y: 80 }, deed: 'golem' }] });
  const base = createConfig({ field });
  const config: SimulationConfig = { ...base, combat: { ...base.combat, monsters: { ...base.combat.monsters, golem: traits } } };
  const initial = createInitialState(config);
  const open = { ...bossOf(initial), mood: 'open', remaining: 2 } as const;
  const start: GameState = { ...initial, player: { ...initial.player, x: 20, y: 130 }, monsters: [wound(open, 99, config)] };
  const run = (state: GameState, seconds: number) => {
    const states: GameState[] = [state];
    const events: string[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      const result = step(states.at(-1) ?? state, idle, config, STEP);
      states.push(result.state);
      events.push(...result.events.map(({ type }) => type));
    }
    return { states, events, last: states.at(-1) ?? state };
  };
  return { config, open, start, run };
}

const bossOf = (state: GameState): MonsterState => {
  const [boss] = state.monsters;
  if (!boss) throw new Error('The boss is gone.');
  return boss;
};

const RING: OutburstTraits = { kind: 'ring', warnSeconds: 0.5, beats: 2, beatSeconds: 0.5 };

describe('The outburst of a boss', () => {
  it('follows after every round, however strong the blow was', () => {
    const { config, open, start } = setup(RING);
    expect(bossOf(start)).toMatchObject({ health: 6, mood: 'rest', outburst: { warning: 0.5 } });
    expect(wound(open, 1, config)).toMatchObject({ health: 7, mood: 'open' });
    expect(wound({ ...bossOf(start), outburst: undefined }, 99, config)).toMatchObject({ health: 4, phase: 1, outburst: undefined });
  });

  it('gives a warning first and ends with a rest', () => {
    const { start, run } = setup(RING);
    expect(run(start, 0.4).last.shots).toHaveLength(0);
    const { last, events } = run(start, 1.6);
    expect(events.filter((type) => type === 'shot-thrown')).toHaveLength(2);
    expect(bossOf(last)).toMatchObject({ mood: 'rest', outburst: undefined });
  });

  it('hops from spot to spot and ends at home', () => {
    const { start, run } = setup({ kind: 'hop', warnSeconds: 0, beats: 2, beatSeconds: 0.5, spots: [{ x: 30, y: 0 }, { x: 0, y: 0 }] });
    const { states, events, last } = run(start, 1.2);
    expect(Math.max(...states.map((state) => bossOf(state).x))).toBeCloseTo(110);
    expect(events.filter((type) => type === 'shot-thrown')).toHaveLength(2);
    expect(bossOf(last)).toMatchObject({ x: 80, y: 80 });
  });

  it('lets something fall where the player stands, which only hurts when it lands', () => {
    const { start, run } = setup({ kind: 'rain', warnSeconds: 0, beats: 1, beatSeconds: 0.5 });
    const falling = run(start, 0.5);
    expect(bossOf(falling.last).outburst?.drops).toMatchObject([{ x: 20, y: 130 }]);
    expect(falling.events).not.toContain('player-hurt');
    expect(run(falling.last, 0.7).events).toContain('player-hurt');
    const aside = { ...falling.last, player: { ...falling.last.player, x: 50 } };
    expect(run(aside, 0.7).events).not.toContain('player-hurt');
  });

  it('slides off the walls and stays in the room', () => {
    const { start, run } = setup({ kind: 'slide', warnSeconds: 0, beats: 1, beatSeconds: 3, speed: 120 });
    const away = { ...start, player: { ...start.player, invulnerable: 9 } };
    const ways = new Set(run(away, 2.5).states.map((state) => Math.sign(bossOf(state).heading.x)));
    expect(ways).toContain(1);
    expect(ways).toContain(-1);
  });
});
