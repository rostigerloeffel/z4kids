import { describe, expect, it } from 'vitest';
import { createConfig, createPlace, EMPTY_GRID } from './fixtures';
import type { Place, StaffKind } from './place';
import { isGateOpen } from './puzzle';
import { createInitialState, step, type GameEvent, type GameState, type PlayerCommand } from './simulation';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };
const right = { moveX: 1, moveY: 0 };
const cast = { ...idle, use: 'item' } as const;
const sword = { ...idle, use: 'weapon' } as const;

/** Marks tiles of the empty grid by column and row. */
function grid(isMarked: (column: number, row: number) => boolean): Place['solid'] {
  return EMPTY_GRID.map((line, row) => line.map((_, column) => isMarked(column, row)));
}

/** The player stands at 45, 45, looks to the right and owns the staffs, the first one is chosen. */
function setup(place: Partial<Place>, ...staffs: readonly StaffKind[]) {
  const config = createConfig({ field: createPlace(place) }, { x: 45, y: 45 });
  const run = (from: GameState, command: PlayerCommand, seconds: number) => {
    let state = from;
    const events: GameEvent[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      const input = i === 0 ? command : { moveX: command.moveX, moveY: command.moveY };
      const result = step(state, input, config, STEP);
      state = result.state;
      events.push(...result.events);
    }
    return { state, events, types: events.map(({ type }) => type) };
  };
  const initial = createInitialState(config);
  const start: GameState = {
    ...initial,
    player: { ...initial.player, facing: 'right' },
    gear: { owned: ['sword', ...staffs], weapon: 'sword', ...(staffs[0] && { item: staffs[0] }) },
  };
  return { start, run };
}

const lake = (column: number): boolean => column >= 7 && column <= 9;
const water = {
  solid: grid(lake),
  low: grid(lake),
  water: grid(lake),
};

describe('Staffs', () => {
  it('nothing happens without an item', () => {
    const { start, run } = setup({});
    const { state, types } = run(start, cast, STEP);
    expect(types).toEqual([]);
    expect(state.player.action).toBeUndefined();
  });

  it('lie in chests and are in the hand at once', () => {
    const { start, run } = setup(
      { chests: [{ position: { x: 65, y: 45 }, content: { kind: 'gear', gear: 'ice' } }] },
      'fire',
    );
    const { state } = run(start, right, 0.5);
    expect(state.gear).toEqual({ owned: ['sword', 'fire', 'ice'], weapon: 'sword', item: 'ice', previousItem: 'fire' });
  });

  it('a big chest opens from its right half as well', () => {
    const { start, run } = setup({
      chests: [{ position: { x: 25, y: 45 }, content: { kind: 'gear', gear: 'ice' } }],
    });
    expect(run(start, { moveX: -1, moveY: 0 }, 0.2).state.gear.item).toBe('ice');
  });
});

