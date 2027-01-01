import { DIRECTIONS, type Place, type Point } from './place';
import { isGateOpen } from './puzzle';
import type { Destination, GameState, SimulationConfig } from './state';

type Grid = readonly (readonly number[])[];

/** Both per place and tile, row by row. `Infinity` where no way leads on. */
export interface Way {
  /** How far it is to the destination. */
  readonly distances: ReadonlyMap<string, Grid>;
  /** What it takes to enter a tile. */
  readonly costs: ReadonlyMap<string, Grid>;
}

/** A detour of this many tiles is better than something closed, but a closed way is still a way. */
const CLOSED = 60;
/** Ice makes a way over water, but walking around it is nearly always meant. */
const WATER = 500;
/** Bushes and blocks are quickly out of the way. */
const SLOW = 4;

/**
 * Measures the way to a destination through all doors at once. What has yet to be opened counts as a
 * long detour, so the way ends in front of it instead of nowhere.
 */
export function findWay(
  { place: goal, position }: Destination,
  state: GameState,
  { places }: Pick<SimulationConfig, 'places'>,
): Way {
  const costs = new Map<string, number[][]>();
  const way = new Map<string, number[][]>();
  for (const [id, place] of Object.entries(places)) {
    if (!place) continue;
    costs.set(id, costsOf(id, place, state));
    way.set(id, place.solid.map((line) => line.map(() => Infinity)));
  }
  const arrivals = arrivalsOf(places);

  // Every entry holds the tiles at that distance, so the nearest ones always come first.
  const open: { readonly id: string; readonly column: number; readonly row: number }[][] = [];
  const reach = (id: string, column: number, row: number, distance: number): void => {
    const line = way.get(id)?.[row];
    if (!line || distance >= (line[column] ?? -Infinity)) return;
    line[column] = distance;
    (open[distance] ??= []).push({ id, column, row });
  };
  const size = places[goal]?.tileSize ?? 1;
  reach(goal, Math.floor(position.x / size), Math.floor(position.y / size), 0);
  for (let distance = 0; distance < open.length; distance++) {
    for (const { id, column, row } of open[distance] ?? []) {
      if (way.get(id)?.[row]?.[column] !== distance) continue;
      const cost = costs.get(id)?.[row]?.[column] ?? Infinity;
      // The destination itself may be solid, a chest for example.
      const next = distance + (distance === 0 ? 1 : cost);
      if (next === Infinity) continue;
      for (const { x, y } of Object.values(DIRECTIONS)) {
        if ((costs.get(id)?.[row + y]?.[column + x] ?? Infinity) < Infinity) reach(id, column + x, row + y, next);
      }
      for (const door of arrivals.get(`${id} ${String(column)},${String(row)}`) ?? []) {
        reach(door.id, door.column, door.row, next);
      }
    }
  }
  return { distances: way, costs };
}

/**
 * The point so many tiles further along the way. It ends early at a door, at something closed and at the
 * destination. Nothing if no way leads on from here.
 */
export function pointAhead(
  way: Way,
  { place: id, player }: Pick<GameState, 'place' | 'player'>,
  { places }: Pick<SimulationConfig, 'places'>,
  tiles: number,
): Point | undefined {
  const place = places[id];
  const distances = way.distances.get(id);
  const costs = way.costs.get(id);
  if (!place || !distances || !costs) return undefined;
  const { tileSize, doors } = place;
  const distanceAt = (column: number, row: number): number => distances[row]?.[column] ?? Infinity;
  // The destination itself may be solid.
  const costAt = (column: number, row: number): number => (distanceAt(column, row) === 0 ? 1 : (costs[row]?.[column] ?? Infinity));
  let [column, row] = [Math.floor(player.x / tileSize), Math.floor(player.y / tileSize)];
  for (let step = 0; step < tiles; step++) {
    const here = distanceAt(column, row);
    const next = Object.values(DIRECTIONS)
      .map(({ x, y }) => ({ column: column + x, row: row + y }))
      // A closed tile may lie nearer to the destination and still be the longer way.
      .map((tile) => ({ ...tile, distance: distanceAt(tile.column, tile.row) + costAt(tile.column, tile.row) }))
      .reduce((best, other) => (other.distance < best.distance ? other : best));
    if (next.distance > here || next.distance === Infinity) {
      if (here === Infinity) return undefined;
      const door = here > 0 && doors.find((other) => isAt(entryOf(other, tileSize), { column, row }));
      if (door) {
        const { x, y } = DIRECTIONS[door.direction];
        [column, row] = [column + x, row + y];
      }
      break;
    }
    ({ column, row } = next);
    if (costAt(column, row) >= CLOSED) break;
  }
  return { x: (column + 0.5) * tileSize, y: (row + 0.5) * tileSize };
}

/** What it costs to enter a tile. */
function costsOf(id: string, place: Place, state: GameState): number[][] {
  const { tileSize } = place;
  const costs = place.solid.map((line) => line.map((isSolid) => (isSolid ? Infinity : 1)));
  place.water.forEach((line, row) => {
    line.forEach((isWater, column) => {
      const costLine = costs[row];
      if (isWater && costLine) costLine[column] = WATER;
    });
  });
  const set = (points: readonly Point[], cost: number): void => {
    for (const { x, y } of points) {
      const line = costs[Math.floor(y / tileSize)];
      if (line) line[Math.floor(x / tileSize)] = cost;
    }
  };
  // Seen from its entrance, with everything where it belongs.
  const visited = state.place === id ? state : { ...state, place: id, blocks: place.blocks, grown: [] };
  set(place.blocks, SLOW);
  set(place.breakables.filter(({ kind }) => kind !== 'withered' && kind !== 'icicle').map(({ position }) => position), SLOW);
  set(place.breakables.filter(({ kind }) => kind === 'withered' || kind === 'icicle').map(({ position }) => position), CLOSED);
  set(place.cracks, CLOSED);
  set(place.hidden, CLOSED);
  place.obstacles.forEach(({ opens }, index) => {
    set(opens, state.cleared[id]?.includes(index) ? 1 : CLOSED);
  });
  place.gates.forEach(({ tiles }, index) => {
    if (!isGateOpen(place, visited, index)) set(tiles, CLOSED);
  });
  return costs;
}

interface Entry {
  readonly column: number;
  readonly row: number;
}

/** Where one stands to walk through a door. */
function entryOf({ trigger }: Place['doors'][number], tileSize: number): Entry {
  return {
    column: Math.floor((trigger.x + trigger.width / 2) / tileSize),
    row: Math.floor((trigger.y + trigger.height / 2) / tileSize),
  };
}

function isAt(a: Entry, b: Entry): boolean {
  return a.column === b.column && a.row === b.row;
}

/** All doors by the tile on which one arrives. */
function arrivalsOf(places: SimulationConfig['places']): Map<string, (Entry & { readonly id: string })[]> {
  const arrivals = new Map<string, (Entry & { readonly id: string })[]>();
  for (const [id, place] of Object.entries(places)) {
    for (const door of place?.doors ?? []) {
      const { position } = door.target;
      const size = places[door.target.place]?.tileSize ?? 1;
      const key = `${door.target.place} ${String(Math.floor(position.x / size))},${String(Math.floor(position.y / size))}`;
      arrivals.set(key, [...(arrivals.get(key) ?? []), { id, ...entryOf(door, place?.tileSize ?? 1) }]);
    }
  }
  return arrivals;
}
