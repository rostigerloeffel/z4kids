import { describe, expect, it } from 'vitest';
import { createConfig, createPlace, EMPTY_GRID } from './fixtures';
import { harmPlayer } from './combat';
import { equip } from './gear';
import type { Place, Species } from './place';
import { createInitialState, step, type GameState, type Gear, type PlayerCommand } from './simulation';

const STEP = 1 / 60;
const idle: PlayerCommand = { moveX: 0, moveY: 0 };
const cast: PlayerCommand = { ...idle, use: 'item' };
const towards: PlayerCommand = { moveX: 1, moveY: 0 };
const away: PlayerCommand = { moveX: -1, moveY: 0 };
const ROD: Gear = { owned: ['sword', 'bow', 'rod'], weapon: 'sword', item: 'rod', previousItem: 'bow' };
const carp: Species = { id: 'carp', rarity: 'common' };

/** Water from this column on. */
const lake = (from: number, to = 19): Place['water'] => EMPTY_GRID.map((row) => row.map((_, column) => column >= from && column <= to));

/** The player stands in column 10 and looks to the right. */
function setup(place: Partial<Place> = {}) {
  const water = place.water ?? lake(11);
  const field = createPlace({ water, low: water, solid: water, catches: [[carp]], ...place });
  const config = createConfig({ field }, { x: 105, y: 55 });
  const initial = createInitialState(config);
  const start: GameState = { ...initial, gear: ROD, player: { ...initial.player, facing: 'right' } };
  /** The key counts in the first step only. */
  const run = (state: GameState, command: PlayerCommand, seconds = STEP) => {
    let current = state;
    const events: string[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      const input = i === 0 ? command : { moveX: command.moveX, moveY: command.moveY };
      const result = step(current, input, config, STEP);
      current = result.state;
      events.push(...result.events.map(({ type }) => type));
    }
    return { state: current, events };
  };
  const until = (state: GameState, phase: NonNullable<GameState['fishing']>['phase']) => {
    let current = state;
    let seconds = 0;
    for (; current.fishing?.phase !== phase; seconds += STEP) {
      if (seconds > 10) throw new Error(`The phase "${phase}" never came.`);
      current = step(current, idle, config, STEP).state;
    }
    return { state: current, seconds };
  };
  return { config, start, run, until };
}

describe('Casting', () => {
  it('puts the float on the furthest water in reach', () => {
    const { start, run } = setup();
    const { state, events } = run(start, cast);
    expect(events).toEqual(['rod-cast']);
    expect(state.fishing).toMatchObject({ x: 135, y: 55, phase: 'cast' });
    expect(state.player.moving).toBe(false);
  });

  it('crosses the bank, but never leaves the first water', () => {
    const { start, run } = setup({ water: lake(12, 12) });
    expect(run(start, cast).state.fishing).toMatchObject({ x: 125 });
  });

  it.each<[string, Partial<Place>]>([
    ['without water', { water: EMPTY_GRID }],
    ['with water too far away', { water: lake(14) }],
    ['behind a wall', { water: lake(12), solid: lake(11) }],
    ['where nobody lives', { catches: [[]] }],
    ['beyond the edge of the scene', { scenes: [{ x: 0, y: 0, width: 110, height: 100 }, { x: 110, y: 0, width: 90, height: 100 }] }],
  ])('is only a gesture %s', (_, place) => {
    const { start, run } = setup(place);
    const { state, events } = run(start, cast);
    expect(events).toEqual(['rod-swung']);
    expect(state.fishing).toBeUndefined();
    expect(run(state, away, 0.5).state.player.x).toBeLessThan(start.player.x);
  });

  it('does not reach through the ice', () => {
    const { start, run } = setup();
    const frozen = [11, 12, 13].map((column) => ({ x: column * 10 + 5, y: 55, remaining: 5 }));
    expect(run({ ...start, frozen }, cast).events).toEqual(['rod-swung']);
  });

  it('never puts the float on a felled tree', () => {
    const tiles = [11, 12, 13].map((column) => ({ x: column * 10 + 5, y: 55 }));
    const { start, run } = setup({ obstacles: [{ kind: 'notched-tree', tiles: [], opens: tiles, trunk: tiles }] });
    expect(run(start, cast).events).toEqual(['rod-cast']);
    expect(run({ ...start, cleared: { field: [0] } }, cast).events).toEqual(['rod-swung']);
  });

  it.each<[string, Partial<Place>]>([
    ['post', { posts: [{ x: 135, y: 55 }] }],
    ['switch', { switches: [{ kind: 'crystal', position: { x: 135, y: 55 } }] }],
  ])('puts the float in front of a %s in the water', (_, place) => {
    const { start, run } = setup(place);
    expect(run(start, cast).state.fishing).toMatchObject({ x: 125, y: 55 });
  });

  it('asks the inhabitants of the pond', () => {
    const area = { x: 110, y: 0, width: 90, height: 100 };
    const pike: Species = { id: 'pike', rarity: 'rare' };
    const { start, run, until } = setup({ ponds: [{ area, species: [pike] }] });
    expect(until(run(start, cast).state, 'wait').state.fishing).toMatchObject({ species: pike });
  });
});

