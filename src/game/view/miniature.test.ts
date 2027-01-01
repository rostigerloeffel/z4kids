import { describe, expect, it } from 'vitest';
import { MAPS } from '../../content/world';
import { clearRock, drawMiniature, resample, shrink, sketchEdge, type Pixels } from './miniature';

const filled = (width: number, height: number, color: readonly number[]): Pixels => ({
  width,
  height,
  data: new Uint8ClampedArray(Array.from({ length: width * height }, () => color).flat()),
});
const at = ({ width, data }: Pixels, x: number, y: number): number[] => [...data.slice((y * width + x) * 4, (y * width + x) * 4 + 4)];

describe('Miniature', () => {
  it('keeps the color of a plain tile', () => {
    const small = shrink(filled(16, 16, [10, 200, 30, 255]), 2);
    expect([small.width, small.height]).toEqual([2, 2]);
    expect(at(small, 1, 1)).toEqual([10, 200, 30, 255]);
  });

  it('does not darken a picture with empty pixels, it only gets thinner', () => {
    const half = filled(8, 8, [200, 100, 0, 255]);
    half.data.fill(0, 0, half.data.length / 2);
    expect(at(shrink(half, 2), 0, 0)).toEqual([200, 100, 0, 128]);
  });

  it('mixes what a pixel covers in a size between two steps', () => {
    const picture = filled(4, 4, [0, 0, 0, 255]);
    picture.data.fill(255, 0, 16);
    const small = resample(picture, 3, 3);
    expect([small.width, small.height]).toEqual([3, 3]);
    expect(at(small, 0, 0)[0]).toBeGreaterThan(200);
    expect(at(small, 2, 2)).toEqual([0, 0, 0, 255]);
  });

  it('draws every room in its own colors', () => {
    const map = MAPS.castle;
    const colorOf = (id: string): number[] | undefined => {
      const area = map?.scenes.find((scene) => scene.id === id)?.area;
      if (!map || !area) return undefined;
      // Right below the wall, which both rooms have at the same spot.
      return at(drawMiniature(map, area, (name) => filled(80, 40, name === 'hall' ? [200, 180, 160, 255] : [90, 90, 110, 255]), 2), 6, 7);
    };
    expect(colorOf('castle-hall')).toEqual([200, 180, 160, 255]);
    expect(colorOf('castle-cellar')).toEqual([90, 90, 110, 255]);
  });

  it('takes rock away, but leaves a chasm', () => {
    const rock = [40, 40, 60, 255];
    const picture = filled(4, 2, rock);
    clearRock(picture, filled(80, 4, rock), [[1, 0]], 2);
    expect(at(picture, 0, 0)[3]).toBe(0);
    expect(at(picture, 2, 1)).toEqual(rock);
  });

  it('draws a line around what has been seen and leaves the rest blank', () => {
    const picture = filled(8, 2, [1, 2, 3, 255]);
    sketchEdge(picture, (column) => column === 0, [9, 9, 9], 2);
    expect([0, 1, 2, 3, 7].map((x) => at(picture, x, 0))).toEqual([
      [1, 2, 3, 255], [1, 2, 3, 255], [9, 9, 9, 255], [0, 0, 0, 0], [0, 0, 0, 0],
    ]);
  });
});
