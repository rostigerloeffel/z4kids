import { describe, expect, it } from 'vitest';
import type { Direction } from '../../core/place';
import { Footprints, strengthOf } from './footprints';

const onSnow = (): 'snow' => 'snow';

function walk(footprints: Footprints, pixels: number, facing: Direction = 'right', isWalking = true): void {
  for (let x = 0; x <= pixels; x++) footprints.follow({ x, y: 50 }, facing, isWalking, onSnow);
}

describe('Footprints', () => {
  it('alternates between the left and the right foot', () => {
    const footprints = new Footprints();
    walk(footprints, 48);
    expect(footprints.prints.map(({ x, y }) => [x, y])).toEqual([[12, 47], [24, 53], [36, 47], [48, 53]]);
  });

  it('puts the feet side by side when walking down', () => {
    const footprints = new Footprints();
    for (let y = 0; y <= 24; y++) footprints.follow({ x: 50, y }, 'down', true, onSnow);
    expect(footprints.prints.map(({ x, y }) => [x, y])).toEqual([[53, 12], [47, 24]]);
  });

  it('leaves nothing on hard ground', () => {
    const footprints = new Footprints();
    for (let x = 0; x <= 40; x++) footprints.follow({ x, y: 50 }, 'right', true, (foot) => (foot.x > 20 ? 'sand' : undefined));
    expect(footprints.prints.map(({ x }) => x)).toEqual([24, 36]);
  });

  it('leaves nothing where the hero is pushed, pulled or carried away', () => {
    const footprints = new Footprints();
    walk(footprints, 40, 'right', false);
    footprints.follow({ x: 300, y: 50 }, 'right', true, onSnow);
    expect(footprints.prints).toEqual([]);
  });

  it('fades after some seconds and then is gone', () => {
    const footprints = new Footprints();
    walk(footprints, 12);
    const strengths = [2, 1.5, 1.5].map((seconds) => {
      footprints.age(seconds);
      return footprints.prints.map(strengthOf);
    });
    expect(strengths).toEqual([[1], [0.5], []]);
  });
});
