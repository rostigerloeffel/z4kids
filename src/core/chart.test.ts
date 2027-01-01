import { describe, expect, it } from 'vitest';
import { drawChart, isCharted } from './chart';
import { createConfig, createPlace } from './fixtures';
import type { Place, Point } from './place';
import { hasProgressed } from './save';
import { createInitialState, step, type GameState } from './simulation';

const STEP = 1 / 60;
/** Two scenes of 20 x 10 tiles side by side. One sees 8 x 6 tiles, a square of the map is 2 x 2 tiles. */
const WIDE: Partial<Place> = {
  solid: Array.from({ length: 10 }, () => Array.from({ length: 40 }, () => false)),
  scenes: [{ x: 0, y: 0, width: 200, height: 100 }, { x: 200, y: 0, width: 200, height: 100 }],
};
const configAt = (position: Point, place: Partial<Place> = WIDE) => createConfig({ field: createPlace(place) }, position);
const stand = (state: GameState, config: ReturnType<typeof configAt>): GameState =>
  step(state, { moveX: 0, moveY: 0 }, config, STEP).state;

describe('Map', () => {
  it('shows what the player sees and leaves the rest blank', () => {
    const config = configAt({ x: 100, y: 50 });
    expect(stand(createInitialState(config), config).charted).toEqual({
      field: ['', '...####', '...####', '...####'],
    });
  });

  it('ends at the border of the scene', () => {
    const config = configAt({ x: 195, y: 5 });
    expect(stand(createInitialState(config), config).charted).toEqual({ field: ['......####', '......####', '......####'] });
  });

  it('keeps what has been drawn and grows', () => {
    const config = configAt({ x: 100, y: 50 });
    const state = stand(createInitialState(config), config);
    const moved = stand({ ...state, player: { ...state.player, x: 40, y: 30 } }, config);
    expect(moved.charted.field).toEqual(['####', '#######', '#######', '...####']);
  });

  it('stays the same object as long as there is nothing new, so nothing is saved', () => {
    const config = configAt({ x: 100, y: 50 });
    const state = stand(createInitialState(config), config);
    const later = stand(state, config);
    expect(later.charted).toBe(state.charted);
    expect(hasProgressed(state, later)).toBe(false);
  });

  it('shows a small room as a whole', () => {
    const room = createPlace({ scenes: [{ x: 0, y: 0, width: 80, height: 60 }] });
    const config = createConfig({ field: room }, { x: 15, y: 55 });
    expect(stand(createInitialState(config), config).charted.field).toEqual(['####', '####', '####']);
  });

  it('stays blank in the dark until there is light', () => {
    const place = createPlace({ ...WIDE, dark: [0] });
    const config = createConfig({ field: place }, { x: 100, y: 50 });
    const state = createInitialState(config);
    expect(drawChart(state, place, config)).toBe(state);
    expect(drawChart({ ...state, lit: [0] }, place, config).charted.field).toBeDefined();
  });

  it('knows which tiles are drawn', () => {
    const lines = ['', '..#'];
    expect(isCharted(lines, 4, 2)).toBe(true);
    expect(isCharted(lines, 5, 3)).toBe(true);
    expect(isCharted(lines, 3, 2)).toBe(false);
    expect(isCharted(lines, 4, 1)).toBe(false);
    expect(isCharted(undefined, 0, 0)).toBe(false);
  });
});
