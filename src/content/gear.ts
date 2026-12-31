import type { GearKind } from '../core/place';

/** Four places per row. An empty place waits for something that is not in the game yet. */
type Row = readonly [GearKind?, GearKind?, GearKind?, GearKind?];

/** Everything has a fixed place in the inventory, children remember places. */
export const GEAR_PLACES = {
  weapons: ['sword', undefined, undefined, undefined] satisfies Row,
  shields: [undefined, undefined, undefined] satisfies Row,
  items: [
    ['bow', undefined, undefined, undefined] satisfies Row,
    ['fire', 'ice', 'earth', undefined] satisfies Row,
  ],
} as const;
