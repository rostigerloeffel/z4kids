import { describe, expect, it } from 'vitest';
import { BESTIARY, HAUNTS } from '../../content/bestiary';
import type { Area } from '../../core/place';
import { HAUNT_LINE, layoutBestiary, NAME_LINE, STORY_LINE } from './bestiary-layout';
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
const isInside = (part: Area, area: Area): boolean =>
  part.x >= area.x && part.y >= area.y && part.x + part.width <= area.x + area.width && part.y + part.height <= area.y + area.height;
const widthOf = (text: string): number => Math.max(...layoutText(text).map(({ x, width }) => x + width));

describe.each(areas)('Monster book on $width x $height', (area) => {
  const { detail, panel, cards, done, picture, victories, name, haunts, story } = layoutBestiary(area, BESTIARY.length);

  it('fits on the screen without parts that cover each other', () => {
    expect([detail, panel].every((part) => isInside(part, area))).toBe(true);
    expect(overlaps(detail, panel)).toBe(false);
    expect(cards.every((card) => isInside(card, panel))).toBe(true);
    expect([picture, victories, haunts, story].every((part) => isInside(part, detail))).toBe(true);
    for (const parts of [[...cards, done], [picture, victories, haunts, story, done]]) {
      parts.forEach((part, index) => {
        expect(parts.slice(index + 1).some((other) => overlaps(part, other))).toBe(false);
      });
    }
  });

  it('has cards and a button that a thumb hits', () => {
    expect(cards).toHaveLength(BESTIARY.length);
    expect(Math.min(...[...cards, done].flatMap(({ width, height }) => [width, height]))).toBeGreaterThanOrEqual(THUMB);
  });

  it('leads to everything with the arrow keys', () => {
    const reached = new Set(cards.slice(0, 1));
    for (const card of reached) {
      for (const direction of ['up', 'down', 'left', 'right'] as const) reached.add(nextArea(cards, card, direction));
    }
    expect(reached.size).toBe(cards.length);
  });

  it.each(BESTIARY)('has room for everything about $id', (card) => {
    const line = { ...name, width: widthOf(card.name), height: NAME_LINE };
    expect(isInside(line, detail)).toBe(true);
    expect([picture, victories, haunts, story, done].some((part) => overlaps(line, part))).toBe(false);
    const places = card.haunts.reduce((sum, haunt) => sum + 18 + widthOf(HAUNTS[haunt].name) + 5, -5);
    expect(places).toBeLessThanOrEqual(haunts.width);
    expect(haunts.height).toBe(HAUNT_LINE);
    const lines = 1 + Math.max(...layoutText(card.story, undefined, 0, story.width).map((glyph) => glyph.line));
    expect(lines * STORY_LINE).toBeLessThanOrEqual(story.height);
  });
});