describe('Fishing', () => {
  it('announces the bite and takes as long as configured', () => {
    const { config, start, run, until } = setup();
    const [shortest, longest] = config.fishing.waitSeconds;
    const waits = Array.from({ length: 30 }, (_, seed) => until(until(run({ ...start, seed }, cast).state, 'wait').state, 'bite').seconds);
    expect(Math.min(...waits)).toBeGreaterThanOrEqual(shortest - 0.05);
    expect(Math.max(...waits)).toBeLessThanOrEqual(longest + 0.05);
    expect(Math.max(...waits) - Math.min(...waits)).toBeGreaterThan(0.3);
    expect(run(run(start, cast).state, idle, 2.3).events.slice(0, 3)).toEqual(['float-landed', 'float-nudged', 'fish-bit']);
  });

  it('catches with either key during the bite', () => {
    const { start, run, until } = setup();
    const bite = until(run(start, cast).state, 'bite').state;
    for (const use of ['item', 'weapon'] as const) {
      const { state, events } = run(bite, { ...idle, use });
      expect(events).toEqual(['species-caught']);
      expect(state).toMatchObject({ fishing: undefined, catches: ['carp'], basket: { carp: 1 }, score: 3 });
      expect(state.talk).toMatchObject({ part: 'catch', species: 'carp' });
    }
  });

  it('shows a new species until the player continues', () => {
    const { start, run, until } = setup();
    const { state: caught } = run(until(run(start, cast).state, 'bite').state, cast);
    expect(run(caught, cast).state.talk).toBeDefined();
    const waited = run(caught, away, 5).state;
    expect(waited.player).toEqual(caught.player);
    const { state, events } = run(waited, cast);
    expect(state.talk).toBeUndefined();
    expect(events).toEqual([]);
  });

  it('only holds up a known species for a moment and pays nothing for it', () => {
    const { start, run, until } = setup();
    const known = { ...start, catches: ['carp'], basket: { carp: 1 } };
    const { state } = run(until(run(known, cast).state, 'bite').state, cast);
    expect(state).toMatchObject({ catches: ['carp'], basket: { carp: 2 }, score: 0, player: { action: { tool: 'rod', species: 'carp' } } });
    expect(state.talk).toBeUndefined();
    expect(run(state, idle, 0.6).state.player.action).toBeUndefined();
  });

  it('pulls the line in when the key comes too early', () => {
    const { start, run, until } = setup();
    for (const phase of ['wait', 'nibble'] as const) {
      const { state, events } = run(until(run(start, cast).state, phase).state, cast);
      expect(events).toEqual(['line-pulled-in']);
      expect(state).toMatchObject({ fishing: undefined, catches: [], basket: {}, score: 0 });
    }
  });

  it('sends the next one after a miss, the line stays in the water', () => {
    const { start, run, until } = setup();
    const bite = until(run(start, cast).state, 'bite').state;
    const missed = run(bite, idle, 1.1);
    expect(missed.events).toEqual(['fish-escaped']);
    expect(missed.state.fishing).toMatchObject({ phase: 'escape', x: bite.fishing?.x });
    const late = run(missed.state, cast).state;
    expect(late.fishing?.phase).toBe('escape');
    expect(run(until(late, 'bite').state, cast).state.catches).toEqual(['carp']);
  });

  it('ends as soon as the player walks off', () => {
    const { start, run, until } = setup();
    for (const phase of ['cast', 'wait', 'nibble', 'bite', 'escape'] as const) {
      const { state, events } = run(until(run(start, cast).state, phase).state, away);
      expect(events).toEqual(['line-pulled-in']);
      expect(state.fishing).toBeUndefined();
      expect(state.player.x).toBeLessThan(start.player.x);
    }
  });

  it('goes on while the player still presses towards the water, until they press again', () => {
    const { start, run } = setup();
    const held = run(run(start, { ...towards, use: 'item' }).state, towards, 0.6).state;
    expect(held.fishing).toBeDefined();
    const released = run(held, idle).state;
    expect(run(released, towards).state.fishing).toBeUndefined();
  });

  it('ends with a hit', () => {
    const { config, start, run, until } = setup();
    const waiting = until(run(start, cast).state, 'wait').state;
    const hurt = harmPlayer(waiting, { x: 0, y: 1 }, config).state;
    const { state, events } = run(hurt, idle);
    expect(events).toEqual(['line-pulled-in']);
    expect(state.fishing).toBeUndefined();
  });

  it('ends when the ice melts under the player', () => {
    const { start, run } = setup({ water: lake(10) });
    const floating: GameState = { ...start, shore: { x: 95, y: 55 }, frozen: [{ x: 105, y: 55, remaining: 0.4 }] };
    const fishing = run(floating, cast, 0.3).state;
    expect(fishing.fishing).toBeDefined();
    const { state } = run(fishing, idle, 0.2);
    expect(state.transition).toMatchObject({ kind: 'fall', into: 'water' });
    expect(state.fishing).toBeUndefined();
  });

  it('holds the player in place, also when pressing along the shore', () => {
    const { start, run } = setup();
    const { state } = run(start, { ...cast, moveX: 1, moveY: 1 }, 0.5);
    expect(state.fishing).toBeDefined();
    expect(state.player).toMatchObject({ x: start.player.x, y: start.player.y });
  });

  it('ends when something else is taken into the hand', () => {
    const { start, run, until } = setup();
    const waiting = until(run(start, cast).state, 'wait').state;
    expect(run(equip(waiting, 'bow').state, idle).state.fishing).toBeUndefined();
    expect(run(waiting, { ...idle, swap: true }).state).toMatchObject({ fishing: undefined, gear: { item: 'bow' } });
  });

  it('is the same with the same seed', () => {
    const { start, run } = setup();
    const play = () => run({ ...start, seed: 7 }, cast, 4).state;
    expect(play()).toEqual(play());
  });
});
