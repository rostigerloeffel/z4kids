import { describe, expect, it } from 'vitest';
import { MUSIC } from '../../content/audio';
import { approach, drumPosition, drumRate } from './battle-beat';

// 120 beats per minute: a bar lasts 2 seconds.
const meter = { beats: 64, bar: 4 };

describe('Battle beat', () => {
  it('stretches the drums to one bar of the music', () => {
    expect(drumRate(meter, 32, 2.4)).toBeCloseTo(1.2);
  });

  it('joins in at the matching position of the bar', () => {
    expect(drumPosition(meter, 32, 2.4, 0)).toBe(0);
    expect(drumPosition(meter, 32, 2.4, 11)).toBeCloseTo(1.2);
    expect(drumPosition(meter, 32, 2.4, 31.5)).toBeCloseTo(1.8);
  });

  it('changes the tempo gradually and stops at the target', () => {
    expect(approach(1, 1.08, 0.05)).toBeCloseTo(1.05);
    expect(approach(1.05, 1.08, 0.05)).toBe(1.08);
    expect(approach(1.02, 1, 0.05)).toBe(1);
  });

  it.each(Object.entries(MUSIC))('%s consists of whole bars, otherwise the drums drift after a loop', (_, { beats, bar }) => {
    expect(beats % bar).toBe(0);
  });
});
