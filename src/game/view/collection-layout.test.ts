import { describe, expect, it } from 'vitest';
import { INSECTS } from '../../content/insects';
import { SPECIES } from '../../content/species';
import type { Area } from '../../core/place';
import { layoutCollection } from './collection-layout';
import { nextArea } from './inventory-layout';
import { layoutText } from './text-layout';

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
/** A pixel of the menu is at least 2 CSS pixels wide, and a thumb needs 48 of them. */
const THUMB = 24;

const overlaps = (a: Area, b: Area): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe.each(areas)('Collection on $width x $height', (area) => {
  const { detail, panel, cards, done } = layoutCollection(area, SPECIES.length);

  it('fits on the screen', () => {
    for (const { x, y, width, height } of [detail, panel, done]) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(area.width);
      expect(y + height).toBeLessThanOrEqual(area.height);
    }
  });

  it('has no parts that cover each other', () => {
    for (const parts of [[detail, panel, done], [detail, ...cards, done]]) {
      parts.forEach((part, index) => {
        expect(parts.slice(index + 1).some((other) => overlaps(part, other))).toBe(false);
      });
    }
  });

  it('has a card for every species that a thumb hits', () => {
    expect(cards).toHaveLength(SPECIES.length);
    expect(Math.min(...cards.map(({ width }) => width))).toBeGreaterThanOrEqual(THUMB);
  });

  it('leads to everything with the arrow keys', () => {
    const reached = new Set(cards.slice(0, 1));
    for (const card of reached) {
      for (const direction of ['up', 'down', 'left', 'right'] as const) reached.add(nextArea(cards, card, direction));
    }
    expect(reached.size).toBe(cards.length);
  });

  it.each([...SPECIES, ...INSECTS])('has room for the name of $id', ({ name }) => {
    const width = Math.max(...layoutText(name).map((glyph) => glyph.x + glyph.width));
    expect(width).toBeLessThanOrEqual(detail.width - 8);
  });
});
