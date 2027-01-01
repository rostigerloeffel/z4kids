import { describe, expect, it } from 'vitest';
import { OVERWORLD_TERRAIN } from '../tilesets/armm1998/terrain';
import { Terrain } from './terrain';

const rule = (base: string, other: string): (typeof OVERWORLD_TERRAIN.transitions)[number] | undefined =>
  OVERWORLD_TERRAIN.transitions.find((transition) => transition.base === base && transition.other === other);

/** One ground per row, from north to south. */
function striped(grounds: string): Terrain {
  const terrain = new Terrain(3, grounds.length, '.');
  for (let row = 0; row < grounds.length; row++) {
    terrain.fill({ column: 0, row, columns: 3, rows: 1 }, grounds.charAt(row));
  }
  return terrain;
}

describe('Grounds', () => {
  it.each(['.p', '.s', '.~', '.d', 'sp', 's~'])('fade into each other: %s', (pair) => {
    const [base = '', other = ''] = pair;
    const [ground] = striped(base + base + other).layers(OVERWORLD_TERRAIN);
    expect(rule(base, other)).toBeDefined();
    expect(ground?.[1]?.[1]).toBe(rule(base, other)?.frames.edge.s);
  });

  it.each([
    ['path, grass and sand', 'p.s'],
    ['water, grass and path', '~.p'],
    ['path, sand and water', 'ps~'],
  ])('show both edges where %s meet', (_, grounds) => {
    const [north = '', base = '', south = ''] = grounds;
    const [ground, overlay] = striped(grounds).layers(OVERWORLD_TERRAIN);
    expect(ground?.[1]?.[1]).toBe(rule(base, south)?.frames.edge.s);
    expect(overlay?.[1]?.[1]).toBe(rule(base, north)?.overlay?.edge.n);
    expect(overlay?.[1]?.[1]).toBeGreaterThan(0);
  });

  it.each(['.', 'p', 'd'])('carry cobbles and streets on a layer of their own: %s', (base) => {
    for (const [index, laid] of (OVERWORLD_TERRAIN.laid ?? []).entries()) {
      const [ground, , stones] = striped(`${base}${base}${laid.symbol}`).layers(OVERWORLD_TERRAIN);
      expect(ground?.[1]?.[1]).toBe(striped(base.repeat(3)).layers(OVERWORLD_TERRAIN)[0]?.[1]?.[1]);
      const part = (row: number): (typeof laid.parts)[number][number] | undefined => {
        const line = laid.parts[row % laid.parts.length] ?? [];
        return line[1 % line.length];
      };
      expect([index, stones?.[0]?.[1], stones?.[1]?.[1], stones?.[2]?.[1]]).toEqual([index, -1, part(1)?.frames.edge.s, part(2)?.full]);
    }
  });

  it('fill a strip between two streets that is too narrow for both edges', () => {
    const terrain = striped('.c.c.');
    terrain.smooth(OVERWORLD_TERRAIN);
    expect(terrain.at(1, 2)).toBe('c');
  });
});
