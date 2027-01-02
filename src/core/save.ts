import { withBosses } from './bestiary';
import { goneMonsters } from './deeds';
import { breakOut } from './obstacles';
import { isSameTile, sceneAt, type Place, type Point, type Spot } from './place';
import { createInitialState } from './simulation';
import { trophiesFor } from './spoils';
import type { GameState, Gear, SimulationConfig, Wardrobe } from './state';
import { keepPiece, PLAIN } from './wardrobe';

/** Games that began before the feast in the castle have another number, they begin anew. */
export const SAVE_VERSION = 3;

/**
 * Raise it whenever a new barrier closes a way that used to be open, or rooms move. Whoever saved
 * behind it continues at the entrance instead of being locked in.
 */
export const WORLD_VERSION = 9;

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
  readonly cleared: readonly string[];
}

/** Everything that outlasts a door. The rest starts anew, as after fainting. */
export interface SavedGame {
  readonly version: typeof SAVE_VERSION;
  readonly world: number;
  readonly spot: Spot;
  readonly score: number;
  readonly gear: Gear;
  /** Missing in games from before there were costumes. */
  readonly wardrobe?: Wardrobe | undefined;
  /** Missing in games from before the heart containers. */
  readonly containers?: number;
  /** Missing in games from before the bosses had hearts. */
  readonly trophies?: GameState['trophies'];
  readonly bag: GameState['bag'];
  readonly helped: readonly string[];
  readonly deeds: readonly string[];
  /** Missing in games from before the rod. */
  readonly catches?: GameState['catches'];
  readonly basket?: GameState['basket'];
  /** Missing in games from before there was a map. */
  readonly charted?: GameState['charted'];
  /** Missing in games from before the monster book. */
  readonly kills?: GameState['kills'];
  /** Missing until the story has started. */
  readonly told?: string | undefined;
  readonly places: Readonly<Partial<Record<string, PlaceProgress>>>;
}

/** Has anything changed that belongs in a saved game? */
export function hasProgressed(before: GameState, after: GameState): boolean {
  const kept = ['entry', 'score', 'gear', 'wardrobe', 'containers', 'trophies', 'bag', 'helped', 'deeds', 'catches', 'basket', 'kills', 'charted', 'told', 'coins', 'opened', 'pulled', 'unlocked', 'taken', 'cleared'] as const;
  return kept.some((part) => before[part] !== after[part]);
}

export function toSavedGame(state: GameState, { places }: Pick<SimulationConfig, 'places'>): SavedGame {
  const { entry, score, gear, wardrobe, containers, trophies, bag, helped, deeds, catches, basket, kills, charted, told } = state;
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
      cleared: pick(marks.cleared, state.cleared[id]),
    };
    return Object.values(done).some((names) => names.length > 0) ? [[id, done]] : [];
  });
  return { version: SAVE_VERSION, world: WORLD_VERSION, spot: entry, score, gear, wardrobe, containers, trophies, bag, helped, deeds, catches, basket, kills, charted, ...(told !== undefined && { told }), places: Object.fromEntries(progress) };
}

