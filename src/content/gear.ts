import type { CostumePiece, GearKind } from '../core/place';
import { COSTUMES, COSTUME_SLOTS, pieceOf } from '../core/wardrobe';

/** The books with everything caught lie beside the gear, but nobody wears them. */
export type Book = 'book' | 'insect-book';
/** The book with everybody defeated lies beside what helps in a fight. */
export type MonsterBook = 'monster-book';
export type Belonging = GearKind | Book | MonsterBook;

/** Four places per row. An empty place waits for something that is not in the game yet. */
type Row = readonly [Belonging?, Belonging?, Belonging?, Belonging?];

/** Everything has a fixed place in the inventory, children remember places. */
export const GEAR_PLACES = {
  weapons: ['sword', 'longsword', 'hammer', 'axe'] satisfies Row,
  shields: ['wood', 'metal', 'mirror', 'monster-book'] satisfies Row,
  items: [
    ['bow', 'bombs', 'boomerang', 'hook'] satisfies Row,
    ['fire', 'ice', 'earth', 'lantern'] satisfies Row,
  ],
  /** For collecting, each with its book. They are used like items and lie below them. */
  tools: ['rod', 'book', 'net', 'insect-book'] satisfies Row,
} as const;

/** Every costume is a column: hat above top above trousers, as the hero wears them. */
export const COSTUME_PLACES: readonly (readonly CostumePiece[])[] = COSTUME_SLOTS.map((slot) =>
  COSTUMES.map((kind) => pieceOf(kind, slot)),
);
