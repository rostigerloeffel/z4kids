import { describe, expect, it } from 'vitest';
import type { Area } from '../../core/place';
import { nextArea } from './inventory-layout';
import { layoutTitle } from './title-layout';

/** Screens of phones in pixels of the menu, and the fixed picture with a keyboard. */
const sizes = [
  { width: 130, height: 281 },
  { width: 128, height: 227 },
  { width: 128, height: 188 },
  { width: 281, height: 130 },
  { width: 227, height: 120 },
  { width: 256, height: 224 },
  // Windows of a computer
  { width: 480, height: 270 },
  { width: 683, height: 325 },
  { width: 300, height: 480 },
];

const overlaps = (a: Area, b: Area): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
const isInside = (inner: Area, outer: Area): boolean =>
  inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;

describe.each(sizes)('Title on $width x $height', (size) => {
  const screen = { x: 3, y: 5, ...size };
  const { logo, hasView, ridge, cards } = layoutTitle(screen, 3);

  it('fits on the screen without parts that cover each other', () => {
    const parts = [...(logo ? [logo] : []), ...cards];
    expect(parts).toHaveLength(4);
    parts.forEach((part, index) => {
      expect(isInside(part, screen)).toBe(true);
      expect(parts.slice(index + 1).some((other) => overlaps(part, other))).toBe(false);
    });
  });

  it('shows the hero only between logo and cards', () => {
    const hero = { x: ridge.x - 36, y: ridge.y - 14, width: 16, height: 22 };
    if (hasView) expect([logo, ...cards].some((part) => part && overlaps(part, hero))).toBe(false);
    expect(ridge.y).toBeLessThan(screen.y + screen.height);
  });

  it('has both buttons inside their card', () => {
    for (const { bin, erase, ...card } of cards) {
      expect(isInside(bin, card) && isInside(erase, card)).toBe(true);
      expect(overlaps(bin, erase)).toBe(false);
    }
  });

  it('leads to everything with the arrow keys, even next to an empty slot', () => {
    for (const saved of [[0, 1, 2], [0], [1], [0, 2]]) {
      const places = cards.flatMap((card, index) => (saved.includes(index) ? [card, card.bin] : [card]));
      const reached = new Set<Area>(places.slice(0, 1));
      for (const place of reached) {
        for (const direction of ['up', 'down', 'left', 'right'] as const) reached.add(nextArea(places, place, direction));
      }
      expect(reached.size).toBe(places.length);
    }
  });
});
