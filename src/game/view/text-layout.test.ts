import { describe, expect, it } from 'vitest';
import { PEOPLE, personOf, type PersonId } from '../../content/people';
import { STORY_LINES } from '../../content/story';
import { layoutText, MAX_LINES, TEXT_WIDTH, textOf } from './text-layout';

const ids = Object.keys(PEOPLE) as PersonId[];
const texts = ids.flatMap((id) =>
  (personOf(id).quest ? (['ask', 'thanks', 'after'] as const) : (['greet'] as const)).map((part) => ({
    id,
    part,
    glyphs: layoutText(textOf(id, part), id),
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
    expect(layoutText(textOf(id, 'thanks'), id).some(({ sheet }) => sheet === (quest?.reward.kind === 'costume' ? 'costumes' : 'objects'))).toBe(true);
  });

  it('reports characters missing from the font', () => {
    expect(() => layoutText('5 €', 'ben')).toThrow('€');
  });

  it('uses every name only once', () => {
    const names = ids.map((id) => personOf(id).name);
    expect(new Set(names).size).toBe(names.length);
  });
});
