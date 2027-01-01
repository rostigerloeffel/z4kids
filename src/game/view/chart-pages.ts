import { isCave } from '../../content/tilesets';
import { MAP_FRAMES } from '../../content/tilesets/z4kids';
import { isLand, LAND_IDS, storeysOf } from '../../content/world';
import { TILE_SIZE, type PlaceMap } from '../../content/world/assemble';
import type { Storey } from '../../content/world/rooms';
import type { TileArea } from '../../content/world/terrain';
import { isCharted } from '../../core/chart';
import type { Place, Point } from '../../core/place';
import type { GameState } from '../../core/state';

type Places = Readonly<Partial<Record<string, Place>>>;
type Maps = Readonly<Partial<Record<string, PlaceMap>>>;

/** A map one can look at. */
export interface Page {
  readonly place: string;
  /** Its button, every map has a fixed one. */
  readonly tab: number;
  /** From `map`. */
  readonly sign: number;
  /** Floors the player has been to, the lowest one first. */
  readonly storeys: readonly Storey[];
}

/** Something on the map, in tiles of its place. */
export interface Mark {
  readonly kind: 'chest' | 'lock' | 'entrance';
  readonly column: number;
  readonly row: number;
}

/** Everything there is to look at: the dungeon around the player and every land that has been visited. */
export function pagesOf(state: GameState, places: Places, maps: Maps): Page[] {
  const sheet = maps[state.place]?.sheet;
  const inside: Page[] =
    sheet && isCave(sheet)
      ? [{ place: state.place, tab: 0, sign: sheet === 'castle' ? MAP_FRAMES.castle : MAP_FRAMES.cave, storeys: visited(state, state.place) }]
      : [];
  const home = outdoors(state, places)?.place;
  const lands = LAND_IDS.flatMap((place, index): Page[] =>
    place === home || visited(state, place).length > 0
      ? [{ place, tab: index + 1, sign: MAP_FRAMES.lands[place], storeys: storeysOf(place) }]
      : [],
  );
  return [...inside, ...lands];
}

function visited({ charted, place: here, player }: GameState, place: string): Storey[] {
  const lines = charted[place];
  return storeysOf(place).filter(
    ({ area }) => (place === here && isOn(area, tileOf(player))) || tilesOf(area).some(([column, row]) => isCharted(lines, column, row)),
  );
}

/** Where the player is on this map. Inside a house or cave that is the way out which is nearest. */
export function heroOn(state: GameState, place: string, places: Places): Point | undefined {
  if (state.place === place) return tileOf(state.player);
  const outside = outdoors(state, places);
  return outside?.place === place ? tileOf(outside.position) : undefined;
}

/** The place outside where the player is, or where the nearest door leads. */
function outdoors({ place, player }: GameState, places: Places): { readonly place: string; readonly position: Point } | undefined {
  if (isLand(place)) return { place, position: player };
  const distance = ({ x, y }: Point): number => Math.hypot(x - player.x, y - player.y);
  return (places[place]?.doors ?? [])
    .filter(({ target }) => isLand(target.place))
    .sort((a, b) => distance(a.trigger) - distance(b.trigger))[0]?.target;
}

/** What is still to be fetched or opened, as far as the player has seen it, and the ways underground. */
export function marksOn(state: GameState, place: string, area: TileArea, places: Places, maps: Maps): Mark[] {
  const { chests = [], gates = [], doors = [] } = places[place] ?? {};
  const closed = chests
    .filter((_, index) => !state.opened[place]?.includes(index))
    .map(({ position }) => ({ kind: 'chest' as const, at: position }));
  const locked = gates.flatMap(({ tiles: [first], opens }, index) =>
    first && opens.by === 'key' && !state.unlocked[place]?.includes(index) ? [{ kind: 'lock' as const, at: first }] : [],
  );
  const entrances = doors.flatMap(({ trigger, target, stairs }) => {
    const sheet = maps[target.place]?.sheet;
    // The trigger lies right below the door.
    const isEntrance = !stairs && sheet && isCave(sheet) && isLand(place);
    return isEntrance ? [{ kind: 'entrance' as const, at: { x: trigger.x + trigger.width / 2, y: trigger.y - 1 } }] : [];
  });
  return [...entrances, ...locked, ...closed]
    .map(({ kind, at }) => ({ kind, tile: tileOf(at) }))
    .filter(({ tile }) => isOn(area, tile) && isCharted(state.charted[place], Math.floor(tile.x), Math.floor(tile.y)))
    .map(({ kind, tile }) => ({ kind, column: tile.x, row: tile.y }));
}

const TILE = TILE_SIZE;
const tileOf = ({ x, y }: Point): Point => ({ x: x / TILE, y: y / TILE });

export function isOn({ column, row, columns, rows }: TileArea, { x, y }: Point): boolean {
  return x >= column && x < column + columns && y >= row && y < row + rows;
}

function tilesOf({ column, row, columns, rows }: TileArea): [number, number][] {
  return Array.from({ length: columns * rows }, (_, index) => [column + (index % columns), row + Math.floor(index / columns)]);
}
