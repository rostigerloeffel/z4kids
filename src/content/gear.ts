import type { CostumePiece, GearKind } from '../core/place';
import { COSTUMES, COSTUME_SLOTS, pieceOf } from '../core/wardrobe';

/** The book with everything caught lies beside the gear, but nobody wears it. */
export type Belonging = GearKind | 'book';

/** Four places per row. An empty place waits for something that is not in the game yet. */
type Row = readonly [Belonging?, Belonging?, Belonging?, Belonging?];

/** Everything has a fixed place in the inventory, children remember places. */
export const GEAR_PLACES = {
  weapons: ['sword', 'longsword', 'hammer', 'axe'] satisfies Row,
  shields: ['wood', 'metal', 'mirror'] satisfies Row,
  items: [
    ['bow', 'bombs', 'boomerang', 'hook'] satisfies Row,
    ['fire', 'ice', 'earth', 'lantern'] satisfies Row,
  ],
  /** For collecting. They lie on the other side with the costumes. */
  tools: ['rod', 'book'] satisfies Row,
} as const;

/** Every costume is a column: hat above top above trousers, as the hero wears them. */
export const COSTUME_PLACES: readonly (readonly CostumePiece[])[] = COSTUME_SLOTS.map((slot) =>
  COSTUMES.map((kind) => pieceOf(kind, slot)),
);
