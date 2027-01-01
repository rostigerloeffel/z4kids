import { describe, expect, it } from 'vitest';
import { createConfig, createPlace, EMPTY_GRID } from './fixtures';
import type { Obstacle, Place } from './place';
import { restoreGame, toSavedGame } from './save';
import { createInitialState, step, type GameEvent, type GameState, type PlayerCommand } from './simulation';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };
const right = { moveX: 1, moveY: 0 };
const use = { ...idle, use: 'item' } as const;

const tiles = [{ x: 65, y: 45 }, { x: 65, y: 55 }];
const boulder: Obstacle = { kind: 'boulder', tiles, opens: tiles };
const blocked = {
  solid: EMPTY_GRID.map((line, row) => line.map((_, column) => column === 6 && row !== 3)),
  obstacles: [boulder],
};

/** The player stands at 45, 45, looks to the right and has a bomb at hand. */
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
    gear: { owned: ['sword', 'bombs'], weapon: 'sword', item: 'bombs' },
  };
  return { start, run, config };
}

describe('Bombs', () => {
  it('burst the boards of a shed, which a sword does not', () => {
    const { start, run } = setup({ ...blocked, obstacles: [{ ...boulder, kind: 'boards' }] });
    expect(run(start, { ...right, use: 'weapon' }, 0.5).state.cleared).toEqual({});
    expect(run(start, use, 1.2).types).toContain('obstacle-cleared');
  });

  it('lie in front of the player and burst after a while', () => {
    const { start, run } = setup({});
    const laid = run(start, use, 0.5);
    expect(laid.state.bomb).toMatchObject({ x: 55, y: 45 });
    expect(laid.types).toEqual(['bomb-placed']);
    const burst = run(laid.state, idle, 0.6);
    expect(burst.types).toEqual(['bomb-burst']);
    expect(burst.state.bomb).toBeUndefined();
  });

  it('lie at the feet in front of a wall', () => {
    const { start, run } = setup({ solid: EMPTY_GRID.map((line) => line.map((_, column) => column === 5)) });
    expect(run(start, use, STEP).state.bomb).toMatchObject({ x: 45, y: 45 });
  });

  it('come one at a time', () => {
    const { start, run } = setup({});
    const first = run(start, use, 0.4).state;
    const second = run(first, use, 0.1);
    expect(second.types).toEqual([]);
    expect(second.state.bomb?.remaining).toBeLessThan(first.bomb?.remaining ?? 0);
  });

  it('push the player away without hurting', () => {
    const { start, run } = setup({});
    const { state, types } = run(start, use, 1.3);
    expect(types).not.toContain('player-hurt');
    expect(state.player.health).toBe(start.player.health);
    expect(state.player.x).toBeLessThan(start.player.x);
  });

  it('hit every monster nearby twice as hard', () => {
    const { start, run } = setup({
      monsters: [
        { kind: 'log', position: { x: 60, y: 50 } },
        { kind: 'log', position: { x: 190, y: 90 } },
      ],
    });
    const { state } = run({ ...start, monsters: start.monsters.map((monster) => ({ ...monster, bound: { by: 'earth', remaining: 9 } })) }, use, 1.1);
    expect(state.monsters.map(({ id }) => id)).toEqual([1]);
  });

  it('shatter bushes, pots and crates, but nothing that belongs to fire', () => {
    const position = { x: 65, y: 45 };
    for (const [kind, isBroken] of [['bush', true], ['pot', true], ['crate', true], ['withered', false], ['icicle', false]] as const) {
      const { start, run } = setup({ breakables: [{ kind, position }] });
      expect(run(start, use, 1.1).state.broken).toEqual(isBroken ? [0] : []);
    }
  });
});

describe('Boulders', () => {
  it('stand in the way until a bomb clears them, also after a break', () => {
    const { start, run, config } = setup(blocked);
    expect(run(start, right, 1).state.player.x).toBeLessThan(60);
    const burst = run(start, use, 1.3);
    expect(burst.types).toContain('obstacle-cleared');
    expect(burst.state.cleared).toEqual({ field: [0] });
    expect(run(burst.state, right, 1).state.player.x).toBeGreaterThan(70);
    expect(restoreGame(toSavedGame(burst.state, config), config).cleared).toEqual({ field: [0] });
  });

  it('do not lock in whoever saved on their place', () => {
    const { start, config } = setup(blocked);
    const spot = { place: 'field', position: { x: 65, y: 45 }, facing: 'down' } as const;
    const saved = toSavedGame({ ...start, cleared: { field: [0] }, entry: spot }, config);
    expect(restoreGame(saved, config).entry).toEqual(spot);
  });

  it('give way to whoever comes out of a door behind them', () => {
    const field = createPlace(blocked);
    const cave = createPlace({
      doors: [
        {
          trigger: { x: 40, y: 50, width: 10, height: 10 },
          direction: 'down',
          target: { place: 'field', position: { x: 65, y: 45 }, facing: 'down' },
        },
      ],
    });
    const config = { ...createConfig({ field, cave }), start: { place: 'cave', position: { x: 45, y: 48 }, facing: 'down' } as const };
    let state = createInitialState(config);
    for (let i = 0; i < 60; i++) state = step(state, { moveX: 0, moveY: 1 }, config, STEP).state;
    expect(state).toMatchObject({ place: 'field', cleared: { field: [0] } });
    expect(state.player.y).toBeGreaterThan(45);
  });
});

describe('A saved game from an older world', () => {
  it('continues at the start instead of behind a new barrier', () => {
    const { start, config } = setup({});
    const saved = toSavedGame({ ...start, entry: { place: 'field', position: { x: 155, y: 45 }, facing: 'up' } }, config);
    expect(restoreGame({ ...saved, world: saved.world - 1 }, config).player).toMatchObject(config.start.position);
  });

  it('closes a chest again that holds something new', () => {
    const { start, config } = setup({ chests: [{ position: { x: 15, y: 15 }, content: { kind: 'gear', gear: 'bow' } }] });
    const saved = toSavedGame({ ...start, opened: { field: [0] } }, config);
    expect(restoreGame(saved, config).opened).toEqual({ field: [] });
  });
});