/** Continues a saved game, even if the world has changed since. */
export function restoreGame(saved: SavedGame, config: SimulationConfig): GameState {
  const { score, gear, containers = 0, bag, helped, deeds, catches = [], basket = {}, kills = {}, charted = {}, told } = saved;
  // Whoever has beaten a boss before there were hearts for it gets them at once.
  const trophies = saved.trophies ?? trophiesFor(deeds, config);
  const wardrobe = withThanks(saved.wardrobe ?? PLAIN, helped, config);
  const start = saved.world === WORLD_VERSION && isFree(config, saved) ? saved.spot : entranceOf(saved.spot.place, config);
  const indices = (part: 'pulled' | 'unlocked' | 'taken' | 'cleared'): Record<string, number[]> =>
    perPlace(config, (place, id) => {
      const names = saved.places[id]?.[part] ?? [];
      return marksOf(place)[part].flatMap((name, index) => (names.includes(name) ? [index] : []));
    });
  const opened = perPlace(config, (place, id) => {
    const names = saved.places[id]?.opened ?? [];
    return place.chests.flatMap(({ position, content }, index) => {
      // A chest that holds something else since the last visit is closed again.
      const isEmpty =
        content.kind === 'gear'
          ? gear.owned.includes(content.gear)
          : content.kind !== 'costume' || wardrobe.owned.includes(content.piece);
      return isEmpty && names.includes(tileName(place, position)) ? [index] : [];
    });
  });
  const unlocked = indices('unlocked');
  const taken = indices('taken');
  const fresh = startAt(config, start, deeds);
  const maxHealth = fresh.player.maxHealth + 2 * (containers + trophies.length);
  const game: GameState = {
    ...fresh,
    player: { ...fresh.player, maxHealth, health: maxHealth },
    score,
    gear,
    wardrobe,
    containers,
    trophies,
    bag,
    helped,
    deeds,
    catches,
    basket,
    charted,
    kills: withBosses(kills, deeds, config),
    told,
    opened,
    unlocked,
    pulled: indices('pulled'),
    taken,
    cleared: indices('cleared'),
    coins: perPlace(config, (place, id) => {
      const names = saved.places[id]?.coins ?? [];
      return place.coins.filter((coin) => !names.includes(tileName(place, coin)));
    }),
    // Counted anew, so chests and key doors always match and no door stays shut forever.
    keys: perPlace(config, ({ chests, gates, goods }, id) => {
      const found = opened[id]?.filter((index) => chests[index]?.content.kind === 'key').length ?? 0;
      const picked = taken[id]?.filter((index) => goods[index]?.kind === 'key').length ?? 0;
      const used = unlocked[id]?.filter((index) => gates[index]?.opens.by === 'key').length ?? 0;
      return Math.max(0, found + picked - used);
    }),
  };
  const place = config.places[game.place];
  // In front of the entrance there may be something that has only blocked it since.
  return place ? breakOut(game, place) : game;
}

/** Nobody asks twice. Whoever helped before there were costumes finds the piece in the wardrobe. */
function withThanks(wardrobe: Wardrobe, helped: readonly string[], { places }: SimulationConfig): Wardrobe {
  return Object.values(places)
    .flatMap((place) => place?.villagers ?? [])
    .reduce(
      (kept, { id, quest }) =>
        quest?.reward.kind === 'costume' && helped.includes(id) ? keepPiece(kept, quest.reward.piece) : kept,
      wardrobe,
    );
}

/**
 * In front of the entrance of a cave or house, outdoors in front of the first one there. Into a cellar one
 * falls through a shaft, there it goes on where its stairs come out. The start is only right for its own
 * place: later in the story nobody gets out of there any more.
 */
function entranceOf(id: string, { places, start }: SimulationConfig): Spot {
  const place = places[id];
  if (!place || id === start.place) return start;
  const [first] = place.doors;
  const exit = place.doors.find(({ direction, stairs }) => direction === 'down' && !stairs)
    ?? (first && places[first.target.place]?.doors.find(({ target }) => target.place === id))
    ?? place.doors.find(({ target }) => target.place !== id);
  return exit?.target ?? start;
}

/** Whoever has been defeated forever is not there, whoever has turned up is. */
function startAt(config: SimulationConfig, start: Spot, deeds: readonly string[]): GameState {
  const state = createInitialState({ ...config, start });
  const place = config.places[start.place];
  const gone = place ? goneMonsters(place, deeds) : [];
  return { ...state, monsters: state.monsters.filter(({ id }) => !gone.includes(id)) };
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
    cleared: names(place.obstacles.map(({ tiles }) => tiles[0])),
  };
}

function tileName({ tileSize }: Place, { x, y }: Point): string {
  return `${String(Math.floor(x / tileSize))},${String(Math.floor(y / tileSize))}`;
}

function perPlace<T>({ places }: SimulationConfig, of: (place: Place, id: string) => T): Record<string, T> {
  return Object.fromEntries(Object.entries(places).flatMap(([id, place]) => (place ? [[id, of(place, id)]] : [])));
}

function isFree({ places }: SimulationConfig, { spot: { place: id, position }, places: progress }: SavedGame): boolean {
  const place = places[id];
  if (!place || sceneAt(place, position) < 0) return false;
  const { solid, tileSize, obstacles } = place;
  const cleared = progress[id]?.cleared ?? [];
  const isCleared = obstacles.some(
    ({ tiles: [first], opens }) =>
      first && cleared.includes(tileName(place, first)) && opens.some((tile) => isSameTile(tile, position, tileSize)),
  );
  if (isCleared) return true;
  return solid[Math.floor(position.y / tileSize)]?.[Math.floor(position.x / tileSize)] === false;
}
