import { describe, expect, it } from 'vitest';
import { BALANCING } from '../../content/balancing';
import type { MonsterKind } from '../../core/place';
import { figureDepth, monsterDepth } from './depth';

const TILE = 16;
/** Lower edge of a bush in the row from 0 to 16, which is its depth. */
const BUSH = TILE;

const kinds = Object.keys(BALANCING.combat.monsters) as MonsterKind[];

describe.each(kinds)('Depth of the %s', (kind) => {
  const { size } = BALANCING.combat.monsters[kind];

  it('puts it in front of a bush when its feet are further down', () => {
    expect(monsterDepth(kind, BUSH - size / 2 + 1)).toBeGreaterThan(BUSH);
  });

  it('puts it behind a bush when it stands above', () => {
    expect(monsterDepth(kind, -size / 2)).toBeLessThan(BUSH);
  });

  it('compares its feet with those of the hero', () => {
    const feet = 100;
    const hero = figureDepth(feet - BALANCING.playerSize / 2);
    expect(monsterDepth(kind, feet - size / 2)).toBe(hero);
  });
});
