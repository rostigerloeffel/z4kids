import { describe, expect, it } from 'vitest';
import { createConfig, createPlace, EMPTY_GRID } from '../../core/fixtures';
import type { Place } from '../../core/place';
import { createInitialState } from '../../core/simulation';
import { fallPose, holeAround, sinkPose } from './fall';

const HOLE = { left: 100, right: 116, top: 50, bottom: 64 };
const FEET = { x: 101, y: 51 };

function around(place: Partial<Place>, x: number, y: number) {
  const field = createPlace(place);
  return holeAround(createInitialState(createConfig({ field }, { x, y })), field);
}

describe('Hole around the hero', () => {
  const pits = [[11, 4], [12, 4], [12, 5]].map(([column = 0, row = 0]) => ({ x: column * 10 + 5, y: row * 10 + 5 }));

  it('reaches as far as the floor is open, and the floor in front covers a little of it', () => {
    expect(around({ pits }, 125, 45)).toEqual({ left: 110, right: 130, top: 40, bottom: 58 });
  });

  it('goes on down to a railing', () => {
    const low = EMPTY_GRID.map((line, row) => line.map((_, column) => column === 12 && row === 6));
    expect(around({ pits, low }, 125, 45).bottom).toBe(70);
  });
});

describe('Pose while falling', () => {
  it('moves the whole hero over the hole before going down', () => {
    const { offset, frame } = fallPose(0.3, FEET, HOLE);
    expect(offset.x).toBe(7);
    expect(frame).toBe('fright');
  });

  it('falls faster and faster and gets darker', () => {
    const [first, second, third] = [0.4, 0.7, 1].map((progress) => fallPose(progress, FEET, HOLE));
    const heights = [first, second, third].map((pose) => pose?.offset.y ?? 0);
    expect((heights[2] ?? 0) - (heights[1] ?? 0)).toBeGreaterThan((heights[1] ?? 0) - (heights[0] ?? 0));
    expect(third?.tint).toBeLessThan(first?.tint ?? 0);
  });

  it('stays on whole pixels', () => {
    for (let progress = 0; progress <= 1; progress += 0.05) {
      const { x, y } = fallPose(progress, FEET, HOLE).offset;
      expect([x, y].every(Number.isInteger)).toBe(true);
    }
  });

  it('has the hero out of sight at the end, in a hole and in water', () => {
    const HEIGHT = 20;
    for (const pose of [fallPose(1, FEET, HOLE), sinkPose(1, FEET)]) {
      expect(FEET.y + pose.offset.y - HEIGHT).toBeGreaterThanOrEqual(pose.bottom - 5);
    }
  });
});
