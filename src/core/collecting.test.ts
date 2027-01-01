import { describe, expect, it } from 'vitest';
import { allSpecies, isBuying, pickSpecies, speciesAt } from './collecting';
import { createConfig, createPlace } from './fixtures';
import type { InsectSpecies, Species, Villager } from './place';
import { createInitialState, step, type GameEvent, type GameState } from './simulation';

const STEP = 1 / 60;
const carp: Species = { id: 'carp', rarity: 'common' };
const perch: Species = { id: 'perch', rarity: 'common' };
const pike: Species = { id: 'pike', rarity: 'rare' };
const buyer: Villager = { id: 'ole', position: { x: 100, y: 63 }, trade: { deed: 'all-caught', present: { kind: 'coins', amount: 30 } } };

const setup = (villager: Villager = buyer) => {
  const places = {
    field: createPlace({ catches: [[carp, perch]], villagers: [villager] }),
    cave: createPlace({ catches: [[perch, pike]] }),
  };
  const config = createConfig(places);
  const press = (state: GameState): { state: GameState; events: GameEvent[] } => {
    const first = step(state, { moveX: 0, moveY: 0, use: 'weapon' }, config, STEP);
    let current = first.state;
    // Long enough until the text can be dismissed.
    for (let i = 0; i < 20; i++) current = step(current, { moveX: 0, moveY: 0 }, config, STEP).state;
    return { state: current, events: [...first.events] };
  };
  return { config, places, press, start: createInitialState(config) };
};

describe('Collection', () => {
  it('lists every species once, no matter how many places it lives in', () => {
    expect(allSpecies(setup().places)).toEqual([carp, perch, pike]);
  });

  const countOf = (caught: readonly string[]) => {
    const { config, start } = setup();
    const counts: Record<string, number> = {};
    let seed = 1;
    for (let i = 0; i < 2000; i++) {
      const picked = pickSpecies({ ...start, seed, catches: caught }, [carp, perch, pike], config.collecting);
      seed = picked.seed;
      const id = picked.species?.id ?? 'nobody';
      counts[id] = (counts[id] ?? 0) + 1;
    }
    return counts;
  };

  it('brings rare species less often, but everybody comes', () => {
    const { carp: common = 0, pike: rare = 0, nobody } = countOf([]);
    expect(rare).toBeGreaterThan(100);
    expect(common).toBeGreaterThan(2 * rare);
    expect(nobody).toBeUndefined();
  });

  it('brings what is still missing more often', () => {
    const { carp: known = 0, perch: missing = 0 } = countOf(['carp']);
    expect(missing).toBeGreaterThan(1.5 * known);
  });
});

describe('Ponds', () => {
  const pond = { area: { x: 0, y: 0, width: 50, height: 50 }, species: [pike] };
  const place = createPlace({ catches: [[carp]], ponds: [pond] });

  it('have inhabitants of their own', () => {
    expect(speciesAt(place, 0, { x: 25, y: 25 })).toEqual([pike]);
    expect(speciesAt(place, 0, { x: 75, y: 25 })).toEqual([carp]);
  });

  it('count for the collection', () => {
    expect(allSpecies({ field: place })).toEqual([carp, pike]);
  });
});

