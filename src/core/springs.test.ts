import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import { createInitialState, step } from './simulation';
import type { GameState } from './state';

const config = createConfig({ field: createPlace({ springs: [{ x: 100, y: 35 }] }) });

function rest(health: number, seconds: number, x = 100): GameState {
  const start = createInitialState(config);
  let state: GameState = { ...start, player: { ...start.player, x, health } };
  for (let i = 0; i < seconds * 60; i++) state = step(state, { moveX: 0, moveY: 0 }, config, 1 / 60).state;
  return state;
}

describe('Fountain', () => {
  it('gives back one half of a heart after the other', () => {
    expect(rest(2, 0.3).player.health).toBe(2);
    expect(rest(2, 1.1).player.health).toBe(4);
  });

  it('stops at full health', () => {
    expect(rest(5, 4).player.health).toBe(6);
  });

  it('only helps whoever is close', () => {
    expect(rest(2, 4, 150).player.health).toBe(2);
  });
});
