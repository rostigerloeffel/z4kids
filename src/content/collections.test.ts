import { describe, expect, it } from 'vitest';
import { collectionOf } from '../core/collecting';
import type { Collection } from '../core/place';
import { albumOf, ALBUMS, cardOf, caughtIn, habitatSymbol, isBook } from './collections';
import { GEAR_PLACES } from './gear';

describe.each(Object.entries(ALBUMS) as [Collection, (typeof ALBUMS)[Collection]][])('The album of %s', (collection, album) => {
  it('has a page for its own kind only', () => {
    expect(new Set(album.cards.map(collectionOf))).toEqual(new Set([collection]));
    expect(album.cards.every((card) => cardOf(card.id) === card)).toBe(true);
  });

  it('lies in the inventory right beside its tool', () => {
    const places: readonly string[] = GEAR_PLACES.tools;
    expect(places.indexOf(album.book)).toBe(places.indexOf(album.tool) + 1);
    expect(isBook(album.book) && !isBook(album.tool)).toBe(true);
    expect(albumOf(album.book)).toBe(album);
  });
});

describe('Catches of both collections', () => {
  it('are told apart, the latest one last', () => {
    const catches = ['trout', 'moth', 'pike', 'blue', 'unknown'];
    expect(caughtIn(ALBUMS.fish, catches)).toEqual(['trout', 'pike']);
    expect(caughtIn(ALBUMS.insects, catches)).toEqual(['moth', 'blue']);
    expect(cardOf('unknown')).toBeUndefined();
  });

  it('have another symbol for every habitat', () => {
    const habitats = new Set(Object.values(ALBUMS).flatMap(({ cards }) => cards.flatMap((card) => card.habitats)));
    const symbols = new Set([...habitats].map((habitat) => JSON.stringify(habitatSymbol(habitat))));
    expect(symbols.size).toBe(habitats.size);
  });
});
