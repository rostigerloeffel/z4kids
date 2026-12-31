import { describe, expect, it } from 'vitest';
import { isInCombat } from './combat';
import { createConfig, createPlace, WITH_BOW } from './fixtures';
import type { Place } from './place';
import { createInitialState, step, type GameState, type PlayerCommand, type SimulationConfig } from './simulation';

const idle = { moveX: 0, moveY: 0 };
const STEP = 1 / 60;

function setup(place: Partial<Place>, change: Partial<SimulationConfig['combat']> = {}) {
  const base = createConfig({ field: createPlace(place) });
  const config = { ...base, combat: { ...base.combat, ...change } };
  const run = (state: GameState, command: PlayerCommand, seconds: number) => {
    let current = state;
    const events: string[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      // A key press only counts for the first step.
      const input = i === 0 ? command : { moveX: command.moveX, moveY: command.moveY };
      const result = step(current, input, config, STEP);
      current = result.state;
      events.push(...result.events.map(({ type }) => type));
    }
    return { state: current, events };
  };
  return { start: createInitialState(config), run };
}

const slime = (x: number, y: number) => ({ kind: 'slime', position: { x, y } }) as const;

describe('Combat', () => {
  it('defeats with the sword what stands in front of the player, but nothing behind', () => {
    const { start, run } = setup({ monsters: [slime(100, 66), slime(100, 30)] });
    const { state, events } = run(start, { ...idle, use: 'weapon' }, 0.2);
    expect(events).toEqual(['weapon-swung', 'monster-defeated']);
    expect(state.monsters.map(({ id }) => id)).toEqual([1]);
  });

  it('counts a swing only once', () => {
    const { start, run } = setup({ monsters: [{ kind: 'stoneling', position: { x: 100, y: 66 } }] });
    const { state, events } = run(start, { ...idle, use: 'weapon' }, 0.19);
    expect(events).toEqual(['weapon-swung', 'monster-hit']);
    expect(state.monsters[0]?.health).toBe(2);
  });

  it('hits with the arrow from a distance', () => {
    const { start, run } = setup({ monsters: [{ kind: 'log', position: { x: 100, y: 95 } }] });
    const { events } = run({ ...start, gear: WITH_BOW }, { ...idle, use: 'item' }, 0.3);
    expect(events).toEqual(['arrow-shot', 'monster-alerted', 'monster-hit']);
  });

  it('leaves the item key without effect until something is found', () => {
    const { start, run } = setup({});
    expect(run(start, { ...idle, use: 'item' }, 0.3).events).toEqual([]);
  });

  it('costs half a heart on contact and protects for a moment afterwards', () => {
    const { start, run } = setup({ monsters: [slime(100, 56)] });
    const { state, events } = run(start, idle, 0.5);
    expect(events).toEqual(['player-hurt']);
    expect(state.player.health).toBe(5);
  });

  it('wakes sleeping monsters only within sight', () => {
    const { start, run } = setup({ monsters: [{ kind: 'log', position: { x: 20, y: 50 } }] });
    expect(run(start, idle, 3).state.monsters[0]).toMatchObject({ mood: 'sleep', x: 20 });
    expect(run(start, { moveX: -1, moveY: 0 }, 0.5).state.monsters[0]?.mood).toBe('windup');
  });

  it('announces every attack with a pause', () => {
    const { start, run } = setup({ monsters: [slime(100, 90)] });
    const { state, events } = run(start, idle, 0.6);
    expect(state.monsters[0]).toMatchObject({ mood: 'windup', chasing: true, y: 90 });
    expect(events).toEqual(['monster-alerted']);
  });

  it('counts as combat while a monster of the scene watches the player', () => {
    const { start, run } = setup({ monsters: [slime(100, 90)] });
    const { state } = run(start, idle, 0.6);
    expect(isInCombat(start)).toBe(false);
    expect(isInCombat(state)).toBe(true);
    expect(isInCombat({ ...state, scene: 1 })).toBe(false);
  });

  it('restarts at the entrance with full health when out of hearts and keeps coins', () => {
    const { start, run } = setup({ monsters: [slime(100, 56)] });
    const weak = { ...start, score: 7, player: { ...start.player, health: 1 } };
    const { state, events } = run(weak, idle, 0.05);
    expect(events).toContain('player-fainted');
    expect(state).toMatchObject({ score: 7, player: { x: 100, y: 50, health: 6 } });
  });

  it('drops hearts that heal when picked up', () => {
    const { start, run } = setup({ monsters: [slime(100, 60)] }, { heartChance: 1 });
    const hurt = { ...start, player: { ...start.player, health: 2 } };
    const { state, events } = run(hurt, { ...idle, use: 'weapon' }, 0.1);
    expect(events).toEqual(['weapon-swung', 'monster-defeated', 'heart-collected']);
    expect(state.player.health).toBe(4);
  });

  it('drops coins that count when picked up', () => {
    const { start, run } = setup({ monsters: [slime(100, 60)] }, { coinChance: 1 });
    const { state, events } = run(start, { ...idle, use: 'weapon' }, 0.1);
    expect(events).toEqual(['weapon-swung', 'monster-defeated', 'coin-collected']);
    expect(state.score).toBe(start.score + 1);
  });

  it('keeps monsters in their scene', () => {
    const { start, run } = setup({
      scenes: [
        { x: 0, y: 0, width: 200, height: 70 },
        { x: 0, y: 70, width: 200, height: 30 },
      ],
      monsters: [slime(20, 60)],
    });
    const { state } = run(start, idle, 20);
    expect(state.monsters[0]?.y).toBeLessThanOrEqual(65);
  });
});
