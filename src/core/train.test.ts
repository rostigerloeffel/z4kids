import { describe, expect, it } from 'vitest';
import { wound } from './bosses';
import { createConfig, createPlace } from './fixtures';
import { createInitialState, step, type GameState, type PlayerCommand, type SimulationConfig } from './simulation';
import type { BossPhase, MonsterState, MonsterTraits } from './state';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };
const TUNNELS = [{ x: -60, y: -20 }, { x: 0, y: -40 }, { x: 60, y: -20 }];
const TRAIN: BossPhase = { train: { cartsAhead: 1, cartsBehind: 1, gap: 20, tunnels: TUNNELS, awaySeconds: 1 }, chaseSpeed: 90, opensBy: 'bomb', openSeconds: 2, rounds: 3 };
const HUNGRY: BossPhase = { eatsBombs: true, chaseSpeed: 60, opensBy: 'bomb', openSeconds: 2 };
const TRAITS: MonsterTraits = {
  size: 12, health: 6, speed: 0, chaseSpeed: 0, sight: 300,
  restSeconds: 0.5, windupSeconds: 0.5, walkSeconds: 3, movement: 'any', sleeps: false, phases: [TRAIN, HUNGRY],
};

/** Three tunnels above a lane, and the player out of the way. */
function setup() {
  const field = createPlace({ monsters: [{ kind: 'engine', position: { x: 100, y: 80 }, deed: 'engine' }] });
  const base = createConfig({ field });
  const config: SimulationConfig = { ...base, combat: { ...base.combat, monsters: { ...base.combat.monsters, engine: TRAITS } } };
  const initial = createInitialState(config);
  const start: GameState = { ...initial, player: { ...initial.player, x: 30, y: 130 } };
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
  return { start, run, config };
}

const bossOf = (state: GameState): MonsterState => {
  const [boss] = state.monsters;
  if (!boss) throw new Error('The boss is gone.');
  return boss;
};
const change = (state: GameState, changes: Partial<MonsterState>): GameState => ({ ...state, monsters: [{ ...bossOf(state), ...changes }] });
const hungry = (state: GameState, changes: Partial<MonsterState>): GameState => change(state, { phase: 1, health: 3, ...changes });

const isRiding = (state: GameState): boolean => bossOf(state).ride !== undefined;
const distance = (a: { x: number; y: number }, b: { x: number; y: number }): number => Math.hypot(a.x - b.x, a.y - b.y);
/** From the left tunnel to the right one, with the boss on the lane. */
const onLane = (state: GameState, changes: Partial<MonsterState> = {}): GameState =>
  change(state, { mood: 'walk', chasing: true, ride: { from: 0, to: 2, at: 190 }, ...changes });

describe('Train', () => {
  it('comes out of one tunnel, leaves through another one and stays away for a while', () => {
    const { start, run } = setup();
    const { states, events } = run(start, 30);
    const rides = states.flatMap((state) => bossOf(state).ride ?? []);
    expect(rides.every(({ from, to }) => from !== to)).toBe(true);
    expect(new Set(rides.map(({ from }) => from)).size).toBe(3);
    expect(states.filter((state) => !isRiding(state)).length * STEP).toBeGreaterThan(3);
    expect(events.filter((type) => type === 'monster-alerted').length).toBeGreaterThan(3);
  });

  it('warns at the tunnel before anything leaves it', () => {
    const { start, run } = setup();
    const { states } = run(start, 30);
    const waiting = states.filter((state) => bossOf(state).mood === 'windup');
    expect(waiting.length).toBeGreaterThan(0);
    for (const state of waiting) {
      const { home, ride, carts = [] } = bossOf(state);
      const exit = home.y + (TUNNELS[ride?.from ?? 0]?.y ?? 0);
      expect(Math.max(bossOf(state).y, ...carts.map(({ y }) => y))).toBeLessThan(exit);
    }
  });

  it('keeps its carts together, in curves too', () => {
    const { start, run } = setup();
    for (const state of run(start, 12).states.filter(isRiding)) {
      const boss = bossOf(state);
      for (const cart of boss.carts ?? []) {
        expect(distance(boss, cart)).toBeLessThan(20.01);
        expect(distance(boss, cart)).toBeGreaterThan(13);
      }
    }
  });

  it('sets off a bomb on the rails right below the boss, which is helpless then', () => {
    const { start, run } = setup();
    const { state, events } = run({ ...onLane(start), bomb: { x: 130, y: 82, remaining: 0.1 } }, 1);
    expect(events).toContain('boss-opened');
    expect(bossOf(state).mood).toBe('open');
    expect(Math.abs(bossOf(state).x - 130)).toBeLessThan(15);
  });

  it('does not care about a bomb beside the rails', () => {
    const { start, run } = setup();
    const { events } = run({ ...onLane(start), bomb: { x: 100, y: 120, remaining: 0.1 } }, 0.5);
    expect(events).toContain('bomb-burst');
    expect(events).not.toContain('boss-opened');
  });

  it('whistles when it wakes up, and drives on', () => {
    const { start, run } = setup();
    const lying = onLane(start, { mood: 'open', remaining: 0.5 });
    expect(bossOf(run(lying, 0.7).state).mood).toBe('windup');
    const { state } = run(lying, 1.6);
    expect(bossOf(state)).toMatchObject({ mood: 'walk', ride: { from: 0, to: 2 } });
  });

  it('wakes up after a round and drives on, and no second bomb stops it on the same ride', () => {
    const { start, run, config } = setup();
    const woken = wound(bossOf(onLane(start, { mood: 'open', remaining: 2 })), 5, config);
    expect(woken).toMatchObject({ health: 5, remaining: 0, ride: { isWary: true } });
    const { events } = run({ ...start, monsters: [woken], bomb: { x: 130, y: 82, remaining: 0.9 } }, 2);
    expect(events).toContain('bomb-burst');
    expect(events).not.toContain('boss-opened');
  });

  it('falls out of its cart at half of its health', () => {
    const { start, config } = setup();
    const hurt = wound(bossOf(onLane(start, { mood: 'open', health: 4 })), 2, config);
    expect(hurt).toMatchObject({ health: 3, phase: 1, ride: undefined, carts: undefined });
  });

  it('burns whoever stands on the rails, but not while it stands still or is away', () => {
    const { start, run } = setup();
    const on = (state: GameState) => {
      const driven = run(state, STEP).state;
      const [cart = { x: 0, y: 0 }] = bossOf(driven).carts ?? [];
      return run({ ...driven, player: { ...driven.player, x: cart.x, y: cart.y } }, STEP).events;
    };
    expect(on(onLane(start))).toContain('player-hurt');
    const halted = { ...onLane(start, { mood: 'open', remaining: 9 }) };
    expect(on(halted)).not.toContain('player-hurt');
    const away = change(start, { ride: undefined, mood: 'rest', remaining: 9 });
    expect(run({ ...away, player: { ...away.player, x: 100, y: 80 } }, 0.5).events).not.toContain('player-hurt');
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
