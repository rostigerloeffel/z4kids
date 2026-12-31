import { describe, expect, it } from 'vitest';
import { moveInPlace, sceneAt } from './place';

const place = {
  tileSize: 10,
  solid: ['.....', '...#.', '##...'].map((line) => Array.from(line, (tile) => tile === '#')),
};

describe('moveInPlace', () => {
  it('stops exactly at the edge of an obstacle', () => {
    expect(moveInPlace({ x: 15, y: 15 }, { x: 13, y: 0 }, 8, place)).toEqual({ x: 26, y: 15 });
    expect(moveInPlace({ x: 45, y: 15 }, { x: -13, y: 0 }, 8, place)).toEqual({ x: 44, y: 15 });
  });

  it('slides along an obstacle', () => {
    expect(moveInPlace({ x: 26, y: 15 }, { x: 3, y: -3 }, 8, place)).toEqual({ x: 26, y: 12 });
  });

  it('does not skip an obstacle even with wide steps', () => {
    expect(moveInPlace({ x: 5, y: 15 }, { x: 500, y: 0 }, 8, place).x).toBe(26);
  });

  it('ends at the edge of the map', () => {
    expect(moveInPlace({ x: 15, y: 5 }, { x: -50, y: -50 }, 8, place)).toEqual({ x: 4, y: 4 });
  });
});

describe('sceneAt', () => {
  const scenes = [
    { x: 0, y: 0, width: 20, height: 30 },
    { x: 20, y: 0, width: 30, height: 30 },
  ];

  it('assigns a border to exactly one scene', () => {
    expect(sceneAt({ scenes }, { x: 19.9, y: 5 })).toBe(0);
    expect(sceneAt({ scenes }, { x: 20, y: 5 })).toBe(1);
  });

  it('reports positions outside', () => {
    expect(sceneAt({ scenes }, { x: 50, y: 5 })).toBe(-1);
  });
});
