import { describe, expect, it } from 'vitest';
import { PEOPLE, personOf, type PersonId } from '../../content/people';
import { layoutText, MAX_LINES, TEXT_WIDTH, textOf } from './text-layout';

const ids = Object.keys(PEOPLE) as PersonId[];
const texts = ids.flatMap((id) =>
  (personOf(id).quest ? (['ask', 'thanks', 'after'] as const) : (['greet'] as const)).map((part) => ({
    id,
    part,
    glyphs: layoutText(textOf(id, part), id),
  })),
);

describe('Texte der Bewohner', () => {
  it.each(texts)('$id, $part: passt in den Rahmen', ({ glyphs }) => {
    expect(Math.max(...glyphs.map(({ line }) => line))).toBeLessThan(MAX_LINES);
    expect(Math.max(...glyphs.map(({ x, width }) => x + width))).toBeLessThanOrEqual(TEXT_WIDTH);
  });

  it.each(ids.filter((id) => personOf(id).quest))('%s: zeigt Wunsch und Belohnung als Bild', (id) => {
    const { quest } = personOf(id);
    const wishes = layoutText(textOf(id, 'ask'), id).filter(({ wish }) => wish !== undefined);
    expect(wishes).toHaveLength(quest?.amount ?? 0);
    expect(layoutText(textOf(id, 'thanks'), id).some(({ sheet }) => sheet === 'objects')).toBe(true);
  });

  it('meldet Zeichen, die in der Schrift fehlen', () => {
    expect(() => layoutText('5 €', 'ben')).toThrow('€');
  });

  it('kennt jeden Namen nur einmal', () => {
    const names = ids.map((id) => personOf(id).name);
    expect(new Set(names).size).toBe(names.length);
  });
});
