import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import type { MonsterKind, Place, ShieldKind } from './place';
import { createInitialState, step, type GameState, type PlayerCommand } from './simulation';

const idle = { moveX: 0, moveY: 0 };
const strike = { ...idle, use: 'weapon' } as const;
const STEP = 1 / 60;

/** The player stands at 100, 50 and looks down. */
function setup(monsters: Place['monsters'], shield?: ShieldKind, change: Partial<Place> = {}) {
  const config = createConfig({ field: createPlace({ monsters, ...change }) });
  const initial = createInitialState(config);
  const gear = { ...initial.gear, owned: [...initial.gear.owned, ...(shield ? [shield] : [])], ...(shield && { shield }) };
  const run = (state: GameState, command: PlayerCommand, seconds: number) => {
    let current = state;
    const events: string[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      const result = step(current, i === 0 ? command : idle, config, STEP);
      current = result.state;
      events.push(...result.events.map(({ type }) => type));
    }
    return { state: current, events };
  };
  return { start: { ...initial, gear }, run };
}

const at = (kind: MonsterKind, x: number, y: number) => ({ kind, position: { x, y } });

describe('Shield', () => {
  it('holds off a touch from the front and pushes the monster back unharmed', () => {
    const { start, run } = setup([at('stoneling', 100, 57)], 'wood');
    const { state, events } = run(start, idle, 0.2);
    expect(events).toEqual(['shield-blocked']);
    expect(state.player.health).toBe(start.player.health);
    expect(state.monsters[0]?.health).toBe(start.monsters[0]?.health);
    expect(state.monsters[0]?.y).toBeGreaterThan(57);
  });

  it('does not help from behind', () => {
    const { start, run } = setup([at('slime', 100, 43)], 'metal');
    expect(run(start, idle, 0.1).events).toContain('player-hurt');
  });

  it('does not help while striking', () => {
    const { start, run } = setup([at('stoneling', 100, 57)], 'metal');
    const { state } = run({ ...start, player: { ...start.player, action: { tool: 'bow', remaining: 1 } } }, idle, 0.05);
    expect(state.player.health).toBeLessThan(start.player.health);
  });

  it('leaves the monster open to a strike', () => {
    const { start, run } = setup([at('slime', 100, 57)], 'wood');
    const blocked = run(start, idle, 0.05);
    expect(run(blocked.state, strike, 0.1).events).toContain('monster-defeated');
  });

  it('burns when it is made of wood and touches fire, but still holds that hit off', () => {
    const { start, run } = setup([at('ember', 100, 57)], 'wood');
    const { state, events } = run(start, idle, 0.05);
    expect(events).toEqual(['shield-blocked', 'shield-burned']);
    expect(state.player.health).toBe(start.player.health);
    expect(state.gear.shield).toBeUndefined();
    expect(state.gear.owned).not.toContain('wood');
  });

  it('does not burn when it is made of metal', () => {
    const { start, run } = setup([at('ember', 100, 57)], 'metal');
    const { state, events } = run(start, idle, 0.05);
    expect(events).toEqual(['shield-blocked']);
    expect(state.gear.shield).toBe('metal');
  });
});

describe('Shots', () => {
  it('are thrown after winding up and hurt whoever has no shield', () => {
    const { start, run } = setup([at('ember', 100, 90)]);
    const { state, events } = run(start, idle, 1.6);
    expect(events.slice(0, 3)).toEqual(['monster-alerted', 'shot-thrown', 'player-hurt']);
    expect(state.shots).toEqual([]);
    expect(state.player.health).toBe(start.player.health - 1);
  });

  it('are held off by the shield', () => {
    const { start, run } = setup([at('ember', 100, 90)], 'metal');
    const { state, events } = run(start, idle, 1.6);
    expect(events).toContain('shield-blocked');
    expect(state.player.health).toBe(start.player.health);
  });

  it('come back from the mirror and hit whoever threw them', () => {
    const { start, run } = setup([at('ember', 100, 90)], 'mirror');
    const { state, events } = run(start, idle, 2.2);
    expect(events).toContain('shot-returned');
    expect(events.some((type) => type === 'monster-hit' || type === 'monster-defeated')).toBe(true);
    expect(state.player.health).toBe(start.player.health);
  });

  it('come again and again until the witch falls, who never leaves her place', () => {
    const { start, run } = setup([at('witch', 100, 80)], 'mirror');
    const { state, events } = run({ ...start, player: { ...start.player, facing: 'down' } }, idle, 15);
    expect(events.filter((type) => type === 'shot-thrown').length).toBeGreaterThan(1);
    expect(events).toContain('monster-defeated');
    const before = run(start, idle, 3).state.monsters[0];
    expect(before && [before.x, before.y]).toEqual([100, 80]);
    expect(state.monsters).toEqual([]);
  });

  it('fly past whoever steps aside and end at last', () => {
    const { start, run } = setup([at('ember', 40, 50)]);
    const thrown = run(start, idle, 1.2);
    expect(thrown.state.shots).toHaveLength(1);
    const aside = { ...thrown.state, player: { ...thrown.state.player, y: 90 } };
    const { state, events } = run(aside, idle, 0.95);
    expect(events).toContain('shot-stopped');
    expect(events).not.toContain('player-hurt');
    expect(state.shots).toEqual([]);
  });
});

describe('Wooden shields', () => {
  const defeat = (kinds: readonly MonsterKind[], shield?: ShieldKind, due?: number) => {
    const { start, run } = setup(kinds.map((kind) => at(kind, 100, 70)), shield);
    const weak = { ...start, monsters: start.monsters.map((monster) => ({ ...monster, health: 1 })) };
    return { ...run({ ...weak, ...(due && { shieldDue: due }) }, strike, 0.1), run };
  };
  const shields = (state: GameState) => state.loot.filter(({ kind }) => kind === 'shield').length;

  it('come from the third monster at the latest', () => {
    expect(shields(defeat(['slime', 'slime']).state)).toBe(0);
    expect(shields(defeat(['slime', 'slime', 'slime']).state)).toBe(1);
  });

  it('come only once, even if several monsters fall together', () => {
    expect(shields(defeat(['slime', 'slime', 'slime', 'slime']).state)).toBe(1);
  });

  it('do not come from burning monsters or for whoever has a shield', () => {
    expect(shields(defeat(['ember'], undefined, 1).state)).toBe(0);
    expect(shields(defeat(['slime'], 'metal', 1).state)).toBe(0);
  });

  it('stay on the ground and are worn once picked up', () => {
    const { state, run } = defeat(['slime'], undefined, 1);
    const later = run(state, idle, 20).state;
    expect(shields(later)).toBe(1);
    const { state: next, events } = run({ ...later, player: { ...later.player, y: 70 } }, idle, 0.05);
    expect(events).toEqual(['gear-found']);
    expect(next.gear.shield).toBe('wood');
    expect(shields(next)).toBe(0);
  });

  it('come back from the second monster after one has burned', () => {
    const { start, run } = setup([at('ember', 100, 57)], 'wood');
    expect(run(start, idle, 0.05).state.shieldDue).toBe(2);
  });
});
