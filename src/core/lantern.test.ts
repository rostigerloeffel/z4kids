import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import { isDark } from './lantern';
import type { Place } from './place';
import { createInitialState, step, type GameState, type PlayerCommand } from './simulation';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };
/** A tile to the right of the player. */
const HOLE = { x: 55, y: 45 };

function setup(place: Partial<Place>, item?: 'lantern') {
  const field = createPlace(place);
  const config = createConfig({ field }, { x: 45, y: 45 });
  const run = (from: GameState, command: PlayerCommand, seconds: number) => {
    let state = from;
    const types: string[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      const result = step(state, i === 0 ? command : { moveX: command.moveX, moveY: command.moveY }, config, STEP);
      state = result.state;
      types.push(...result.events.map(({ type }) => type));
    }
    return { state, types };
  };
  const initial = createInitialState(config);
  const start: GameState = { ...initial, gear: { owned: ['sword', 'lantern'], weapon: 'sword', item } };
  return { start, run, field };
}

describe('Lantern', () => {
  it('lights a dark scene as soon as it is chosen', () => {
    const { start, run, field } = setup({ dark: [0] }, 'lantern');
    expect(isDark(start, field)).toBe(true);
    const { state, types } = run(start, idle, 0.1);
    expect(types).toEqual(['scene-lit']);
    expect(isDark(state, field)).toBe(false);
  });

  it('leaves the scene bright when something else is chosen', () => {
    const { start, run, field } = setup({ dark: [0] }, 'lantern');
    const { state } = run(start, idle, 0.1);
    const later = run({ ...state, gear: { ...state.gear, item: undefined } }, idle, 0.1).state;
    expect(isDark(later, field)).toBe(false);
  });

  it('shows footbridges that carry only in the light', () => {
    const place = { dark: [0], pits: [HOLE], hidden: [HOLE] };
    const right = { moveX: 1, moveY: 0 };
    const dark = setup(place);
    expect(dark.run(dark.start, right, 0.5).types).toContain('player-fell');
    const lit = setup(place, 'lantern');
    const { state, types } = lit.run(lit.start, right, 0.5);
    expect(types).not.toContain('player-fell');
    expect(state.player.x).toBeGreaterThan(60);
  });

  it('scares off bats nearby but nobody else', () => {
    const at = { x: 65, y: 45 };
    const { start, run } = setup(
      { monsters: [{ kind: 'bat', position: at }, { kind: 'slime', position: { x: 25, y: 45 } }] },
      'lantern',
    );
    const { state, types } = run(start, { ...idle, use: 'item' }, 0.3);
    expect(types).toContain('lantern-flashed');
    expect(state.monsters[0]?.mood).toBe('flee');
    expect(state.monsters[0]?.x).toBeGreaterThan(at.x);
    expect(state.monsters[1]?.mood).not.toBe('flee');
  });
});
