import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import { createInitialState, step, type GameState, type PlayerCommand, type SimulationConfig } from './simulation';
import type { BossPhase, MonsterState, MonsterTraits } from './state';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };
const TRAIN: BossPhase = { movement: 'train', train: { carts: 3, gap: 15 }, chaseSpeed: 60, opensBy: 'bomb' };
const HUNGRY: BossPhase = { eatsBombs: true, chaseSpeed: 60, opensBy: 'bomb', openSeconds: 2 };
const TRAITS: MonsterTraits = {
  size: 12, health: 6, speed: 0, chaseSpeed: 0, sight: 300,
  restSeconds: 0.5, windupSeconds: 0.5, walkSeconds: 3, movement: 'any', sleeps: false, phases: [TRAIN, HUNGRY],
};

/** The boss looks down, its carts stand above it. The player is out of the way. */
function setup() {
  const field = createPlace({ monsters: [{ kind: 'engine', position: { x: 100, y: 80 }, deed: 'engine' }] });
  const base = createConfig({ field });
  const config: SimulationConfig = { ...base, combat: { ...base.combat, monsters: { ...base.combat.monsters, engine: TRAITS } } };
  const initial = createInitialState(config);
  const start: GameState = { ...initial, player: { ...initial.player, x: 30, y: 100 } };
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
  return { start, run };
}

const bossOf = (state: GameState): MonsterState => {
  const [boss] = state.monsters;
  if (!boss) throw new Error('The boss is gone.');
  return boss;
};
const change = (state: GameState, changes: Partial<MonsterState>): GameState => ({ ...state, monsters: [{ ...bossOf(state), ...changes }] });
const hungry = (state: GameState, changes: Partial<MonsterState>): GameState => change(state, { phase: 1, health: 3, carts: [], ...changes });

describe('Train', () => {
  it('follows the engine cart by cart and never gets longer', () => {
    const { start, run } = setup();
    const { states } = run({ ...start, player: { ...start.player, invulnerable: 99 } }, 6);
    for (const state of states) {
      const boss = bossOf(state);
      [boss, ...(boss.carts ?? [])].reduce((front, cart) => {
        expect(Math.hypot(front.x - cart.x, front.y - cart.y)).toBeLessThan(15.01);
        return cart;
      });
    }
    expect(bossOf(states.at(-1) ?? start).carts?.[2]).not.toEqual(bossOf(start).carts?.[2]);
  });

  it('turns in front of a wall instead of stopping', () => {
    const { start, run } = setup();
    const driving = change(start, { mood: 'walk', chasing: true, remaining: 9, heading: { x: 0, y: 1 } });
    const { states } = run({ ...driving, player: { ...driving.player, invulnerable: 99 } }, 4);
    const ways = new Set(states.map((state) => `${String(bossOf(state).heading.x)} ${String(bossOf(state).heading.y)}`));
    expect(ways.size).toBeGreaterThan(1);
    expect(states.every((state) => bossOf(state).mood === 'walk')).toBe(true);
  });

  it('takes a bomb along in the last cart and loses it', () => {
    const { start, run } = setup();
    const last = bossOf(start).carts?.at(-1) ?? { x: 0, y: 0 };
    const { state, events } = run({ ...start, bomb: { x: last.x + 10, y: last.y, remaining: 0.3 } }, 0.4);
    expect(events).toContain('cart-lost');
    expect(bossOf(state)).toMatchObject({ health: 5 });
    expect(bossOf(state).carts).toHaveLength(2);
  });

  it('does not care about a bomb at the engine or a full cart', () => {
    const { start, run } = setup();
    const { state, events } = run({ ...start, bomb: { x: 100, y: 84, remaining: 0.1 } }, 0.2);
    expect(events).toContain('blow-blocked');
    expect(events).not.toContain('boss-opened');
    expect(bossOf(state).carts).toHaveLength(3);
  });

  it('changes with the last cart', () => {
    const { start, run } = setup();
    const short = change(start, { health: 4, carts: [{ x: 100, y: 65 }] });
    const { state, events } = run({ ...short, bomb: { x: 100, y: 60, remaining: 0.1 } }, 0.2);
    expect(events).toContain('boss-changed');
    expect(bossOf(state)).toMatchObject({ health: 3, phase: 1, carts: [] });
  });

  it('only burns while it moves, and never at the empty cart', () => {
    const { start, run } = setup();
    const [full, , empty] = bossOf(start).carts ?? [];
    const walking = change(start, { mood: 'walk', remaining: 9 });
    const at = (state: GameState, spot = { x: 0, y: 0 }) => run({ ...state, player: { ...state.player, x: spot.x + 7, y: spot.y } }, STEP).events;
    expect(at(walking, full)).toContain('player-hurt');
    expect(at(change(start, { mood: 'rest', remaining: 9 }), full && { x: full.x + 3, y: full.y - 2 })).not.toContain('player-hurt');
    expect(at(walking, empty && { x: empty.x, y: empty.y - 6 })).not.toContain('player-hurt');
  });
});

describe('Hungry engine', () => {
  it('swallows a bomb in front of its mouth and is helpless afterwards', () => {
    const { start, run } = setup();
    const running = hungry(start, { mood: 'walk', chasing: true, remaining: 9, heading: { x: -1, y: 0 } });
    const { state, events } = run({ ...running, bomb: { x: 70, y: 80, remaining: 1 } }, 1.3);
    expect(events.filter((type) => ['bomb-eaten', 'bomb-burst', 'boss-opened'].includes(type))).toEqual(['bomb-eaten', 'bomb-burst', 'boss-opened']);
    expect(bossOf(state).mood).toBe('open');
  });

  it('feels nothing of a bomb while its mouth is shut', () => {
    const { start, run } = setup();
    const resting = hungry(start, { mood: 'rest', remaining: 9 });
    const { events } = run({ ...resting, bomb: { x: 100, y: 84, remaining: 0.1 } }, 0.2);
    expect(events).toContain('blow-blocked');
    expect(events).not.toContain('boss-opened');
  });
});
