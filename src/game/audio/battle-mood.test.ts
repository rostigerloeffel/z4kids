import { describe, expect, it } from 'vitest';
import { BattleMood } from './battle-mood';

describe('Kampfstimmung', () => {
  it('beginnt sofort und klingt nach', () => {
    const mood = new BattleMood(3);
    expect(mood.update(false, 1)).toBe(false);
    expect(mood.update(true, 0.1)).toBe(true);
    expect(mood.update(false, 2)).toBe(true);
    expect(mood.update(false, 1)).toBe(false);
  });

  it('hält an, wenn ein Monster die Figur wieder entdeckt', () => {
    const mood = new BattleMood(3);
    mood.update(true, 0.1);
    mood.update(false, 2);
    mood.update(true, 0.1);
    expect(mood.update(false, 2)).toBe(true);
  });

  it('endet an einer Tür', () => {
    const mood = new BattleMood(3);
    mood.update(true, 0.1);
    mood.reset();
    expect(mood.update(false, 0)).toBe(false);
  });
});
