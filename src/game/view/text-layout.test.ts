import { describe, expect, it } from 'vitest';
import { PEOPLE, personOf, type PersonId } from '../../content/people';
import { DISCOVERY_TEXT, SPECIES } from '../../content/species';
import { STORY_LINES } from '../../content/story';
import { GEAR_ICONS } from '../../content/tilesets/z4kids';
import { layoutText, MAX_LINES, TEXT_WIDTH, textOf } from './text-layout';

const ids = Object.keys(PEOPLE) as PersonId[];
/** More coins than that take many hours of fishing. */
const FULL_BASKET = 999;
const texts = ids.flatMap((id) =>
  [
    ...(personOf(id).quest ? (['ask', 'thanks', 'after'] as const) : (['greet'] as const)),
    ...(personOf(id).trade ? (['sale', 'present'] as const) : []),
  ].map((part) => ({
    id,
    part,
    glyphs: layoutText(textOf(id, part), id, FULL_BASKET),
  })),
);

describe('Texts of the companion', () => {
  it.each(Object.entries(STORY_LINES))('%s: fits into the panel', (_, text) => {
    const glyphs = layoutText(text);
    expect(Math.max(...glyphs.map(({ line }) => line))).toBeLessThan(MAX_LINES);
    expect(Math.max(...glyphs.map(({ x, width }) => x + width))).toBeLessThanOrEqual(TEXT_WIDTH);
  });
});

describe('Villager texts', () => {
  it.each(texts)('$id, $part: fits into the panel', ({ glyphs }) => {
    expect(Math.max(...glyphs.map(({ line }) => line))).toBeLessThan(MAX_LINES);
    expect(Math.max(...glyphs.map(({ x, width }) => x + width))).toBeLessThanOrEqual(TEXT_WIDTH);
  });

  it.each(ids.filter((id) => personOf(id).quest))('%s: shows wish and reward as pictures', (id) => {
    const { quest } = personOf(id);
    const wishes = layoutText(textOf(id, 'ask'), id).filter(({ wish }) => wish !== undefined);
    expect(wishes).toHaveLength(quest?.amount ?? 0);
    const reward = quest?.reward;
    const sheet = reward?.kind === 'gear' ? GEAR_ICONS[reward.gear].sheet : reward?.kind === 'costume' ? 'costumes' : 'objects';
    expect(layoutText(textOf(id, 'thanks'), id).some((glyph) => glyph.sheet === sheet)).toBe(true);
  });

  it.each(ids.filter((id) => personOf(id).trade))('%s: shows price and present as pictures', (id) => {
    const count = (coins: number): number => layoutText(textOf(id, 'sale'), id, coins).filter(({ sheet }) => sheet === 'objects').length;
    // Every digit and the coin behind them
    expect([count(7), count(42)]).toEqual([2, 3]);
    expect(layoutText(textOf(id, 'present'), id).some(({ sheet }) => sheet === 'objects')).toBe(true);
  });

  it.each(SPECIES)('$id: the font has every letter of its name', ({ name }) => {
    expect(Math.max(...layoutText(name).map(({ line }) => line))).toBe(0);
  });

  it('tells about a new catch within the panel', () => {
    const glyphs = layoutText(DISCOVERY_TEXT, undefined, FULL_BASKET);
    expect(Math.max(...glyphs.map(({ line }) => line))).toBeLessThan(MAX_LINES);
    expect(glyphs.some(({ sheet }) => sheet === 'gear')).toBe(true);
  });

  it('reports characters missing from the font', () => {
    expect(() => layoutText('5 €', 'ben')).toThrow('€');
  });

  it('uses every name only once', () => {
    const names = ids.map((id) => personOf(id).name);
    expect(new Set(names).size).toBe(names.length);
  });
});
