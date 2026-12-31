import { describe, expect, it } from 'vitest';
import { movementFor } from './pad';

const at = (degrees: number, distance = 50) => {
  const angle = (degrees * Math.PI) / 180;
  const { moveX, moveY } = movementFor(Math.cos(angle) * distance, Math.sin(angle) * distance, 8);
  return [moveX, moveY];
};

describe('movementFor', () => {
  it.each([
    [0, [1, 0]],
    [45, [1, 1]],
    [90, [0, 1]],
    [135, [-1, 1]],
    [180, [-1, 0]],
    [225, [-1, -1]],
    [270, [0, -1]],
    [315, [1, -1]],
  ])('maps %i degrees to one of eight directions', (degrees, expected) => {
    expect(at(degrees)).toEqual(expected);
  });

  it('stays straight when the thumb is a little off, otherwise blocks could not be pushed', () => {
    expect(at(25)).toEqual([1, 0]);
    expect(at(-25)).toEqual([1, 0]);
    expect(at(65)).toEqual([0, 1]);
  });

  it('rests in the middle', () => {
    expect(at(30, 5)).toEqual([0, 0]);
  });
});
