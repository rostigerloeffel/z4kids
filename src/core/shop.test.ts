import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import type { Ware } from './place';
import { createInitialState, step, type GameState } from './simulation';

const press = { moveX: 0, moveY: 0, use: 'weapon' } as const;
const hat: Ware = { content: { kind: 'costume', piece: 'ranger-hat' }, price: 10, position: { x: 100, y: 63 } };
const config = createConfig({ field: createPlace({ wares: [hat] }) });
const start = createInitialState(config);
const buy = (state: GameState) => step(state, press, config, 1 / 60);

/** Nothing but this ware, where the hat lies otherwise. */
function shopOf(ware: Omit<Ware, 'position'>) {
  const only = createConfig({ field: createPlace({ wares: [{ ...ware, position: hat.position }] }) });
  return { empty: createInitialState(only), purchase: (state: GameState) => step(state, press, only, 1 / 60) };
}

describe('Shop', () => {
  it('sells a piece that the hero wears at once', () => {
    const { state, events } = buy({ ...start, score: 12 });
    expect(state).toMatchObject({ score: 2, wardrobe: { owned: ['ranger-hat'], worn: { hat: 'ranger' } } });
    expect(events).toEqual([{ type: 'ware-bought', at: hat.position, content: hat.content }]);
  });

  it('accepts exactly the price', () => {
    expect(buy({ ...start, score: 10 }).state.score).toBe(0);
  });

  it('keeps coins and ware apart when there are not enough', () => {
    const { state, events } = buy({ ...start, score: 9 });
    expect(state).toMatchObject({ score: 9, wardrobe: { owned: [] } });
    expect(events).toEqual([{ type: 'ware-refused', at: hat.position }]);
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

describe('Heart containers', () => {
  const { empty, purchase } = shopOf({ content: { kind: 'container' }, price: 40, restock: { raise: 20, limit: 2 } });
  const hurt: GameState = { ...empty, score: 200, player: { ...empty.player, health: 1 } };

  it('add a heart and heal completely', () => {
    expect(hurt.player.maxHealth).toBe(6);
    expect(purchase(hurt).state).toMatchObject({ score: 160, containers: 1, player: { maxHealth: 8, health: 8 } });
  });

  it('come back dearer until the limit is reached', () => {
    const second = purchase(purchase(hurt).state).state;
    expect(second).toMatchObject({ score: 100, containers: 2, player: { maxHealth: 10 } });
    expect(purchase(second).state).toMatchObject({ score: 100, containers: 2 });
  });

  it('are refused at the price of the first one', () => {
    const { state, events } = purchase({ ...hurt, score: 40, containers: 1 });
    expect(state).toMatchObject({ score: 40, containers: 1 });
    expect(events).toEqual([{ type: 'ware-refused', at: hat.position }]);
  });
});

describe('Gear for sale', () => {
  it('sells the long sword once', () => {
    const { empty, purchase } = shopOf({ content: { kind: 'gear', gear: 'longsword' }, price: 100 });
    const { state } = purchase({ ...empty, score: 250 });
    expect(state).toMatchObject({ score: 150, gear: { owned: ['sword', 'longsword'], weapon: 'longsword' } });
    expect(purchase(state).state.score).toBe(150);
  });

  it('sells a wooden shield only to somebody without any shield', () => {
    const { empty, purchase } = shopOf({ content: { kind: 'gear', gear: 'wood' }, price: 15 });
    const { state } = purchase({ ...empty, score: 50 });
    expect(state).toMatchObject({ score: 35, gear: { shield: 'wood' } });
    expect(purchase(state).state.score).toBe(35);
    // Burnt meanwhile, or something better found.
    expect(purchase({ ...empty, score: 35 }).state.score).toBe(20);
    expect(purchase({ ...empty, score: 35, gear: { ...empty.gear, owned: ['sword', 'metal'] } }).state.score).toBe(35);
  });
});
