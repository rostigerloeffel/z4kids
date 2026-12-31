import { describe, expect, it } from 'vitest';
import { createConfig, createPlace, EMPTY_GRID } from './fixtures';
import type { Place } from './place';
import { restoreGame, toSavedGame } from './save';
import { createInitialState, step, type GameEvent, type GameState, type PlayerCommand } from './simulation';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };
const use = { ...idle, use: 'item' } as const;

/** The player stands at 45, 45, looks to the right and has a boomerang at hand. */
function setup(place: Partial<Place>) {
  const config = createConfig({ field: createPlace(place) }, { x: 45, y: 45 });
  const run = (from: GameState, command: PlayerCommand, seconds: number) => {
    let state = from;
    const events: GameEvent[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      const result = step(state, i === 0 ? command : { moveX: command.moveX, moveY: command.moveY }, config, STEP);
      state = result.state;
      events.push(...result.events);
    }
    return { state, types: events.map(({ type }) => type) };
  };
  const initial = createInitialState(config);
  const start: GameState = {
    ...initial,
    player: { ...initial.player, facing: 'right' },
    gear: { owned: ['sword', 'boomerang'], weapon: 'sword', item: 'boomerang' },
  };
  return { start, run, config };
}

const wall = (column: number): Place['solid'] => EMPTY_GRID.map((line) => line.map((_, other) => other === column));

describe('Boomerang', () => {
  it('comes back into the hand', () => {
    const { start, run } = setup({});
    const { state, types } = run(start, use, 2);
    expect(types).toEqual(['boomerang-thrown', 'boomerang-caught']);
    expect(state.boomerang).toBeUndefined();
  });

  it('is thrown only once at a time', () => {
    const { start, run } = setup({});
    expect(run(run(start, use, 0.4).state, use, 0.1).types).toEqual([]);
  });

  it('fetches coins and keys across the water', () => {
    const { start, run, config } = setup({
      solid: wall(6),
      low: wall(6),
      water: wall(6),
      coins: [{ x: 75, y: 45 }],
      goods: [{ kind: 'key', position: { x: 85, y: 45 } }],
    });
    const { state, types } = run(start, use, 2);
    expect(types).toContain('coin-collected');
    expect(types).toContain('goods-collected');
    expect(state).toMatchObject({ score: 1, keys: { field: 1 }, bag: {}, taken: { field: [0] } });
    expect(restoreGame(toSavedGame(state, config), config).keys).toEqual({ field: 1 });
  });

  it('bounces off walls and reaches nothing behind them', () => {
    const { start, run } = setup({ solid: wall(6), coins: [{ x: 75, y: 45 }] });
    const { state, types } = run(start, use, 2);
    expect(types).toEqual(['boomerang-thrown', 'boomerang-bounced', 'boomerang-caught']);
    expect(state.score).toBe(0);
  });

  it('stuns monsters for a moment without hurting them', () => {
    const { start, run } = setup({ monsters: [{ kind: 'slime', position: { x: 75, y: 45 } }] });
    const { state, types } = run(start, use, 0.4);
    expect(types).toContain('monster-bound');
    expect(state.monsters[0]).toMatchObject({ bound: { by: 'stun' }, health: start.monsters[0]?.health });
    expect(run(state, idle, 1.2).state.monsters[0]?.bound).toBeUndefined();
  });

  it('leaves levers alone, they belong to the bow', () => {
    const { start, run } = setup({
      solid: wall(7),
      switches: [{ kind: 'lever', position: { x: 75, y: 45 } }],
      gates: [{ tiles: [{ x: 95, y: 45 }], opens: { by: 'switches', switches: [0] } }],
    });
    expect(run(start, use, 2).types).not.toContain('gate-opened');
  });
});
