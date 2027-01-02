import { describe, expect, it } from 'vitest';
import type { SavedGame } from '../core/save';
import { BrowserSaves, openSlots } from './saves';

const game: SavedGame = {
  version: 3,
  world: 1,
  spot: { place: 'field', position: { x: 1, y: 2 }, facing: 'up' },
  score: 3,
  gear: { owned: ['sword', 'bow'], weapon: 'sword', item: 'bow' },
  wardrobe: { owned: ['pirate-hat', 'knight-top'], worn: { hat: 'pirate' } },
  containers: 2,
  trophies: ['golem'],
  bag: { apple: 1 },
  helped: ['emil'],
  deeds: ['dog'],
  places: { field: { coins: ['1,2'], opened: [], pulled: [], unlocked: [], taken: [], cleared: [] } },
};

function createStorage(): Storage {
  const items = new Map<string, string>();
  return {
    get length() {
      return items.size;
    },
    key: (index) => [...items.keys()][index] ?? null,
    getItem: (name) => items.get(name) ?? null,
    setItem: (name, value) => void items.set(name, value),
    removeItem: (name) => void items.delete(name),
    clear: () => {
      items.clear();
    },
  };
}

describe('Saves in the browser', () => {
  it('still reads a game from before there were costumes', () => {
    const old = { ...game, wardrobe: undefined };
    const storage = createStorage();
    storage.setItem('z4kids-save', JSON.stringify(old));
    expect(new BrowserSaves(() => storage).load()).toEqual(old);
  });

  it('still reads a game from before the heart containers', () => {
    const old = { ...game, containers: undefined };
    const storage = createStorage();
    storage.setItem('z4kids-save', JSON.stringify(old));
    expect(new BrowserSaves(() => storage).load()).toEqual(old);
  });

  it('returns what was saved until it is cleared', () => {
    const saves = new BrowserSaves(createStorage);
    expect(saves.load()).toBeUndefined();
    const storage = createStorage();
    const lasting = new BrowserSaves(() => storage);
    lasting.save(game);
    expect(lasting.load()).toEqual(game);
    lasting.clear();
    expect(lasting.load()).toBeUndefined();
  });

  it('has three slots that do not touch each other', () => {
    const storage = createStorage();
    const slots = openSlots(() => storage);
    expect(slots).toHaveLength(3);
    slots.forEach((slot, score) => {
      slot.save({ ...game, score });
    });
    slots[1]?.clear();
    expect(openSlots(() => storage).map((slot) => slot.load()?.score)).toEqual([0, undefined, 2]);
  });

  it('finds a game from before there were slots in the first one', () => {
    const storage = createStorage();
    storage.setItem('z4kids-save', JSON.stringify(game));
    expect(openSlots(() => storage).map((slot) => slot.load())).toEqual([game, undefined, undefined]);
  });

  it('keeps the rod, the collection, the basket and the map', () => {
    const storage = createStorage();
    const angler: SavedGame = { ...game, gear: { owned: ['sword', 'rod'], weapon: 'sword', item: 'rod' }, catches: ['carp'], basket: { carp: 2 }, charted: { field: ['.#'] } };
    new BrowserSaves(() => storage).save(angler);
    expect(new BrowserSaves(() => storage).load()).toEqual(angler);
  });

  it.each([
    ['broken text', '{"version":3,'],
    ['another version', JSON.stringify({ ...game, version: 99 })],
    ['unknown gear', JSON.stringify({ ...game, gear: { owned: ['spoon'], weapon: 'spoon' } })],
    ['gear nobody owns', JSON.stringify({ ...game, gear: { owned: ['sword'], weapon: 'sword', item: 'bow' } })],
    ['a bow in place of the sword', JSON.stringify({ ...game, gear: { owned: ['sword', 'bow'], weapon: 'bow' } })],
    ['a sword in place of the shield', JSON.stringify({ ...game, gear: { owned: ['sword'], weapon: 'sword', shield: 'sword' } })],
    ['a shield in place of the item', JSON.stringify({ ...game, gear: { owned: ['sword', 'wood'], weapon: 'sword', item: 'wood' } })],
    ['another last weapon than one of the own', JSON.stringify({ ...game, gear: { owned: ['sword'], weapon: 'sword', lastOneHanded: 'axe' } })],
    ['an unknown costume', JSON.stringify({ ...game, wardrobe: { owned: ['clown-hat'], worn: {} } })],
    ['a costume nobody owns', JSON.stringify({ ...game, wardrobe: { owned: ['pirate-hat'], worn: { hat: 'wizard' } } })],
    ['a costume at the wrong place', JSON.stringify({ ...game, wardrobe: { owned: ['pirate-hat'], worn: { shoes: 'pirate' } } })],
    ['a damaged collection', JSON.stringify({ ...game, catches: 'carp' })],
    ['damaged trophies', JSON.stringify({ ...game, trophies: 3 })],
    ['a damaged basket', JSON.stringify({ ...game, basket: { carp: -1 } })],
    ['a damaged map', JSON.stringify({ ...game, charted: { field: '##' } })],
    ['a missing part', JSON.stringify({ ...game, places: { field: {} } })],
  ])('treats %s like a missing game', (_, text) => {
    const storage = createStorage();
    new BrowserSaves(() => storage).save(game);
    storage.setItem(storage.key(0) ?? '', text);
    expect(new BrowserSaves(() => storage).load()).toBeUndefined();
  });

  it('keeps the game running without storage', () => {
    const saves = new BrowserSaves(() => {
      throw new Error('Access denied');
    });
    expect(() => {
      saves.save(game);
    }).not.toThrow();
    expect(saves.load()).toBeUndefined();
  });
});
