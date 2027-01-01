import { describe, expect, it } from 'vitest';
import { createConfig, createPlace, EMPTY_GRID } from './fixtures';
import { createInitialState, step } from './simulation';
import type { GameEvent, GameState, PlayerCommand } from './state';

const STEP = 1 / 60;
const STANDING: PlayerCommand = { moveX: 0, moveY: 0 };
const field = createPlace({ hens: [{ x: 100, y: 65 }, { x: 30, y: 30 }] });
const config = createConfig({ field, house: createPlace() });

function run(state: GameState, seconds: number, command: PlayerCommand = STANDING): { state: GameState; events: GameEvent[] } {
  const events: GameEvent[] = [];
  let next = state;
  for (let i = 0; i < seconds / STEP; i++) {
    const result = step(next, command, config, STEP);
    next = result.state;
    events.push(...result.events);
  }
  return { state: next, events };
}

/** The hen right in front of the player gets the sword. */
function strike(state: GameState): { state: GameState; events: GameEvent[] } {
  const hens = state.hens.map((hen, index) =>
    index === 0 ? { ...hen, x: state.player.x, y: state.player.y + 15, mood: 'rest' as const, remaining: 5 } : hen,
  );
  const first = step({ ...state, hens }, { ...STANDING, use: 'weapon' }, config, STEP);
  const rest = run(first.state, 0.4);
  return { state: rest.state, events: [...first.events, ...rest.events] };
}
const count = (events: readonly GameEvent[], type: GameEvent['type']): number => events.filter((event) => event.type === type).length;

describe('Hens', () => {
  it('stroll around and stay close to home', () => {
    let state = createInitialState(config);
    const visited = new Set<string>();
    for (let i = 0; i < 60; i++) {
      state = run(state, 1).state;
      const [, hen = { x: 0, y: 0 }] = state.hens;
      visited.add(`${hen.x.toFixed()},${hen.y.toFixed()}`);
      expect(Math.hypot(hen.x - 30, hen.y - 30)).toBeLessThan(2 * config.hens.radius);
    }
    expect(visited.size).toBeGreaterThan(5);
  });

  it('do not walk through walls', () => {
    const solid = EMPTY_GRID.map((line, row) => line.map((_, column) => row === 2 || row === 4 || column === 2 || column === 4));
    const pen = createConfig({ field: createPlace({ solid, hens: [{ x: 35, y: 35 }] }) });
    let state = createInitialState(pen);
    for (let i = 0; i < 1800; i++) state = step(state, STANDING, pen, STEP).state;
    const [hen = { x: 0, y: 0 }] = state.hens;
    expect([Math.floor(hen.x / 10), Math.floor(hen.y / 10)]).toEqual([3, 3]);
  });

  it('flutter away from a weapon, one hit per swing and without any harm', () => {
    const { state, events } = strike(createInitialState(config));
    expect(count(events, 'hen-teased')).toBe(1);
    expect(state.teased).toBe(1);
    expect(state.hens).toHaveLength(2);
    expect(state.hens[0]?.y).toBeGreaterThan(70);
    expect(state.flock).toBeUndefined();
  });

  it('call the flock when teased too often, which pushes but costs no hearts', () => {
    let state = createInitialState(config);
    const events: GameEvent[] = [];
    for (let i = 0; i < config.hens.patience; i++) {
      const result = strike(state);
      state = result.state;
      events.push(...result.events);
    }
    expect(count(events, 'flock-called')).toBe(1);
    const storm = run(state, 5);
    expect(count([...events, ...storm.events], 'hen-bumped')).toBeGreaterThan(0);
    expect(storm.state.player.health).toBe(state.player.maxHealth);
    expect(storm.state.flock).toBeUndefined();
    expect(storm.state.teased).toBe(0);
  });

  it('forget everything behind a door', () => {
    const door = { trigger: { x: 90, y: 20, width: 20, height: 10 }, direction: 'up', target: { place: 'house', position: { x: 50, y: 50 }, facing: 'up' } } as const;
    const yard = createConfig({ field: createPlace({ ...field, doors: [door] }), house: createPlace() }, { x: 100, y: 25 });
    const angry = { ...createInitialState(yard), teased: 2, flock: { remaining: 2, next: 0, rest: 0, birds: [] } };
    const { state } = step(angry, { moveX: 0, moveY: -1 }, yard, STEP);
    expect(state).toMatchObject({ place: 'house', teased: 0, flock: undefined, hens: [] });
  });
});