describe('Selling', () => {
  it('is offered as long as there is something to get for it', () => {
    const { config, start } = setup();
    const trade = { deed: 'all-caught', present: { kind: 'coins', amount: 30 } } as const;
    const all = ['pike', 'carp', 'perch'];
    expect(isBuying(start, trade, config)).toBe(false);
    expect(isBuying({ ...start, basket: { carp: 1 } }, trade, config)).toBe(true);
    expect(isBuying({ ...start, basket: { carp: 0 } }, trade, config)).toBe(false);
    expect(isBuying({ ...start, catches: all }, trade, config)).toBe(true);
    expect(isBuying({ ...start, catches: all, deeds: ['all-caught'] }, trade, config)).toBe(false);
  });

  it('pays the whole basket exactly once and keeps the collection', () => {
    const { press, start } = setup();
    const sold = press({ ...start, catches: ['carp', 'pike'], basket: { carp: 2, pike: 1 } });
    expect(sold.events).toEqual([
      { type: 'basket-sold', at: buyer.position, coins: 7 },
      { type: 'talk-started', part: 'sale' },
    ]);
    expect(sold.state).toMatchObject({ score: 7, catches: ['carp', 'pike'], talk: { part: 'sale', coins: 7 } });
    expect(sold.state.basket).toEqual({});
    const closed = press(sold.state).state;
    expect(closed.talk).toBeUndefined();
    expect(press(closed).state).toMatchObject({ score: 7, talk: { part: 'greet' } });
  });

  it('happens only with somebody who buys', () => {
    const { press, start } = setup({ id: 'ben', position: buyer.position });
    expect(press({ ...start, basket: { carp: 1 } }).state).toMatchObject({ score: 0, basket: { carp: 1 }, talk: { part: 'greet' } });
  });

  it('comes before the request of the same villager and does not swallow it', () => {
    const { press, start } = setup({ ...buyer, quest: { kind: 'shell', amount: 1, reward: { kind: 'gear', gear: 'rod' } } });
    const sold = press({ ...start, basket: { carp: 1 }, bag: { shell: 1 } });
    expect(sold.state.talk).toMatchObject({ part: 'sale' });
    const asked = press(press(sold.state).state);
    expect(asked.state.talk).toMatchObject({ part: 'ask' });
    expect(press(asked.state).state.gear).toMatchObject({ owned: ['sword', 'rod'], item: 'rod' });
  });

  it('waits while the buyer is made of stone', () => {
    const { press, start } = setup({ ...buyer, stone: { until: { by: 'deed', deed: 'peace' } } });
    expect(press({ ...start, basket: { carp: 1 } }).state).toMatchObject({ basket: { carp: 1 }, talk: { part: 'stone' } });
  });

  it('is followed by one present for the complete collection', () => {
    const { press, start } = setup();
    const sold = press({ ...start, catches: ['pike', 'carp', 'perch'], basket: { perch: 1 } });
    const thanked = press(sold.state);
    expect(thanked.events).toEqual([
      { type: 'collection-rewarded', at: buyer.position, reward: { kind: 'coins', amount: 30 } },
      { type: 'talk-started', part: 'present' },
    ]);
    expect(thanked.state).toMatchObject({ score: 31, deeds: ['all-caught'] });
    const again = press(press(thanked.state).state).state;
    expect(again).toMatchObject({ score: 31, talk: { part: 'greet' } });
  });

  it('is not needed for the present', () => {
    const { press, start } = setup();
    expect(press({ ...start, catches: ['pike', 'carp', 'perch'] }).state.talk).toMatchObject({ part: 'present' });
    expect(press({ ...start, catches: ['pike', 'carp'] }).state.talk).toMatchObject({ part: 'greet' });
  });
});

describe('Catches as goods', () => {
  const trout: Species = { id: 'trout', rarity: 'common', goods: 'fish' };
  const salmon: Species = { id: 'salmon', rarity: 'rare', goods: 'fish' };
  const hungry: Villager = { id: 'nils', position: buyer.position, quest: { kind: 'fish', amount: 1, reward: { kind: 'coins', amount: 5 } } };
  const ask = (has: Partial<GameState>) => {
    const config = createConfig({ field: createPlace({ catches: [[salmon, carp, trout]], villagers: [hungry] }) });
    let state: GameState = { ...createInitialState(config), ...has };
    for (let i = 0; i < 60; i++) state = step(state, { moveX: 0, moveY: 0, ...(i % 30 === 0 && { use: 'weapon' as const }) }, config, STEP).state;
    return state;
  };

  it('are taken by whoever asks for a fish, the most common one', () => {
    expect(ask({ basket: { salmon: 1, trout: 2 } })).toMatchObject({ score: 5, basket: { salmon: 1, trout: 1 }, helped: ['nils'] });
  });

  it('stay in the basket when the bag has the goods', () => {
    expect(ask({ bag: { fish: 1 }, basket: { trout: 1 } })).toMatchObject({ bag: { fish: 0 }, basket: { trout: 1 }, helped: ['nils'] });
  });

  it('do not help when they are something else', () => {
    expect(ask({ basket: { carp: 3 } })).toMatchObject({ score: 0, basket: { carp: 3 }, helped: [] });
  });
});

