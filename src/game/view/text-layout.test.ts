import { describe, expect, it } from 'vitest';
import { BALANCING } from '../../content/balancing';
import { INSECT_DISCOVERY_TEXT, INSECTS } from '../../content/insects';
import { PEOPLE, personOf, type PersonId } from '../../content/people';
import { DISCOVERY_TEXT, SPECIES } from '../../content/species';
import { STORY_LINES } from '../../content/story';
import { GEAR_ICONS } from '../../content/tilesets/z4kids';
import { layoutText, MAX_LINES, TEXT_WIDTH, textOf } from './text-layout';

const tips = Object.entries(BALANCING.combat.monsters).flatMap(([kind, { phases = [] }]) =>
  phases.flatMap((phase, index) => (phase.tips ?? []).map((text, level) => ({ name: `${kind} ${String(index)} ${String(level)}`, text }))),
);
const ids = Object.keys(PEOPLE) as PersonId[];
/** More coins than that take many hours of fishing. */
const FULL_BASKET = 999;
const always = (): boolean => true;
const never = (): boolean => false;
const texts = ids.flatMap((id) => {
  const { quest, trade, earlier, encounters = [] } = personOf(id);
  const parts = [
    ...(quest ? (['ask', 'thanks', 'after'] as const) : (['greet'] as const)),
    ...(trade ? (['sale', 'present'] as const) : []),
  ];
  const said = [
    ...parts.map((part) => ({ part, text: textOf(id, { part }, always) })),
    ...(earlier ? [{ part: 'earlier', text: textOf(id, { part: 'greet' }, never) }] : []),
    ...encounters.flatMap(({ deed, texts: pages }) =>
      pages.map((_, page) => ({ part: `${deed} ${String(page)}`, text: textOf(id, { part: 'deed', deed, page }, always) })),
    ),
  ];
  return said.map(({ part, text }) => ({ id, part, text, glyphs: layoutText(text, id, FULL_BASKET) }));
});

describe('Texts of the companion', () => {
  it.each([...Object.entries(STORY_LINES), ...tips.map(({ name, text }) => [name, text] as const)])('%s: fits into the panel', (_, text) => {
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
    const wishes = layoutText(textOf(id, { part: 'ask' }, always), id).filter(({ wish }) => wish !== undefined);
    expect(wishes).toHaveLength(quest?.amount ?? 0);
    const reward = quest?.reward;
    const sheet = reward?.kind === 'gear' ? GEAR_ICONS[reward.gear].sheet : reward?.kind === 'costume' ? 'costumes' : 'objects';
    expect(layoutText(textOf(id, { part: 'thanks' }, always), id).some((glyph) => glyph.sheet === sheet)).toBe(true);
  });

  it.each(ids.filter((id) => personOf(id).trade))('%s: shows price and present as pictures', (id) => {
    const count = (coins: number): number => layoutText(textOf(id, { part: 'sale' }, always), id, coins).filter(({ sheet }) => sheet === 'objects').length;
    // Every digit and the coin behind them
    expect([count(7), count(42)]).toEqual([2, 3]);
    expect(layoutText(textOf(id, { part: 'present' }, always), id).some(({ sheet }) => sheet === 'objects')).toBe(true);
  });

  it.each([...SPECIES, ...INSECTS])('$id: the font has every letter of its name', ({ name }) => {
    expect(Math.max(...layoutText(name).map(({ line }) => line))).toBe(0);
  });

  it.each([DISCOVERY_TEXT, INSECT_DISCOVERY_TEXT])('tells about a new catch within the panel: %s', (text) => {
    const glyphs = layoutText(text, undefined, FULL_BASKET);
    expect(Math.max(...glyphs.map(({ line }) => line))).toBeLessThan(MAX_LINES);
    expect(glyphs.some(({ sheet }) => sheet === 'gear')).toBe(true);
  });

  it('change with the story', () => {
    expect(textOf('theo', { part: 'greet' }, never)).not.toBe(textOf('theo', { part: 'greet' }, always));
  });

  it('never say the same twice', () => {
    expect(new Set(texts.map(({ text }) => text)).size).toBe(texts.length);
  });

  it('reports characters missing from the font', () => {
    expect(() => layoutText('5 €', 'ben')).toThrow('€');
  });

  it('uses every name only once', () => {
    const names = ids.map((id) => personOf(id).name);
    expect(new Set(names).size).toBe(names.length);
  });
});
