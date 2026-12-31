import { describe, expect, it } from 'vitest';
import { BattleMood } from './battle-mood';

describe('Battle mood', () => {
  it('starts at once and lingers', () => {
    const mood = new BattleMood(3);
    expect(mood.update(false, 1)).toBe(false);
    expect(mood.update(true, 0.1)).toBe(true);
    expect(mood.update(false, 2)).toBe(true);
    expect(mood.update(false, 1)).toBe(false);
  });

  it('continues when a monster spots the player again', () => {
    const mood = new BattleMood(3);
    mood.update(true, 0.1);
    mood.update(false, 2);
    mood.update(true, 0.1);
    expect(mood.update(false, 2)).toBe(true);
  });

  it('ends at a door', () => {
    const mood = new BattleMood(3);
    mood.update(true, 0.1);
    mood.reset();
    expect(mood.update(false, 0)).toBe(false);
  });
});
