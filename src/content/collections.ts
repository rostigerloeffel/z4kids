import type { Collection, ItemKind, Species } from '../core/place';
import type { Book } from './gear';
import { INSECT_DISCOVERY_TEXT, INSECTS, type InsectId, type Landscape } from './insects';
import { DISCOVERY_TEXT, SPECIES, type Habitat, type SpeciesId } from './species';
import type { SheetName } from './tilesets';
import { GEAR_FRAMES, LANDSCAPE_FRAMES, WATER_FRAMES } from './tilesets/z4kids';

/** What a book tells about an animal, whichever it is. */
export interface CatchCard extends Species {
  readonly id: SpeciesId | InsectId;
  readonly name: string;
  readonly habitats: readonly (Habitat | Landscape)[];
}

export interface Album {
  readonly book: Book;
  /** From `gear`. */
  readonly icon: number;
  /** Whoever has it also has the book. */
  readonly tool: ItemKind;
  /** In the order of the pages. */
  readonly cards: readonly CatchCard[];
  /** Under the name of a new catch. Placeholders as in `people.ts`. */
  readonly discovery: string;
}

/** One book for every collection. */
export const ALBUMS: Readonly<Record<Collection, Album>> = {
  fish: { book: 'book', icon: GEAR_FRAMES.book, tool: 'rod', cards: SPECIES, discovery: DISCOVERY_TEXT },
  insects: { book: 'insect-book', icon: GEAR_FRAMES.insectBook, tool: 'net', cards: INSECTS, discovery: INSECT_DISCOVERY_TEXT },
};

const BOOKS: Readonly<Record<Book, Album>> = { book: ALBUMS.fish, 'insect-book': ALBUMS.insects };

export function isBook(kind: string): kind is Book {
  return Object.hasOwn(BOOKS, kind);
}

export function albumOf(book: Book): Album {
  return BOOKS[book];
}

/** The page of whatever has been caught. */
export function cardOf(id: string): CatchCard | undefined {
  return [...ALBUMS.fish.cards, ...ALBUMS.insects.cards].find((card) => card.id === id);
}

/** What of all catches belongs into this album, the latest one last. */
export function caughtIn({ cards }: Album, catches: readonly string[]): string[] {
  return catches.filter((id) => cards.some((card) => card.id === id));
}

/** The picture of a water or landscape. */
export function habitatSymbol(habitat: Habitat | Landscape): { readonly sheet: SheetName; readonly frame: number } {
  return isWater(habitat)
    ? { sheet: 'fishing', frame: WATER_FRAMES[habitat] }
    : { sheet: 'insects', frame: LANDSCAPE_FRAMES[habitat] };
}

function isWater(habitat: Habitat | Landscape): habitat is Habitat {
  return Object.hasOwn(WATER_FRAMES, habitat);
}
