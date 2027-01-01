import { describe, expect, it } from 'vitest';
import { createInitialState, step } from '../core/simulation';
import { BALANCING } from './balancing';
import { TITLE_SPOT } from './title';
import { PLACES } from './world';

const config = { ...BALANCING, places: PLACES, start: TITLE_SPOT };

describe('Background of the title', () => {
  it('has the hero on free ground', () => {
    const { place: id, position } = TITLE_SPOT;
    const place = PLACES[id];
    expect(place?.solid[Math.floor(position.y / 16)]?.[Math.floor(position.x / 16)]).toBe(false);
  });

  it('stays peaceful for as long as nobody presses anything', () => {
    let state = createInitialState(config);
    for (let second = 0; second < 20; second++) {
      for (let count = 0; count < 60; count++) state = step(state, { moveX: 0, moveY: 0 }, config, 1 / 60).state;
      expect(state.talk).toBeUndefined();
      expect(state.player).toMatchObject({ ...TITLE_SPOT.position, health: config.combat.maxHealth });
    }
  });
});
