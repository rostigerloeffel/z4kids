import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import { receive } from './puzzle';
import { createInitialState } from './simulation';
import { changeCostume, hasChoice, COSTUME_PIECES, isCostumePiece, isWearing, partsOf, PLAIN } from './wardrobe';

const start = createInitialState(createConfig({ field: createPlace() }));
const hat = receive(start, { kind: 'costume', piece: 'pirate-hat' });

describe('Wardrobe', () => {
  it('is empty at the start', () => {
    expect(start.wardrobe).toEqual(PLAIN);
  });

  it('has a hat, a top and trousers of every costume', () => {
    expect(COSTUME_PIECES).toHaveLength(12);
    expect(partsOf('wizard-trousers')).toEqual({ kind: 'wizard', slot: 'trousers' });
  });

  it('puts on a new piece right away', () => {
    expect(hat.wardrobe).toEqual({ owned: ['pirate-hat'], worn: { hat: 'pirate' } });
  });

  it('holds every piece only once', () => {
    expect(receive(hat, { kind: 'costume', piece: 'pirate-hat' }).wardrobe).toEqual(hat.wardrobe);
  });

  it('combines pieces of different costumes', () => {
    const mixed = receive(hat, { kind: 'costume', piece: 'knight-top' });
    expect(mixed.wardrobe.worn).toEqual({ hat: 'pirate', top: 'knight' });
  });

  it('replaces only the piece at the same place', () => {
    const both = receive(receive(hat, { kind: 'costume', piece: 'knight-top' }), { kind: 'costume', piece: 'wizard-hat' });
    expect(both.wardrobe.worn).toEqual({ hat: 'wizard', top: 'knight' });
    const { state, events } = changeCostume(both, 'pirate-hat');
    expect(state.wardrobe.worn).toEqual({ hat: 'pirate', top: 'knight' });
    expect(events).toEqual([{ type: 'costume-changed', piece: 'pirate-hat', isWorn: true }]);
  });

  it('gives back the own clothes when a worn piece is chosen again', () => {
    const { state, events } = changeCostume(hat, 'pirate-hat');
    expect(state.wardrobe).toEqual({ owned: ['pirate-hat'], worn: {} });
    expect(isWearing(state.wardrobe, 'pirate-hat')).toBe(false);
    expect(events).toEqual([{ type: 'costume-changed', piece: 'pirate-hat', isWorn: false }]);
  });

  it('ignores a piece that is still missing', () => {
    expect(changeCostume(hat, 'knight-hat')).toEqual({ state: hat, events: [] });
  });

  it('gives something to choose from', () => {
    expect([start, hat].map(hasChoice)).toEqual([false, true]);
  });

  it('tells pieces from anything else', () => {
    expect(['ranger-top', 'ranger-shoes', 'bow', undefined].map(isCostumePiece)).toEqual([true, false, false, false]);
  });
});
