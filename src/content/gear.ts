import type { CostumePiece, GearKind } from '../core/place';
import { COSTUMES, COSTUME_SLOTS, pieceOf } from '../core/wardrobe';

/** Four places per row. An empty place waits for something that is not in the game yet. */
type Row = readonly [GearKind?, GearKind?, GearKind?, GearKind?];

/** Everything has a fixed place in the inventory, children remember places. */
export const GEAR_PLACES = {
  weapons: ['sword', 'longsword', 'hammer', 'axe'] satisfies Row,
  shields: ['wood', 'metal', 'mirror'] satisfies Row,
  items: [
    ['bow', 'bombs', 'boomerang', 'hook'] satisfies Row,
    ['fire', 'ice', 'earth', 'lantern'] satisfies Row,
  ],
} as const;

/** Every costume is a column: hat above top above trousers, as the hero wears them. */
export const COSTUME_PLACES: readonly (readonly CostumePiece[])[] = COSTUME_SLOTS.map((slot) =>
  COSTUMES.map((kind) => pieceOf(kind, slot)),
);
