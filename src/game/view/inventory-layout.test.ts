import { describe, expect, it } from 'vitest';
import type { Area } from '../../core/place';
import { layoutInventory, nextSlot } from './inventory-layout';

/** Screens of phones in pixels of the menu, and the fixed picture with a keyboard. */
const areas = [
  { width: 130, height: 281 },
  { width: 128, height: 227 },
  { width: 128, height: 188 },
  { width: 281, height: 130 },
  { width: 227, height: 128 },
  { width: 284, height: 135 },
  { width: 256, height: 224 },
].map((size) => ({ x: 0, y: 0, ...size }));

const overlaps = (a: Area, b: Area): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe.each(areas)('Inventory on $width x $height', (area) => {
  const { stage, panels, slots, done } = layoutInventory(area);

  it('fits on the screen', () => {
    for (const { x, y, width, height } of [stage, ...panels, done]) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(area.width);
      expect(y + height).toBeLessThanOrEqual(area.height);
    }
  });

  it('has no parts that cover each other', () => {
    for (const parts of [[stage, ...panels, done], [stage, ...slots, done]]) {
      parts.forEach((part, index) => {
        expect(parts.slice(index + 1).some((other) => overlaps(part, other))).toBe(false);
      });
    }
  });

  it('leads to everything with the arrow keys', () => {
    const filled = slots.filter(({ kind }) => kind !== undefined);
    const reached = new Set(filled.slice(0, 1));
    for (const slot of reached) {
      for (const direction of ['up', 'down', 'left', 'right'] as const) reached.add(nextSlot(slots, slot, direction));
    }
    expect(reached.size).toBe(filled.length);
  });
});