describe('Fire', () => {
  it('hurts every monster close to the burst', () => {
    const { start, run } = setup(
      {
        monsters: [
          { kind: 'slime', position: { x: 85, y: 45 } },
          { kind: 'slime', position: { x: 85, y: 56 } },
          { kind: 'slime', position: { x: 150, y: 45 } },
        ],
      },
      'fire',
    );
    const { state, types } = run(start, cast, 0.4);
    expect(types.filter((type) => type === 'monster-defeated')).toHaveLength(2);
    expect(types).toContain('spell-ended');
    expect(state.monsters).toHaveLength(1);
  });

  it('burns withered plants, which withstand sword and bow', () => {
    const { start, run } = setup({ breakables: [{ kind: 'withered', position: { x: 65, y: 45 } }] }, 'fire');
    const blocked = run(start, right, 1).state;
    expect(blocked.player.x).toBeLessThan(60);
    const struck = run(
      { ...run(blocked, sword, 0.4).state, gear: { owned: ['sword', 'bow'], weapon: 'sword', item: 'bow' } },
      cast,
      0.4,
    ).state;
    expect(struck.broken).toEqual([]);
    const burnt = run({ ...struck, gear: blocked.gear }, cast, 0.4);
    expect(burnt.types).toContain('object-broken');
    expect(run(burnt.state, right, 1).state.player.x).toBeGreaterThan(80);
  });

  it('leaves pots alone', () => {
    const { start, run } = setup({ breakables: [{ kind: 'pot', position: { x: 65, y: 45 } }] }, 'fire');
    expect(run(start, cast, 0.4).state.broken).toEqual([]);
  });

  it('lights torches that open a gate, a sword does not', () => {
    const { start, run } = setup(
      {
        solid: grid((column, row) => column === 6 && row === 4),
        switches: [{ kind: 'torch', position: { x: 65, y: 45 } }],
        gates: [{ tiles: [{ x: 125, y: 45 }], opens: { by: 'switches', switches: [0] } }],
      },
      'fire',
    );
    expect(run(start, sword, 0.4).types).not.toContain('gate-opened');
    const { types } = run(start, cast, 1.5);
    expect(types).toContain('torch-lit');
    expect(types).toContain('gate-opened');
  });

  it('lights a fireplace for good', () => {
    const { start, run } = setup(
      { solid: grid((column, row) => column === 6 && row === 4), switches: [{ kind: 'hearth', position: { x: 65, y: 45 } }] },
      'fire',
    );
    expect(run(start, sword, 0.4).state.pulled).toEqual({});
    const lit = run(start, cast, 1.5);
    expect(lit.types).toContain('torch-lit');
    expect(lit.state.pulled[lit.state.place]).toEqual([0]);
    expect(run(lit.state, cast, 1.5).types).not.toContain('torch-lit');
  });
});

describe('Ice', () => {
  it('turns water into a way', () => {
    const { start, run } = setup(water, 'ice');
    expect(run(start, right, 2).state.player.x).toBeLessThan(70);
    const frozen = run(start, cast, 0.6);
    expect(frozen.types).toContain('water-frozen');
    expect(run(frozen.state, right, 2).state.player.x).toBeGreaterThan(110);
  });

  it('melts after a while', () => {
    const { start, run } = setup(water, 'ice');
    const { state } = run(run(start, cast, 0.6).state, idle, 7);
    expect(state.frozen).toEqual([]);
    expect(run(state, right, 2).state.player.x).toBeLessThan(70);
  });

  it('drops the player into the water and brings them back to the bank unharmed', () => {
    const { start, run } = setup(water, 'ice');
    const waiting = run(run(start, cast, 0.6).state, right, 0.7).state;
    expect(waiting.player.x).toBeGreaterThan(75);
    const { state, types } = run(waiting, idle, 9);
    expect(types).toContain('player-splashed');
    expect(types).toContain('player-landed');
    expect(state.player).toMatchObject({ x: 65, y: 45, health: start.player.health });
    expect(state.transition).toBeUndefined();
  });

  it('stays below a foot on the bank, so that nobody gets stuck', () => {
    const { start, run } = setup(water, 'ice');
    const edge = { ...run(start, cast, 0.6).state };
    const standing = { ...edge, player: { ...edge.player, x: 68 } };
    const { state, types } = run(standing, idle, 9);
    expect(types).not.toContain('player-splashed');
    expect(run(state, { moveX: -1, moveY: 0 }, 0.5).state.player.x).toBeLessThan(60);
    expect(run(run(state, { moveX: -1, moveY: 0 }, 0.5).state, idle, 0.1).state.frozen).toEqual([]);
  });

  it('gets firm again with a second spell', () => {
    const { start, run } = setup(water, 'ice');
    const later = run(run(start, cast, 0.6).state, idle, 4).state;
    const again = run(later, cast, 0.6);
    expect(again.types).not.toContain('water-frozen');
    expect(run(again.state, idle, 4).state.frozen).toHaveLength(run(start, cast, 0.6).state.frozen.length);
  });

  it('never reaches the edge of the scene', () => {
    const everywhere = grid((column) => column >= 6);
    const { start, run } = setup({ solid: everywhere, low: everywhere, water: everywhere }, 'ice');
    let state = run(start, cast, 0.6).state;
    for (let i = 0; i < 4; i++) state = run(run(state, right, 1.5).state, cast, 0.6).state;
    expect(Math.max(...state.frozen.map(({ x }) => x))).toBe(175);
  });

  it('does not freeze a chasm', () => {
    const { start, run } = setup({ ...water, water: EMPTY_GRID }, 'ice');
    expect(run(start, cast, 0.6).state.frozen).toEqual([]);
  });

  it('freezes monsters, which are harmless and brittle meanwhile', () => {
    const { start, run } = setup({ monsters: [{ kind: 'stoneling', position: { x: 60, y: 45 } }] }, 'ice');
    const frozen = run(start, cast, 0.3);
    expect(frozen.types).toContain('monster-bound');
    const [before] = frozen.state.monsters;
    const touched = run(frozen.state, right, 0.1);
    expect(touched.types).not.toContain('player-hurt');
    expect(touched.state.monsters[0]).toMatchObject({ x: before?.x, y: before?.y });
    // It takes three strokes otherwise.
    expect(run(run(touched.state, sword, 0.4).state, sword, 0.4).types).toContain('monster-defeated');
  });

  it('thaws again', () => {
    const { start, run } = setup({ monsters: [{ kind: 'slime', position: { x: 90, y: 45 } }] }, 'ice');
    const { state } = run(run(start, cast, 0.3).state, idle, 2);
    expect(state.monsters[0]?.bound).toBeUndefined();
  });
});

