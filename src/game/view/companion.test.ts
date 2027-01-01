import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from '../../core/fixtures';
import type { Point } from '../../core/place';
import { createInitialState, type GameState } from '../../core/simulation';
import { isAskingForHelp, PERCH, perchOf } from './companion';

const initial = createInitialState(createConfig({ field: createPlace() }));
const { x, y } = initial.player;

/** The hero with the net, and insects at these distances. */
function among(...offsets: readonly Point[]): GameState {
  const species = { id: 'bug', rarity: 'rare', collection: 'insects' } as const;
  const insects = offsets.map((offset, id) => ({
    id, species, scene: 0, x: x + offset.x, y: y + offset.y, facing: 'left', phase: 'rest', remaining: 9,
  }) as const);
  return { ...initial, gear: { owned: ['sword', 'net'], weapon: 'sword', item: 'net' }, swarm: { scene: 0, size: 4, arrival: 9, insects } };
}

describe('Perch of the companion', () => {
  it('is on the right, unless an insect is there', () => {
    expect(perchOf(among())).toEqual(PERCH);
    expect(perchOf(among({ x: -25, y: 0 }))).toEqual(PERCH);
    expect(perchOf(among({ x: 25, y: 0 })).x).toBeLessThan(0);
  });

  it('is above the head with insects on both sides', () => {
    expect(perchOf(among({ x: 25, y: 0 }, { x: -25, y: 0 }))).toMatchObject({ x: 0 });
  });

  it('only minds insects while the net is at hand', () => {
    const state = among({ x: 25, y: 0 });
    expect(perchOf({ ...state, gear: { ...state.gear, item: 'bow' } })).toEqual(PERCH);
  });

  it('keeps clear of an insect anywhere within reach of the net', () => {
    for (let dx = -30; dx <= 30; dx += 2) {
      for (let dy = -30; dy <= 30; dy += 2) {
        // On the ground and in flight.
        for (const height of [3, 11]) {
          const perch = perchOf(among({ x: dx, y: dy }));
          expect(Math.hypot(dx - perch.x, dy - height - perch.y), `${String(dx)},${String(dy)}`).toBeGreaterThan(12);
        }
      }
    }
  });
});

describe('Standing still', () => {
  it('asks for help', () => {
    expect(isAskingForHelp(among())).toBe(true);
    expect(isAskingForHelp(among({ x: 100, y: 0 }))).toBe(true);
    expect(isAskingForHelp({ ...among(), player: { ...initial.player, moving: true } })).toBe(false);
  });

  it('is part of catching insects while the net is at hand', () => {
    const state = among({ x: 50, y: 0 });
    expect(isAskingForHelp(state)).toBe(false);
    expect(isAskingForHelp({ ...state, gear: { ...state.gear, item: 'bow' } })).toBe(true);
  });
});
