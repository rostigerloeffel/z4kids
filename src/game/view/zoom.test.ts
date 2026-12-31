import { describe, expect, it } from 'vitest';
import { fitZoom } from './zoom';

describe('fitZoom', () => {
  it('uses whole steps on a normal screen', () => {
    expect(fitZoom(1920, 1080, 1)).toBe(4);
    expect(fitZoom(500, 440, 1)).toBe(1);
  });

  it('counts screen pixels, not CSS pixels', () => {
    expect(fitZoom(390, 500, 3)).toBeCloseTo(4 / 3);
    expect(fitZoom(412, 600, 2.625)).toBeCloseTo(4 / 2.625);
  });

  it('fills the width when whole steps would leave a dense screen half empty', () => {
    expect(fitZoom(375, 400, 2) * 256).toBeCloseTo(375);
  });

  it('never exceeds the area', () => {
    for (const density of [1, 1.25, 2, 2.625, 3]) {
      for (let width = 200; width < 1400; width += 37) {
        const zoom = fitZoom(width, 400, density);
        expect(zoom).toBeGreaterThan(0);
        expect(zoom * 256).toBeLessThanOrEqual(width + 1e-9);
        expect(zoom * 224).toBeLessThanOrEqual(400 + 1e-9);
      }
    }
  });
});
