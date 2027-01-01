import type { Area, Species } from '../core/place';

/** Kinds of water. Which fish live somewhere depends only on that. */
export const WATERS = {
  river: { name: 'Fluss' },
  lake: { name: 'See' },
  sea: { name: 'Meer' },
  ice: { name: 'Eiswasser' },
  oasis: { name: 'Oase' },
  cave: { name: 'Höhle' },
} as const;

/** Where a species lives. */
export type Habitat = keyof typeof WATERS;

/** What the collection tells about an animal. */
export interface SpeciesCard extends Species {
  readonly name: string;
  readonly habitats: readonly Habitat[];
}

/** In the order of the collection. No water has them all, and every water has one of its own. */
export const SPECIES = [
  { id: 'trout', name: 'Forelle', rarity: 'common', goods: 'fish', habitats: ['river'] },
  { id: 'perch', name: 'Barsch', rarity: 'common', goods: 'fish', habitats: ['river', 'lake'] },
  { id: 'salmon', name: 'Lachs', rarity: 'uncommon', goods: 'fish', habitats: ['river', 'ice'] },
  { id: 'catfish', name: 'Wels', rarity: 'rare', goods: 'fish', habitats: ['river', 'oasis'] },
  { id: 'boot', name: 'Alter Stiefel', rarity: 'uncommon', habitats: ['river', 'lake'] },
  { id: 'carp', name: 'Karpfen', rarity: 'common', goods: 'fish', habitats: ['lake', 'oasis'] },
  { id: 'pike', name: 'Hecht', rarity: 'rare', goods: 'fish', habitats: ['lake'] },
  { id: 'herring', name: 'Hering', rarity: 'common', goods: 'fish', habitats: ['sea'] },
  { id: 'plaice', name: 'Scholle', rarity: 'common', goods: 'fish', habitats: ['sea'] },
  { id: 'octopus', name: 'Tintenfisch', rarity: 'uncommon', goods: 'fish', habitats: ['sea', 'cave'] },
  { id: 'pufferfish', name: 'Kugelfisch', rarity: 'rare', goods: 'fish', habitats: ['sea'] },
  { id: 'eel', name: 'Aal', rarity: 'common', goods: 'fish', habitats: ['ice', 'cave'] },
  { id: 'icefish', name: 'Eisfisch', rarity: 'uncommon', goods: 'fish', habitats: ['ice'] },
  { id: 'goldfish', name: 'Goldfisch', rarity: 'uncommon', goods: 'fish', habitats: ['oasis'] },
  { id: 'lanternfish', name: 'Laternenfisch', rarity: 'rare', goods: 'fish', habitats: ['cave'] },
] as const satisfies readonly SpeciesCard[];

/** Under the name of a new catch. Placeholders as in `people.ts`. */
export const DISCOVERY_TEXT = 'Neu in deinem {book}! Dazu gibt es {coins}';

export type SpeciesId = (typeof SPECIES)[number]['id'];

export function speciesOf(id: string): (SpeciesCard & { readonly id: SpeciesId }) | undefined {
  return SPECIES.find((species) => species.id === id);
}

/** The water of a scene. Every scene with a shore has one, `fishing.test.ts` checks that. */
const SCENE_WATERS: Readonly<Partial<Record<string, Habitat>>> = {
  // The river from the spring to the meadows
  waterfall: 'river',
  'castle-moat': 'river',
  village: 'river',
  'river-meadows': 'river',
  // Still water, and the pond in the meadows below
  'mountain-lake': 'lake',
  'north-forest': 'lake',
  'leaf-pond': 'lake',
  // Both shores of the sea
  'fishing-bay': 'sea',
  'river-mouth': 'sea',
  'cliff-beach': 'sea',
  'dune-coast': 'sea',
  'cactus-field': 'sea',
  'caravan-camp': 'sea',
  'frozen-lake': 'ice',
  glacier: 'ice',
  oasis: 'oasis',
  // Underground
  'crystal-cave': 'cave',
  'smugglers-tunnel': 'cave',
  'beach-cave': 'cave',
  'crab-nest': 'cave',
  'pearl-room': 'cave',
  'tide-room': 'cave',
  'root-hoard': 'cave',
  'well-room': 'cave',
  'frost-exit': 'cave',
  'ice-cellar': 'cave',
  'ice-floes': 'cave',
  'ice-lake': 'cave',
  'ice-pier': 'cave',
  'ice-vault': 'cave',
};

/** Water beside the one of the scene that is something else, in tiles from the corner of the scene. */
const SCENE_PONDS: Readonly<Partial<Record<string, readonly { readonly area: Area; readonly water: Habitat }[]>>> = {
  // The oxbow with the pier has long been a lake.
  'river-meadows': [{ area: { x: 29, y: 18, width: 15, height: 9 }, water: 'lake' }],
};

export function pondsIn(scene: string): readonly { readonly area: Area; readonly water: Habitat; readonly species: readonly Species[] }[] {
  return (SCENE_PONDS[scene] ?? []).map(({ area, water }) => ({ area, water, species: speciesIn(water) }));
}

export function waterOf(scene: string): Habitat | undefined {
  return SCENE_WATERS[scene];
}

/** What bites in a scene. */
export function catchesIn(scene: string): readonly Species[] {
  const water = waterOf(scene);
  return water ? speciesIn(water) : [];
}

function speciesIn(water: Habitat): readonly Species[] {
  return SPECIES.filter(({ habitats }: SpeciesCard) => habitats.includes(water));
}
