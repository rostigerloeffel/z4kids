import { describe, expect, it } from 'vitest';
import { createConfig, createPlace, EMPTY_GRID } from './fixtures';
import { traceLight } from './light';
import type { Direction, Place, ShieldKind } from './place';
import { createInitialState, step, type GameState } from './simulation';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };
const CRYSTAL = { x: 45, y: 85 };

/** Light crosses the place from the left at the height of the player. The crystal is further down. */
function setup(facing: Direction, shield: ShieldKind | undefined, place: Partial<Place> = {}) {
  const field = createPlace({
    beams: [{ position: { x: 5, y: 45 }, direction: 'right' }],
    switches: [{ kind: 'crystal', position: CRYSTAL }],
    solid: EMPTY_GRID.map((line, row) => line.map((_, column) => row === 8 && column === 4)),
    ...place,
  });
  const config = createConfig({ field }, { x: 45, y: 45 });
  const initial = createInitialState(config);
  const state: GameState = {
    ...initial,
    player: { ...initial.player, facing },
    gear: { owned: ['sword'], weapon: 'sword', ...(shield && { shield }) },
  };
  return { state, field, next: step(state, idle, config, STEP) };
}

describe('Light', () => {
  it('passes everybody without a mirror', () => {
    const { state, field, next } = setup('down', 'metal');
    expect(traceLight(state, field).rays).toEqual([{ from: { x: 5, y: 45 }, to: { x: 200, y: 45 } }]);
    expect(next.events).toEqual([]);
  });

  it('is turned by the mirror to where the player looks', () => {
    const { state, field, next } = setup('down', 'mirror');
    expect(traceLight(state, field).rays).toEqual([
      { from: { x: 5, y: 45 }, to: { x: 45, y: 45 } },
      { from: { x: 45, y: 45 }, to: { x: 45, y: 80 } },
    ]);
    expect(next.events).toContainEqual({ type: 'crystal-lit', at: CRYSTAL });
    expect(next.state.pulled).toEqual({ field: [0] });
  });

  it('goes on behind whoever looks away from it', () => {
    const { state, field } = setup('right', 'mirror');
    expect(traceLight(state, field).rays).toHaveLength(1);
  });

  it('does not reach the player behind a wall', () => {
    const solid = EMPTY_GRID.map((line) => line.map((_, column) => column === 2));
    const { state, field, next } = setup('down', 'mirror', { solid });
    expect(traceLight(state, field).rays).toEqual([{ from: { x: 5, y: 45 }, to: { x: 20, y: 45 } }]);
    expect(next.events).toEqual([]);
  });

  it('is not turned while the hands are busy', () => {
    const { state, field } = setup('down', 'mirror');
    const busy: GameState = { ...state, player: { ...state.player, action: { tool: 'sword', remaining: 1 } } };
    expect(traceLight(busy, field).rays).toHaveLength(1);
  });
});
