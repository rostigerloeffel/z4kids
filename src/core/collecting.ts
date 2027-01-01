import { addDeed } from './deeds';
import { contains, type Collection, type GoodsKind, type Place, type Point, type Species, type Trade } from './place';
import { receive } from './puzzle';
import { nextRandom } from './random';
import type { Discovery, GameState, PlayerCommand, SimulationConfig, StepResult } from './state';

type Places = SimulationConfig['places'];

export function collectionOf({ collection = 'fish' }: Pick<Species, 'collection'>): Collection {
  return collection;
}

/** Everything that can be caught anywhere, each species once. */
export function allSpecies(places: Places): Species[] {
  const known = new Map<string, Species>();
  const living = Object.values(places).flatMap((place) =>
    place ? [...place.catches.flat(), ...place.ponds.flatMap(({ species }) => species), ...place.insects.flat()] : [],
  );
  for (const species of living) {
    if (!known.has(species.id)) known.set(species.id, species);
  }
  return [...known.values()];
}

/** Who lives at this point of a scene. */
export function speciesAt({ catches, ponds }: Pick<Place, 'catches' | 'ponds'>, scene: number, at: Point): readonly Species[] {
  return ponds.find(({ area }) => contains(area, at))?.species ?? catches[scene] ?? [];
}

/** Picks who comes. What is still missing in the collection comes more often, so that it does not get tedious. */
export function pickSpecies<T extends Species>(
  state: Pick<GameState, 'seed' | 'catches'>,
  table: readonly T[],
  { weights, missingFactor }: SimulationConfig['collecting'],
): { readonly species: T | undefined; readonly seed: number } {
  const shares = table.map(({ id, rarity }) => weights[rarity] * (state.catches.includes(id) ? 1 : missingFactor));
  const { value, seed } = nextRandom(state.seed);
  let rest = value * shares.reduce((sum, share) => sum + share, 0);
  const index = shares.findIndex((share) => (rest -= share) < 0);
  return { species: table[index] ?? table.at(-1), seed };
}

/** Into the basket and, the first time, into the collection. Then the world waits while the player marvels. */
export function collectSpecies(state: GameState, { id }: Species, { collecting, talk }: SimulationConfig): StepResult {
  const { x, y } = state.player;
  const isNew = !state.catches.includes(id);
  const basket = { ...state.basket, [id]: (state.basket[id] ?? 0) + 1 };
  return {
    state: isNew
      ? {
          ...state,
          basket,
          catches: [...state.catches, id],
          score: state.score + collecting.firstCatchCoins,
          talk: { part: 'catch', species: id, remaining: talk.holdSeconds },
        }
      : { ...state, basket },
    events: [{ type: 'species-caught', at: { x, y }, species: id, isNew }],
  };
}

/** One key press continues. */
export function continueDiscovery(
  state: GameState,
  discovery: Discovery,
  { use }: PlayerCommand,
  stepSeconds: number,
): StepResult {
  if (discovery.remaining === 0 && use) return { state: { ...state, talk: undefined }, events: [] };
  const remaining = Math.max(0, discovery.remaining - stepSeconds);
  return { state: { ...state, talk: { ...discovery, remaining } }, events: [] };
}

/** Whether a buyer has something for the player: money for catches of their kind or the present. */
export function isBuying(state: GameState, trade: Trade, { places }: Pick<SimulationConfig, 'places'>): boolean {
  return soldOf(state, trade, places).length > 0 || (!state.deeds.includes(trade.deed) && isComplete(state, trade, places));
}

/** What of the basket this buyer takes. Species the world no longer knows still go to the one for the fish. */
function soldOf({ basket }: GameState, trade: Trade, places: Places): [Pick<Species, 'id' | 'rarity'>, number][] {
  const known = allSpecies(places);
  return Object.entries(basket).flatMap(([id, amount = 0]) => {
    const species: Species = known.find((other) => other.id === id) ?? { id, rarity: 'common' };
    return amount > 0 && collectionOf(species) === collectionOf(trade) ? [[species, amount]] : [];
  });
}

function isComplete({ catches }: GameState, trade: Trade, places: Places): boolean {
  const species = allSpecies(places).filter((other) => collectionOf(other) === collectionOf(trade));
  return species.length > 0 && species.every(({ id }) => catches.includes(id));
}

/** The villager buys everything of their kind at once. The collection stays. Without a catch nothing comes back. */
export function sellBasket(state: GameState, villager: number, trade: Trade, config: SimulationConfig): StepResult | undefined {
  const sold = soldOf(state, trade, config.places);
  if (sold.length === 0) return undefined;
  const { prices } = config.collecting;
  const coins = sold.reduce((sum, [{ rarity }, amount]) => sum + amount * prices[rarity], 0);
  const kept = Object.entries(state.basket).filter(([id]) => !sold.some(([species]) => species.id === id));
  const { x, y } = state.villagers[villager] ?? state.player;
  return {
    state: {
      ...state,
      basket: Object.fromEntries(kept),
      score: state.score + coins,
      talk: { villager, part: 'sale', coins, remaining: config.talk.holdSeconds },
    },
    events: [
      { type: 'basket-sold', at: { x, y }, coins },
      { type: 'talk-started', part: 'sale' },
    ],
  };
}

/** Once for each collection, for whoever has caught every species of it. */
export function givePresent(
  state: GameState,
  villager: number,
  trade: Trade,
  config: SimulationConfig,
): StepResult | undefined {
  const { deed, present } = trade;
  if (!isComplete(state, trade, config.places) || state.deeds.includes(deed)) return undefined;
  const { x, y } = state.villagers[villager] ?? state.player;
  const talk = { villager, part: 'present', remaining: config.talk.holdSeconds } as const;
  return {
    state: receive(addDeed({ ...state, talk }, deed), present),
    events: [
      { type: 'collection-rewarded', at: { x, y }, reward: present },
      { type: 'talk-started', part: 'present' },
    ],
  };
}

/** Catches in the basket that a villager takes for the wanted goods, the most common first. */
function fittingCatches({ basket }: Pick<GameState, 'basket'>, kind: GoodsKind, { places, collecting }: Pick<SimulationConfig, 'places' | 'collecting'>): string[] {
  return allSpecies(places)
    .filter(({ goods }) => goods === kind)
    .sort((a, b) => collecting.prices[a.rarity] - collecting.prices[b.rarity])
    .flatMap(({ id }) => Array.from({ length: basket[id] ?? 0 }, () => id));
}

/** How many of the goods the player can hand over. A caught fish is a fish, too. */
export function carriedGoods(state: Pick<GameState, 'bag' | 'basket'>, kind: GoodsKind, config: Pick<SimulationConfig, 'places' | 'collecting'>): number {
  return (state.bag[kind] ?? 0) + fittingCatches(state, kind, config).length;
}

/** Hands over goods from the bag first and the rest from the basket. */
export function giveGoods(state: GameState, kind: GoodsKind, amount: number, config: SimulationConfig): GameState {
  const fromBag = Math.min(amount, state.bag[kind] ?? 0);
  const basket = { ...state.basket };
  for (const id of fittingCatches(state, kind, config).slice(0, amount - fromBag)) basket[id] = (basket[id] ?? 0) - 1;
  return { ...state, bag: { ...state.bag, [kind]: (state.bag[kind] ?? 0) - fromBag }, basket };
}
