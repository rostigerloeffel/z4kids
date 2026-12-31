import { sceneAt, type Place, type Point, type Spot } from './place';
import { createInitialState } from './simulation';
import type { GameState, Gear, SimulationConfig } from './state';

export const SAVE_VERSION = 1;

/**
 * What is done in a place, as tiles like `12,7`. The state counts chests and gates by index,
 * but those shift as soon as the world gets another chest. A tile stays where it is.
 */
export interface PlaceProgress {
  readonly coins: readonly string[];
  readonly opened: readonly string[];
  readonly pulled: readonly string[];
  readonly unlocked: readonly string[];
  readonly taken: readonly string[];
}

/** Everything that outlasts a door. The rest starts anew, as after fainting. */
export interface SavedGame {
  readonly version: typeof SAVE_VERSION;
  readonly spot: Spot;
  readonly score: number;
  readonly gear: Gear;
  readonly bag: GameState['bag'];
  readonly helped: readonly string[];
  readonly places: Readonly<Partial<Record<string, PlaceProgress>>>;
}

/** Has anything changed that belongs in a saved game? */
export function hasProgressed(before: GameState, after: GameState): boolean {
  const kept = ['entry', 'score', 'gear', 'bag', 'helped', 'coins', 'opened', 'pulled', 'unlocked', 'taken'] as const;
  return kept.some((part) => before[part] !== after[part]);
}

export function toSavedGame(state: GameState, { places }: Pick<SimulationConfig, 'places'>): SavedGame {
  const { entry, score, gear, bag, helped } = state;
  const progress = Object.entries(places).flatMap(([id, place]): [string, PlaceProgress][] => {
    if (!place) return [];
    const marks = marksOf(place);
    const left = new Set((state.coins[id] ?? place.coins).map((coin) => tileName(place, coin)));
    const pick = (names: readonly string[], indices: readonly number[] = []): string[] =>
      names.filter((_, index) => indices.includes(index));
    const done = {
      coins: marks.coins.filter((name) => !left.has(name)),
      opened: pick(marks.opened, state.opened[id]),
      pulled: pick(marks.pulled, state.pulled[id]),
      unlocked: pick(marks.unlocked, state.unlocked[id]),
      taken: pick(marks.taken, state.taken[id]),
    };
    return Object.values(done).some((names) => names.length > 0) ? [[id, done]] : [];
  });
  return { version: SAVE_VERSION, spot: entry, score, gear, bag, helped, places: Object.fromEntries(progress) };
}

/** Continues a saved game, even if the world has changed since. */
export function restoreGame(saved: SavedGame, config: SimulationConfig): GameState {
  const { score, gear, bag, helped } = saved;
  const start = isFree(config, saved.spot) ? saved.spot : config.start;
  const indices = (part: 'opened' | 'pulled' | 'unlocked' | 'taken'): Record<string, number[]> =>
    perPlace(config, (place, id) => {
      const names = saved.places[id]?.[part] ?? [];
      return marksOf(place)[part].flatMap((name, index) => (names.includes(name) ? [index] : []));
    });
  const [opened, unlocked] = [indices('opened'), indices('unlocked')];
  return {
    ...createInitialState({ ...config, start }),
    score,
    gear,
    bag,
    helped,
    opened,
    unlocked,
    pulled: indices('pulled'),
    taken: indices('taken'),
    coins: perPlace(config, (place, id) => {
      const names = saved.places[id]?.coins ?? [];
      return place.coins.filter((coin) => !names.includes(tileName(place, coin)));
    }),
    // Counted anew, so chests and key doors always match and no door stays shut forever.
    keys: perPlace(config, ({ chests, gates }, id) => {
      const found = opened[id]?.filter((index) => chests[index]?.content.kind === 'key').length ?? 0;
      const used = unlocked[id]?.filter((index) => gates[index]?.opens.by === 'key').length ?? 0;
      return Math.max(0, found - used);
    }),
  };
}

function marksOf(place: Place): PlaceProgress {
  const names = (points: readonly (Point | undefined)[]): string[] =>
    points.map((point) => (point ? tileName(place, point) : ''));
  return {
    coins: names(place.coins),
    opened: names(place.chests.map(({ position }) => position)),
    pulled: names(place.switches.map(({ position }) => position)),
    unlocked: names(place.gates.map(({ tiles }) => tiles[0])),
    taken: names(place.goods.map(({ position }) => position)),
  };
}

function tileName({ tileSize }: Place, { x, y }: Point): string {
  return `${String(Math.floor(x / tileSize))},${String(Math.floor(y / tileSize))}`;
}

function perPlace<T>({ places }: SimulationConfig, of: (place: Place, id: string) => T): Record<string, T> {
  return Object.fromEntries(Object.entries(places).flatMap(([id, place]) => (place ? [[id, of(place, id)]] : [])));
}

function isFree({ places }: SimulationConfig, { place: id, position }: Spot): boolean {
  const place = places[id];
  if (!place || sceneAt(place, position) < 0) return false;
  const { solid, tileSize } = place;
  return solid[Math.floor(position.y / tileSize)]?.[Math.floor(position.x / tileSize)] === false;
}