describe('Earth', () => {
  const bed = grid((column, row) => row === 4 && column >= 4 && column <= 12);

  it('grows a few bushes on soil, but not below the player', () => {
    const { start, run } = setup({ soil: bed }, 'earth');
    const { state, types } = run(start, cast, 0.6);
    expect(state.grown.map(({ x }) => x)).toEqual([55, 65, 75]);
    expect(types.filter((type) => type === 'bush-grown')).toHaveLength(3);
    expect(run(state, right, 1).state.player.x).toBeLessThan(65);
  });

  it('grows nothing on other ground', () => {
    const { start, run } = setup({}, 'earth');
    expect(run(start, cast, 0.6).state.grown).toEqual([]);
  });

  it('grown bushes can be cut and hold no coins', () => {
    const { start, run } = setup({ soil: bed }, 'earth');
    const { state } = run(run(start, cast, 0.6).state, sword, 0.4);
    expect(state.grown.length).toBeLessThan(3);
    expect(state.loot).toEqual([]);
  });

  it('a bush on a plate keeps the gate open', () => {
    const place = createPlace({
      soil: grid((column, row) => row === 4 && column === 8),
      switches: [{ kind: 'plate', position: { x: 85, y: 45 } }],
      gates: [{ tiles: [{ x: 125, y: 45 }], opens: { by: 'switches', switches: [0] } }],
    });
    const { start, run } = setup(place, 'earth');
    const solved = run(start, cast, 0.6);
    expect(solved.types).toContain('gate-opened');
    // Fire, sword or a fall may take the bush away, nobody gets locked in.
    expect(isGateOpen(place, { ...solved.state, grown: [] }, 0)).toBe(true);
  });

  it('holds all monsters close by without hurting them', () => {
    const { start, run } = setup(
      {
        monsters: [
          { kind: 'slime', position: { x: 85, y: 45 } },
          { kind: 'slime', position: { x: 90, y: 57 } },
        ],
      },
      'earth',
    );
    const { state } = run(start, cast, 0.4);
    expect(state.monsters.map(({ bound }) => bound?.by)).toEqual(['earth', 'earth']);
    expect(state.monsters.map(({ health }) => health)).toEqual([1, 1]);
  });
});
