import { describe, expect, it } from 'vitest';
import { createConfig, createPlace, EMPTY_GRID } from './fixtures';
import type { Place, Point } from './place';
import { postAhead } from './hook';
import { createInitialState, step, type GameEvent, type GameState, type PlayerCommand } from './simulation';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };
const use = { ...idle, use: 'item' } as const;

/** The player stands at 45, 45, looks to the right and has a hook at hand. */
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
    gear: { owned: ['sword', 'hook'], weapon: 'sword', item: 'hook' },
  };
  const ahead = (state: GameState): Point | undefined => postAhead(state, config, createPlace(place));
  return { start, run, ahead };
}

const wall = (...columns: number[]): Place['solid'] =>
  EMPTY_GRID.map((line) => line.map((_, other) => columns.includes(other)));
/** A chasm across the whole place. */
const chasm = (...columns: number[]): Partial<Place> => ({
  low: wall(...columns),
  pits: columns.flatMap((column) => EMPTY_GRID.map((_, row): Point => ({ x: column * 10 + 5, y: row * 10 + 5 }))),
});

describe('Hook', () => {
  it('comes back when it catches nothing', () => {
    const { start, run } = setup({});
    const { state, types } = run(start, use, 2);
    expect(types).toEqual(['hook-shot']);
    expect(state.hook).toBeUndefined();
    expect(state.player).toMatchObject({ x: 45, y: 45 });
  });

  it('keeps the hands busy while it flies', () => {
    const { start, run } = setup({});
    const { state, types } = run(run(start, use, 0.1).state, { moveX: 0, moveY: 1, use: 'weapon' }, 0.1);
    expect(types).toEqual([]);
    expect(state.player.y).toBe(45);
  });

  it('pulls the player across a chasm to a post', () => {
    const { start, run } = setup({ ...chasm(6, 7), solid: wall(9), posts: [{ x: 95, y: 45 }] });
    const { state, types } = run(start, use, 2);
    expect(types).toEqual(['hook-shot', 'hook-caught']);
    expect(state.player).toMatchObject({ x: 85, y: 45, health: start.player.health });
    expect(state.hook).toBeUndefined();
  });

  it('does not reach a post beyond its chain', () => {
    const { start, run } = setup({ solid: wall(9), posts: [{ x: 125, y: 45 }] });
    expect(run(start, use, 2).state.player.x).toBe(45);
  });

  it('knows the post ahead only when it would grab it', () => {
    const post = { x: 95, y: 45 };
    const { start, ahead } = setup({ ...chasm(6, 7), solid: wall(9), posts: [post] });
    expect(ahead(start)).toEqual(post);
    expect(ahead({ ...start, player: { ...start.player, facing: 'up' } })).toBeUndefined();
    expect(ahead({ ...start, player: { ...start.player, y: 55 } })).toBeUndefined();
    const far = setup({ solid: wall(12), posts: [{ x: 125, y: 45 }] });
    expect(far.ahead(far.start)).toBeUndefined();
    const hidden = setup({ solid: wall(7), posts: [post] });
    expect(hidden.ahead(hidden.start)).toBeUndefined();
  });

  it('bounces off walls', () => {
    const { start, run } = setup({ solid: wall(7), posts: [{ x: 95, y: 45 }] });
    const { state, types } = run(start, use, 2);
    expect(types).toEqual(['hook-shot', 'hook-bounced']);
    expect(state.player.x).toBe(45);
  });

  it('fetches small monsters and dazes them', () => {
    const { start, run } = setup({ monsters: [{ kind: 'slime', position: { x: 95, y: 45 } }] });
    const { state, types } = run(start, use, 0.7);
    expect(types).toContain('hook-caught');
    expect(state.monsters[0]?.x).toBeLessThan(65);
    expect(state.monsters[0]?.bound?.by).toBe('stun');
  });
});
