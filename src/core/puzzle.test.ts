import { describe, expect, it } from 'vitest';
import { createConfig, createPlace, EMPTY_GRID, WITH_BOW } from './fixtures';
import type { Place } from './place';
import { isGateOpen } from './puzzle';
import { createInitialState, step, type GameState, type PlayerCommand } from './simulation';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };
const right = { moveX: 1, moveY: 0 };
const GATE = [{ x: 155, y: 55 }];
/** The picture shows the whole room, or only the part of it without the gate. */
const WHOLE = { x: 0, y: 0, width: 200, height: 100 };
const HERE = { x: 50, y: 0, width: 80, height: 100 };

/** A room with a wall in column 15. The gate fills the gap in row 5. */
const walled = EMPTY_GRID.map((line, row) =>
  line.map((_, column) => column === 15 && row !== 5),
);

function setup(place: Partial<Place>) {
  const field = createPlace({ solid: walled, ...place });
  const config = createConfig({ field }, { x: 100, y: 55 });
  const run = (state: GameState, command: PlayerCommand, seconds: number) => {
    let current = state;
    const events: string[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      const input = i === 0 ? command : { ...command, use: undefined };
      const result = step(current, input, config, STEP);
      current = result.state;
      events.push(...result.events.map(({ type }) => type));
    }
    return { state: current, events };
  };
  return { field, start: createInitialState(config), run };
}

