import { describe, expect, it } from 'vitest';
import { DEFAULT_FRAME, fixedFrame, menuFrame } from './frame';
import { mix, windowOn } from './window';

describe('fixedFrame', () => {
  it('shows the same section in whole steps', () => {
    expect(fixedFrame({ width: 1920, height: 1080 })).toMatchObject({ width: 1024, height: 896, zoom: 4 });
    expect(fixedFrame({ width: 200, height: 100 }).zoom).toBe(1);
  });

  it.each([[1920, 1080], [1366, 768], [1280, 640], [800, 600]])('has pixels as large as in the main menu on %d x %d', (width, height) => {
    expect(menuFrame({ width, height }).zoom).toBe(fixedFrame({ width, height }).zoom);
  });
});

/** An upright phone: 146 x 249 image pixels, the lowest 64 behind buttons. */
const PHONE = { ...DEFAULT_FRAME, width: 1170, height: 1992, zoom: 8, buttonsBottom: 512 };
const ROOM = { x: 256, y: 224, width: 256, height: 224 };
const FIELD = { x: 0, y: 0, width: 512, height: 448 };

describe('windowOn', () => {
  it('fills the screen with a large scene and never leaves it', () => {
    for (const focus of [{ x: 0, y: 0 }, { x: 260, y: 200 }, { x: 512, y: 448 }]) {
      const { x, y, left, top, width, height } = windowOn(FIELD, focus, PHONE);
      expect([left, top]).toEqual([0, 0]);
      expect(width * PHONE.zoom).toBeGreaterThanOrEqual(PHONE.width);
      expect(height * PHONE.zoom).toBeGreaterThanOrEqual(PHONE.height);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(FIELD.width);
      expect(y + height).toBeLessThanOrEqual(FIELD.height);
    }
  });

  it('shows nothing beside a room that is smaller than the screen', () => {
    const { y, top, height } = windowOn(ROOM, { x: 300, y: 430 }, PHONE);
    expect([y, height]).toEqual([ROOM.y, ROOM.height]);
    expect(top).toBeGreaterThanOrEqual(0);
    expect(top + height).toBeLessThanOrEqual(PHONE.height / PHONE.zoom);
  });

  it('leads from one section to the next', () => {
    const [from, to] = [windowOn(ROOM, { x: 300, y: 300 }, PHONE), windowOn(FIELD, { x: 300, y: 300 }, PHONE)];
    expect(mix(from, to, 0)).toEqual(from);
    expect(mix(from, to, 1)).toEqual(to);
  });
});
