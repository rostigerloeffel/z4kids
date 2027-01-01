import { describe, expect, it } from 'vitest';
import { createConfig, createPlace, EMPTY_GRID } from './fixtures';
import type { Place } from './place';
import { createInitialState, step, type GameEvent, type GameState, type PlayerCommand } from './simulation';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };
const right = { moveX: 1, moveY: 0 };
const HOLE = { x: 125, y: 55 };

const chasm = EMPTY_GRID.map((line, row) => line.map((_, column) => column === 12 && row === 5));

function setup(place: Partial<Place>) {
  const field = createPlace(place);
  const config = createConfig({ field }, { x: 105, y: 55 });
  const run = (state: GameState, command: PlayerCommand, seconds: number) => {
    let current = state;
    const events: GameEvent[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      const result = step(current, command, config, STEP);
      current = result.state;
      events.push(...result.events);
    }
    return { state: current, events };
  };
  const start = createInitialState(config);
  const withHealth = (health: number): GameState => ({ ...start, player: { ...start.player, health } });
  return { start, run, withHealth };
}

describe('Falling', () => {
  it('leads from a chasm back to the entrance and costs half a heart', () => {
    const { start, run } = setup({ solid: chasm, pits: [HOLE] });
    const { state, events } = run(start, right, 0.85);
    expect(events).toEqual([{ type: 'player-fell' }, { type: 'player-landed', from: 'hole' }]);
    expect(state.player).toMatchObject({ x: 105, y: 55, health: 5 });
  });

  it('starts only when the middle of the player is over the edge', () => {
    const { start, run } = setup({ solid: chasm, pits: [HOLE] });
    const { state, events } = run(start, right, 0.2);
    expect(state.player.x).toBeGreaterThan(115);
    expect(events).toEqual([]);
  });

  it('never takes the last half heart', () => {
    const { withHealth, run } = setup({ solid: chasm, pits: [HOLE] });
    expect(run(withHealth(1), right, 0.85).state.player.health).toBe(1);
  });

  it('leads to the room below without losing a heart', () => {
    const { start, run } = setup({ solid: chasm, pits: [HOLE], drops: [{ scene: 0, offset: { x: -90, y: 30 } }] });
    const { state, events } = run(start, right, 0.85);
    expect(events).toContainEqual({ type: 'player-landed', from: 'above' });
    expect(state.player).toMatchObject({ x: 35, y: 85, health: 6 });
  });

  it('ends right below the hole, so the side one jumps from matters', () => {
    const wide = EMPTY_GRID.map((line, row) => line.map((_, column) => column >= 8 && column <= 12 && row === 5));
    const pits = [8, 9, 10, 11, 12].map((column) => ({ x: column * 10 + 5, y: 55 }));
    const { start, run } = setup({ solid: wide, pits, drops: [{ scene: 0, offset: { x: 0, y: 30 } }] });
    const from = (x: number, moveX: number) => run(run({ ...start, player: { ...start.player, x } }, { moveX, moveY: 0 }, 0.2).state, idle, 0.8).state.player;
    expect(from(75, 1)).toMatchObject({ x: 85, y: 85 });
    expect(from(135, -1)).toMatchObject({ x: 125, y: 85 });
  });

  it('leads through a shaft to another place, but only once nothing stands on it', () => {
    const cave = { place: 'cave', position: { x: 35, y: 45 }, facing: 'down' } as const;
    const field = createPlace({ breakables: [{ kind: 'bush', position: HOLE }], shafts: [{ position: HOLE, target: cave }] });
    const config = createConfig({ field, cave: createPlace({}) }, { x: 105, y: 55 });
    const walk = (from: GameState): GameState => {
      let state = from;
      for (let i = 0; i < 51; i++) state = step(state, right, config, STEP).state;
      return state;
    };
    const start = createInitialState(config);
    expect(walk(start).place).toBe('field');
    const { place, player, broken } = walk({ ...start, broken: [0] });
    expect({ place, health: player.health, broken }).toEqual({ place: 'cave', health: 6, broken: [] });
  });

  it('does not begin during knockback', () => {
    const { start, run } = setup({ solid: chasm, pits: [HOLE] });
    const pushed: GameState = {
      ...start,
      player: { ...start.player, x: 125, knock: { direction: { x: 0, y: 0 }, remaining: 0.1 } },
    };
    expect(run(pushed, idle, STEP).events).toEqual([]);
  });
});

describe('Cracked floor', () => {
  it('holds whoever crosses it quickly', () => {
    const { start, run } = setup({ cracks: [HOLE] });
    const { events } = run(start, right, 0.8);
    expect(events).toEqual([{ type: 'floor-cracked', at: HOLE }]);
  });

  it('gives way below whoever stops', () => {
    const { start, run } = setup({ cracks: [HOLE] });
    const onCrack = run(start, right, 0.3).state;
    expect(run(onCrack, idle, 0.4).events).toContainEqual({ type: 'player-fell' });
  });

  it('stays a hole until the scene is entered again', () => {
    const { start, run } = setup({ cracks: [HOLE] });
    const beyond = run(start, right, 0.8).state;
    expect(run(beyond, { moveX: -1, moveY: 0 }, 0.5).events).toContainEqual({ type: 'player-fell' });
    const landed = run(run(beyond, { moveX: -1, moveY: 0 }, 0.5).state, idle, 1).state;
    expect(landed.breaking).toEqual([]);
  });
});
