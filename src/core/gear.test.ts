import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import { equip, own, swapItem } from './gear';
import { createInitialState, type Gear, type GameState } from './simulation';

const initial = createInitialState(createConfig({ field: createPlace({}) }, { x: 45, y: 45 }));
const withGear = (gear: Gear): GameState => ({ ...initial, gear });
const sword: Gear = { owned: ['sword'], weapon: 'sword' };

describe('Gear', () => {
  it('is at hand as soon as it is found', () => {
    const gear = own(own(sword, 'bow'), 'fire');
    expect(gear).toEqual({ owned: ['sword', 'bow', 'fire'], weapon: 'sword', item: 'fire', previousItem: 'bow' });
  });

  it('is listed once even if it is found twice', () => {
    expect(own(own(sword, 'bow'), 'bow').owned).toEqual(['sword', 'bow']);
  });

  it('swaps between the last two items, never through all of them', () => {
    const start = withGear(own(own(own(sword, 'bow'), 'fire'), 'ice'));
    const once = swapItem(start);
    expect(once.state.gear.item).toBe('fire');
    expect(once.events).toEqual([{ type: 'gear-equipped', kind: 'fire' }]);
    expect(swapItem(once.state).state.gear.item).toBe('ice');
  });

  it('does not swap a single item', () => {
    const start = withGear(own(sword, 'bow'));
    expect(swapItem(start)).toEqual({ state: start, events: [] });
  });

  it('is chosen from the inventory, the item before stays one press away', () => {
    const start = withGear(own(own(own(sword, 'bow'), 'fire'), 'ice'));
    const { gear } = equip(start, 'bow').state;
    expect(gear).toMatchObject({ item: 'bow', previousItem: 'ice' });
  });

  it('cannot be chosen before it is found, and choosing it again changes nothing', () => {
    const start = withGear(own(sword, 'bow'));
    expect(equip(start, 'fire')).toEqual({ state: start, events: [] });
    expect(equip(start, 'bow')).toEqual({ state: start, events: [] });
    expect(equip(start, 'sword')).toEqual({ state: start, events: [] });
  });
});