describe('Puzzles', () => {
  it('opens the gate only when all levers are pulled', () => {
    const { field, start, run } = setup({
      switches: [
        { kind: 'lever', position: { x: 105, y: 75 } },
        { kind: 'lever', position: { x: 105, y: 35 } },
      ],
      gates: [{ tiles: GATE, opens: { by: 'switches', switches: [0, 1] } }],
    });
    const first = run(start, { ...idle, use: 'weapon' }, 1).state;
    expect(isGateOpen(field, first, 0)).toBe(false);
    const facingUp = { ...first, player: { ...first.player, facing: 'up' } } as const;
    const second = run(facingUp, { ...idle, use: 'weapon' }, 1).state;
    expect(isGateOpen(field, second, 0)).toBe(true);
  });

  it('a weathercock opens its gate once and spins on every hit', () => {
    const { field, start, run } = setup({
      switches: [{ kind: 'vane', position: { x: 105, y: 75 } }],
      gates: [{ tiles: GATE, opens: { by: 'switches', switches: [0] } }],
    });
    const strike = { ...idle, use: 'weapon' } as const;
    const first = run(start, strike, 1);
    expect(isGateOpen(field, first.state, 0)).toBe(true);
    expect(first.events.filter((type) => type === 'vane-turned')).toHaveLength(1);
    // The picture first moves to the gate and back.
    const second = run(run(first.state, idle, 3).state, strike, 1);
    expect(second.events).toEqual(['weapon-swung', 'vane-turned']);
    expect(isGateOpen(field, second.state, 0)).toBe(true);
  });

  it('pulls levers behind water with an arrow', () => {
    const water = EMPTY_GRID.map((line, row) => line.map(() => row === 7));
    const { start, run } = setup({
      solid: water,
      low: water,
      switches: [{ kind: 'lever', position: { x: 105, y: 95 } }],
    });
    expect(run(start, { ...idle, use: 'weapon' }, 0.5).events).toEqual(['weapon-swung']);
    expect(run({ ...start, gear: WITH_BOW }, { ...idle, use: 'item' }, 0.5).events).toContain('lever-pulled');
  });

  it('pushes a block onto the plate and leaves the gate open afterwards', () => {
    const { field, start, run } = setup({
      blocks: [{ x: 115, y: 55 }],
      switches: [{ kind: 'plate', position: { x: 125, y: 55 } }],
      gates: [{ tiles: GATE, opens: { by: 'switches', switches: [0] } }],
    });
    const { state, events } = run(start, { ...right, view: WHOLE }, 0.5);
    expect(state.blocks[0]).toEqual({ x: 125, y: 55 });
    expect(events).toEqual(['block-pushed', 'gate-opened']);
    expect(isGateOpen(field, { ...state, blocks: field.blocks }, 0)).toBe(true);
  });

  it('closes the gate again if only the player stood on the plate', () => {
    const { field, start, run } = setup({
      switches: [{ kind: 'plate', position: { x: 105, y: 55 } }],
      gates: [{ tiles: GATE, opens: { by: 'switches', switches: [0] } }],
    });
    expect(isGateOpen(field, start, 0)).toBe(true);
    expect(isGateOpen(field, run(start, right, 0.4).state, 0)).toBe(false);
  });

  it('does not push blocks up to the edge so that no way gets blocked', () => {
    const { start, run } = setup({ solid: EMPTY_GRID, blocks: [{ x: 115, y: 55 }] });
    expect(run(start, right, 10).state.blocks[0]).toEqual({ x: 175, y: 55 });
  });

  it('puts moved blocks back on the next visit', () => {
    const { start, run } = setup({
      solid: EMPTY_GRID,
      scenes: [
        { x: 0, y: 0, width: 80, height: 100 },
        { x: 80, y: 0, width: 120, height: 100 },
      ],
      blocks: [{ x: 115, y: 55 }],
    });
    const pushed = run(start, right, 0.5).state;
    expect(pushed.blocks[0]).toEqual({ x: 125, y: 55 });
    const away = run(pushed, { moveX: -1, moveY: 0 }, 2).state;
    expect(away.scene).toBe(0);
    expect(run(away, right, 1.2).state.blocks[0]).toEqual({ x: 115, y: 55 });
  });

  it('takes a key from the chest and uses it up at the door', () => {
    const { start, run } = setup({
      chests: [{ position: { x: 105, y: 68 }, content: { kind: 'key' } }],
      gates: [{ tiles: GATE, opens: { by: 'key' } }],
    });
    const closed = run(start, right, 1.5);
    expect(closed.state.player.x).toBeLessThanOrEqual(145);

    const taken = run(start, { moveX: 0, moveY: 1 }, 0.2);
    expect(taken.events).toEqual(['chest-opened']);
    expect(taken.state.keys).toEqual({ field: 1 });
    const back = run(taken.state, { moveX: 0, moveY: -1 }, 0.2).state;
    const through = run(back, right, 1.5);
    expect(through.events).toEqual(['gate-opened']);
    expect(through.state.keys).toEqual({ field: 0 });
    expect(through.state.player.x).toBeGreaterThan(155);
  });

  it('adds coins and hearts from chests', () => {
    const { start, run } = setup({
      chests: [
        { position: { x: 105, y: 65 }, content: { kind: 'coins', amount: 5 } },
        { position: { x: 95, y: 65 }, content: { kind: 'heart' } },
      ],
    });
    const hurt = { ...start, player: { ...start.player, health: 1 } };
    const { state } = run(hurt, idle, 0.1);
    expect(state.score).toBe(5);
    expect(state.player.health).toBe(6);
  });

  it('opens a gate as soon as the scene is cleared', () => {
    const { field, start, run } = setup({
      monsters: [{ kind: 'slime', position: { x: 100, y: 71 } }],
      gates: [{ tiles: GATE, opens: { by: 'monsters' } }],
    });
    expect(isGateOpen(field, start, 0)).toBe(false);
    const { state } = run(start, { ...idle, use: 'weapon', view: WHOLE }, 0.3);
    expect(isGateOpen(field, state, 0)).toBe(true);
  });

  describe('A gate out of sight', () => {
    const lever = {
      switches: [{ kind: 'lever', position: { x: 105, y: 75 } }],
      gates: [{ tiles: GATE, opens: { by: 'switches', switches: [0] } }],
    } as const;
    const pull = { ...idle, use: 'weapon' } as const;

    it('opens only when the picture has arrived and lets the player go afterwards', () => {
      const { field, start, run } = setup(lever);
      const pulled = run(start, { ...pull, view: HERE }, 0.3);
      expect(pulled.events).toEqual(['weapon-swung', 'lever-pulled']);
      expect(pulled.state.transition).toMatchObject({ kind: 'reveal', phase: 'there', gate: 0, at: GATE[0] });
      expect(isGateOpen(field, pulled.state, 0)).toBe(false);

      const shown = run(pulled.state, right, 0.4);
      expect(shown.events).toEqual(['gate-opened']);
      expect(shown.state.transition).toMatchObject({ phase: 'hold' });
      expect(isGateOpen(field, shown.state, 0)).toBe(true);
      expect(shown.state.player.x).toBe(start.player.x);

      const back = run(shown.state, idle, 0.3).state;
      expect(back.transition).toMatchObject({ phase: 'back' });
      expect(run(back, idle, 0.5).state.transition).toBeUndefined();
    });

    it('is not shown if it is in the picture anyway', () => {
      const { field, start, run } = setup(lever);
      const view = { ...HERE, width: 110 };
      const { state, events } = run(start, { ...pull, view }, 0.3);
      expect(events).toEqual(['weapon-swung', 'lever-pulled', 'gate-opened']);
      expect(state.transition).toBeUndefined();
      expect(isGateOpen(field, state, 0)).toBe(true);
    });

    it('is shown when a block comes to rest on the plate', () => {
      const { field, start, run } = setup({
        blocks: [{ x: 115, y: 55 }],
        switches: [{ kind: 'plate', position: { x: 125, y: 55 } }],
        gates: lever.gates,
      });
      const pushed = run(start, { ...right, view: HERE }, 0.3);
      expect(pushed.events).toEqual(['block-pushed']);
      expect(pushed.state.transition).toMatchObject({ kind: 'reveal', phase: 'there', gate: 0 });
      expect(isGateOpen(field, pushed.state, 0)).toBe(false);
      const { state, events } = run(pushed.state, { ...idle, view: HERE }, 1.2);
      expect(events).toEqual(['gate-opened']);
      expect(state.transition).toBeUndefined();
      expect(isGateOpen(field, state, 0)).toBe(true);
    });

    it('is not shown while only the player holds down the plate', () => {
      const { start, run } = setup({
        switches: [{ kind: 'plate', position: { x: 105, y: 55 } }],
        gates: lever.gates,
      });
      expect(run(start, { ...idle, view: HERE }, 0.3).state.transition).toBeUndefined();
    });

    it('is shown as soon as the scene is cleared', () => {
      const { field, start, run } = setup({
        monsters: [{ kind: 'slime', position: { x: 100, y: 71 } }],
        gates: [{ tiles: GATE, opens: { by: 'monsters' } }],
      });
      const beaten = run(start, { ...idle, use: 'weapon', view: HERE }, 0.3);
      expect(beaten.state.transition).toMatchObject({ kind: 'reveal', gate: 0 });
      expect(beaten.events).not.toContain('gate-opened');
      const { state, events } = run(beaten.state, { ...idle, view: HERE }, 1.2);
      expect(events).toEqual(['gate-opened']);
      expect(state.transition).toBeUndefined();
      expect(isGateOpen(field, state, 0)).toBe(true);
    });

    it('is shown if the edge of the picture cuts it off', () => {
      const { start, run } = setup(lever);
      const view = { ...HERE, width: 109 };
      expect(run(start, { ...pull, view }, 0.3).state.transition).toMatchObject({ kind: 'reveal' });
    });
  });
});