describe('Two collections', () => {
  const beetle: InsectSpecies = { id: 'beetle', rarity: 'uncommon', collection: 'insects' };
  const moth: InsectSpecies = { id: 'moth', rarity: 'common', collection: 'insects' };
  const ida: Villager = {
    id: 'ida', position: buyer.position, trade: { collection: 'insects', deed: 'all-netted', present: { kind: 'coins', amount: 40 } },
  };
  const visit = (villager: Villager, has: Partial<GameState>) => {
    const config = createConfig({ field: createPlace({ catches: [[carp, pike]], insects: [[beetle, moth]], villagers: [villager] }) });
    const parts: string[] = [];
    let state: GameState = { ...createInitialState(config), ...has };
    for (let i = 0; i < 200; i++) {
      const result = step(state, { moveX: 0, moveY: 0, ...(i % 40 === 0 && { use: 'weapon' as const }) }, config, STEP);
      state = result.state;
      parts.push(...result.events.flatMap((event) => (event.type === 'talk-started' ? [event.part] : [])));
    }
    return { state, parts, config };
  };
  const mixed = { carp: 2, pike: 1, beetle: 1, moth: 3 };

  it('have a buyer each, who leaves the rest in the basket', () => {
    expect(visit(buyer, { basket: mixed }).state).toMatchObject({ score: 7, basket: { beetle: 1, moth: 3 } });
    expect(visit(ida, { basket: mixed }).state).toMatchObject({ score: 5, basket: { carp: 2, pike: 1 } });
    expect(visit(buyer, { basket: { moth: 1 } }).parts).not.toContain('sale');
    expect(visit(ida, { basket: { carp: 1 } }).parts).not.toContain('sale');
  });

  it('are complete without each other, and each is thanked for once', () => {
    const fish = visit(buyer, { catches: ['carp', 'pike'] });
    expect(fish.parts.filter((part) => part === 'present')).toHaveLength(1);
    expect(fish.state).toMatchObject({ score: 30, deeds: ['all-caught'] });
    expect(visit(ida, { catches: ['carp', 'pike'] }).parts).not.toContain('present');
    const insects = visit(ida, { catches: ['moth', 'beetle'] });
    expect(insects.parts.filter((part) => part === 'present')).toHaveLength(1);
    expect(insects.state).toMatchObject({ score: 40, deeds: ['all-netted'] });
    expect(visit(buyer, { catches: ['moth', 'beetle'] }).parts).not.toContain('present');
  });

  it('are announced by the right buyer only', () => {
    const { state, config } = visit(buyer, {});
    const isOffering = ({ trade }: Villager, has: Partial<GameState>): boolean => trade !== undefined && isBuying({ ...state, ...has }, trade, config);
    expect(isOffering(buyer, { basket: { moth: 1 } })).toBe(false);
    expect(isOffering(ida, { basket: { moth: 1 } })).toBe(true);
    expect(isOffering(ida, { catches: ['carp', 'pike'] })).toBe(false);
  });

  it('leave species the world has forgotten to the buyer of the fish', () => {
    expect(visit(ida, { basket: { eel: 1 } }).state.basket).toEqual({ eel: 1 });
    expect(visit(buyer, { basket: { eel: 1 } }).state).toMatchObject({ score: 1, basket: {} });
  });
});
