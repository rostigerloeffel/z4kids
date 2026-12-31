import { describe, expect, it } from 'vitest';
import { createConfig, createPlace, EMPTY_GRID } from './fixtures';
import { STAFFS } from './magic';
import type { Place, StaffKind } from './place';
import { isGateOpen } from './puzzle';
import { createInitialState, step, type GameEvent, type GameState, type PlayerCommand } from './simulation';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };
const right = { moveX: 1, moveY: 0 };
const cast = { ...idle, attack: 'staff' } as const;
const sword = { ...idle, attack: 'sword' } as const;

/** Marks tiles of the empty grid by column and row. */
function grid(isMarked: (column: number, row: number) => boolean): Place['solid'] {
  return EMPTY_GRID.map((line, row) => line.map((_, column) => isMarked(column, row)));
}

/** The player stands at 45, 45, looks to the right and owns the staffs, the first one in the hand. */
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
  const [staff] = staffs;
  const start: GameState = {
    ...initial,
    player: { ...initial.player, facing: 'right' },
    staffs,
    ...(staff && { staff }),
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
  it('nothing happens without a staff', () => {
    const { start, run } = setup({});
    const { state, types } = run(start, cast, STEP);
    expect(types).toEqual([]);
    expect(state.player.action).toBeUndefined();
  });

  it('lie in chests and are in the hand at once', () => {
    const { start, run } = setup(
      { chests: [{ position: { x: 65, y: 45 }, content: { kind: 'staff', staff: 'ice' } }] },
      'fire',
    );
    const { state } = run(start, right, 0.5);
    expect(state.staffs).toEqual(['fire', 'ice']);
    expect(state.staff).toBe('ice');
  });

  it('a big chest opens from its right half as well', () => {
    const { start, run } = setup({
      chests: [{ position: { x: 25, y: 45 }, content: { kind: 'staff', staff: 'ice' } }],
    });
    expect(run(start, { moveX: -1, moveY: 0 }, 0.2).state.staffs).toEqual(['ice']);
  });

  it('take turns', () => {
    const { start, run } = setup({}, ...STAFFS);
    const order = [start.staff];
    let state = start;
    for (let i = 0; i < 3; i++) {
      state = run(state, { ...idle, swap: true }, STEP).state;
      order.push(state.staff);
    }
    expect(order).toEqual(['fire', 'ice', 'earth', 'fire']);
  });

  it('a single staff cannot be swapped', () => {
    const { start, run } = setup({}, 'ice');
    const { state, types } = run(start, { ...idle, swap: true }, STEP);
    expect(state.staff).toBe('ice');
    expect(types).toEqual([]);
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
    const struck = run(run(blocked, sword, 0.4).state, { ...idle, attack: 'bow' }, 0.4).state;
    expect(struck.broken).toEqual([]);
    const burnt = run(struck, cast, 0.4);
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
});

describe('Ice', () => {
  it('turns water into a way', () => {
    const { start, run } = setup(water, 'ice');
    expect(run(start, right, 2).state.player.x).toBeLessThan(70);
    const frozen = run(start, cast, 0.6);
    expect(frozen.types).toContain('water-frozen');
    expect(run(frozen.state, right, 2).state.player.x).toBeGreaterThan(110);
  });

  it('stays for as long as one likes', () => {
    const { start, run } = setup(water, 'ice');
    const waiting = run(run(start, cast, 0.6).state, right, 0.6).state;
    expect(run(run(waiting, idle, 60).state, right, 2).state.player.x).toBeGreaterThan(110);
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
