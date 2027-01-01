import type { InsectSpecies } from '../core/place';

/** Kinds of land. Which insects live somewhere depends only on that. It is too cold for them in the snow. */
export const LANDSCAPES = {
  meadow: { name: 'Wiese' },
  forest: { name: 'Wald' },
  shore: { name: 'Ufer' },
  autumn: { name: 'Herbstwald' },
  desert: { name: 'Wüste' },
  cavern: { name: 'Höhle' },
} as const;

/** Where an insect lives. */
export type Landscape = keyof typeof LANDSCAPES;

/** What the collection tells about an insect. */
export interface InsectCard extends InsectSpecies {
  readonly name: string;
  readonly habitats: readonly Landscape[];
}

/** In the order of the collection. No landscape has them all, and every landscape has one of its own. */
export const INSECTS = [
  { id: 'brimstone', name: 'Zitronenfalter', rarity: 'common', collection: 'insects', habitats: ['meadow', 'forest'] },
  { id: 'ladybird', name: 'Marienkäfer', rarity: 'common', collection: 'insects', habitats: ['meadow', 'autumn'] },
  { id: 'grasshopper', name: 'Grashüpfer', rarity: 'common', collection: 'insects', habitats: ['meadow'] },
  { id: 'bumblebee', name: 'Hummel', rarity: 'uncommon', collection: 'insects', habitats: ['meadow', 'shore'] },
  { id: 'swallowtail', name: 'Segelfalter', rarity: 'rare', collection: 'insects', habitats: ['meadow'] },
  { id: 'blue', name: 'Bläuling', rarity: 'common', collection: 'insects', habitats: ['shore'] },
  { id: 'dragonfly', name: 'Libelle', rarity: 'uncommon', collection: 'insects', habitats: ['shore'] },
  { id: 'dung-beetle', name: 'Mistkäfer', rarity: 'uncommon', collection: 'insects', habitats: ['forest', 'desert'] },
  { id: 'stag-beetle', name: 'Hirschkäfer', rarity: 'rare', collection: 'insects', habitats: ['forest'] },
  { id: 'firefly', name: 'Glühwürmchen', rarity: 'common', collection: 'insects', habitats: ['forest', 'cavern'] },
  { id: 'cricket', name: 'Grille', rarity: 'common', collection: 'insects', habitats: ['autumn', 'cavern'] },
  { id: 'moth', name: 'Nachtfalter', rarity: 'uncommon', collection: 'insects', habitats: ['cavern'] },
  { id: 'painted-lady', name: 'Distelfalter', rarity: 'common', collection: 'insects', habitats: ['autumn', 'desert'] },
  { id: 'gold-beetle', name: 'Goldkäfer', rarity: 'rare', collection: 'insects', habitats: ['desert'] },
  // Looks like a leaf until it walks away.
  { id: 'leaf-insect', name: 'Blattinsekt', rarity: 'rare', collection: 'insects', habitats: ['autumn'] },
] as const satisfies readonly InsectCard[];

export type InsectId = (typeof INSECTS)[number]['id'];

/** Under the name of a new insect. Placeholders as in `people.ts`. */
export const INSECT_DISCOVERY_TEXT = 'Neu in deinem {insect-book}! Dazu gibt es {coins}';

export function insectOf(id: string): (InsectCard & { readonly id: InsectId }) | undefined {
  return INSECTS.find((insect) => insect.id === id);
}

/** The landscape of a scene. Every scene outside of the snow has one, `insects.test.ts` checks that. */
const SCENE_LANDSCAPES: Readonly<Partial<Record<string, Landscape>>> = {
  // Gardens, fields and flowers
  village: 'meadow',
  'river-meadows': 'meadow',
  farm: 'meadow',
  hills: 'meadow',
  'castle-moat': 'meadow',
  'north-forest': 'forest',
  'deep-forest': 'forest',
  // By the sea, by the lake, and around the only pond in the desert
  'mountain-lake': 'shore',
  waterfall: 'shore',
  'fishing-bay': 'shore',
  'river-mouth': 'shore',
  'cliff-beach': 'shore',
  oasis: 'shore',
  'golden-wood': 'autumn',
  lookout: 'autumn',
  'autumn-hamlet': 'autumn',
  'leaf-pond': 'autumn',
  canyon: 'desert',
  'sand-temple-gate': 'desert',
  'dune-coast': 'desert',
  'caravan-camp': 'desert',
  'cactus-field': 'desert',
  // Underground where something grows, so not in the mine. Never with a boss.
  'crystal-cave': 'cavern',
  'beach-cave': 'cavern',
  'root-cave': 'cavern',
  'root-den': 'cavern',
  'root-hoard': 'cavern',
  'root-nest': 'cavern',
  'tide-room': 'cavern',
};

export function landscapeOf(scene: string): Landscape | undefined {
  return SCENE_LANDSCAPES[scene];
}

/** Who flutters about in a scene. */
export function insectsIn(scene: string): readonly InsectSpecies[] {
  const landscape = landscapeOf(scene);
  return landscape ? INSECTS.filter(({ habitats }: InsectCard) => habitats.includes(landscape)) : [];
}
