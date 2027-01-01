import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import type { Ware } from './place';
import { createInitialState, step, type GameState } from './simulation';

const press = { moveX: 0, moveY: 0, use: 'weapon' } as const;
const hat: Ware = { piece: 'ranger-hat', price: 10, position: { x: 100, y: 63 } };
const config = createConfig({ field: createPlace({ wares: [hat] }) });
const start = createInitialState(config);
const buy = (state: GameState) => step(state, press, config, 1 / 60);

describe('Shop', () => {
  it('sells a piece that the hero wears at once', () => {
    const { state, events } = buy({ ...start, score: 12 });
    expect(state).toMatchObject({ score: 2, wardrobe: { owned: ['ranger-hat'], worn: { hat: 'ranger' } } });
    expect(events).toEqual([{ type: 'ware-bought', at: hat.position, piece: 'ranger-hat' }]);
  });

  it('accepts exactly the price', () => {
    expect(buy({ ...start, score: 10 }).state.score).toBe(0);
  });

  it('keeps coins and ware apart when there are not enough', () => {
    const { state, events } = buy({ ...start, score: 9 });
    expect(state).toMatchObject({ score: 9, wardrobe: { owned: [] } });
    expect(events).toEqual([{ type: 'ware-refused', at: hat.position, piece: 'ranger-hat' }]);
  });

  it('sells everything only once', () => {
    const { state } = buy({ ...start, score: 30 });
    const again = buy(state);
    expect(again.state.score).toBe(20);
    expect(again.events).toEqual([{ type: 'weapon-swung', weapon: 'sword' }]);
  });

  it('only serves someone who faces the ware', () => {
    const away = { ...start, score: 30, player: { ...start.player, facing: 'up' } as const };
    expect(buy(away).state.score).toBe(30);
  });
});
