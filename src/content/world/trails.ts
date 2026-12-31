import { scatter, type Road, type Terrain, type Tile } from './terrain';

/** What the trails need to know about the map. All tiles count from the corner of the map. */
export interface TrailSurroundings {
  /** Squares and yards that people have worn down. */
  readonly yards: readonly Tile[];
  /** Objects and characters, a trail winds around them. */
  readonly isOccupied: (tile: Tile) => boolean;
  /** Number of the scene, to keep trails visible where they lead into the next one. */
  readonly sceneOf: (tile: Tile) => number;
}

/** Distance between two samples along a road, in tiles. */
const STEP = 0.25;
/** How far a trail strays from the middle of its road, and the length of a curve. */
const DRIFT = 1.7;
const CURVE = 6;
/** Any circle this big covers at least one tile, so the trail does not tear by accident. */
const MIN_RADIUS = 0.72;
/** Grass interrupts a trail about this often, for this length. */
const GAP_DISTANCE = 15;
const GAP_LENGTH = 3;

interface Sample {
  /** Middle of the road, tile centers are at 0.5. */
  readonly x: number;
  readonly y: number;
  /** Direction across the road. */
  readonly across: Tile;
}

/**
 * Roads are planned as straight strips that stay free of obstacles. What one sees of them is a
 * trail: narrow, winding, with ragged edges and overgrown in places. At ends, junctions, bridges
 * and borders of scenes it is always there, so that children find the way.
 */
export function layTrails(terrain: Terrain, surroundings: TrailSurroundings): void {
  const { yards, isOccupied, sceneOf } = surroundings;
  const yardKeys = new Set(yards.map(key));
  wearYards(terrain, yards, yardKeys, isOccupied);

  // Decided before the first trail is laid, otherwise their order would matter.
  const isWater = (column: number, row: number): boolean => terrain.at(column, row) === '~';
  const bridges: Tile[] = [];
  terrain.each((column, row) => {
    if (terrain.isRoad(column, row) && isWater(column, row)) bridges.push([column, row]);
  });
  const ends = terrain.roads.flatMap(({ width, points, fades }) => {
    const middle = ([column, row]: Tile): Tile => [column + width / 2, row + width / 2];
    return (fades ? points.slice(0, 1) : [...points.slice(0, 1), ...points.slice(-1)]).map(middle);
  });
  const canStray = (column: number, row: number): boolean => {
    if (terrain.isRoad(column, row)) return true;
    if (isOccupied([column, row])) return false;
    return around([column, row], 2).every(
      ([c, r]) => '.p'.includes(terrain.at(c, r)) && !terrain.isCliff(c, r),
    );
  };
  const open = new Set<string>();
  terrain.each((column, row) => {
    if (canStray(column, row)) open.add(key([column, row]));
  });

  const worn = terrain.roads.flatMap((road, index) => {
    const samples = sample(road);
    const nearBridge = samples.map(({ x, y }) => distance([x, y], bridges));
    const nearEnd = samples.map(({ x, y }) => distance([x, y], ends));
    const isLandmark = samples.map(({ x, y }, i) => {
      const tile: Tile = [Math.floor(x), Math.floor(y)];
      const isBorder = around(tile, 3).some((other) => sceneOf(other) !== sceneOf(tile));
      return isBorder || yardKeys.has(key(tile)) || (nearBridge[i] ?? 0) < 6 || (nearEnd[i] ?? 0) < 5;
    });
    const radii = samples.map((_, i) => {
      const along = i * STEP;
      const swell = noise(along / 5, index + 40);
      const radius = MIN_RADIUS + swell * (road.width / 2 - 0.4) * 0.7;
      const left = (samples.length - 1 - i) * STEP;
      if (road.fades && left < 6) return Math.min(radius, 0.25 + left / 8);
      return isLandmark[i] ? Math.max(radius, 0.9) : Math.min(radius, gapAt(along, index));
    });
    const drift = samples.map(({ x, y, across }, i) => {
      const wanted = (noise((i * STEP) / CURVE, index) * 2 - 1) * DRIFT;
      const anchored = Math.max(0, Math.min((nearBridge[i] ?? 0) - 3, (nearEnd[i] ?? 0) - 1.5) / 2);
      let offset = Math.sign(wanted) * Math.min(Math.abs(wanted), anchored);
      const fits = (): boolean =>
        tilesWithin([x + across[0] * offset, y + across[1] * offset], radii[i] ?? 0).every((tile) =>
          open.has(key(tile)),
        );
      while (Math.abs(offset) > 0.1 && !fits()) offset *= 0.75;
      return offset;
    });
    return samples.flatMap(({ x, y, across }, i): Tile[] => {
      // Planks and stone ramps are as wide as the road.
      if ((nearBridge[i] ?? 0) < 3) return stripAt(road, x, y);
      const offset = gentle(drift, i);
      const center: Tile = [x + across[0] * offset, y + across[1] * offset];
      return tilesWithin(center, radii[i] ?? 0).filter((tile) => open.has(key(tile)));
    });
  });
  worn.forEach(([column, row]) => {
    terrain.set(column, row, 'p');
  });
}

/** Nobody walks in the corners: yards lose parts of their edge, but never the step of a door. */
function wearYards(
  terrain: Terrain,
  yards: readonly Tile[],
  keys: ReadonlySet<string>,
  isOccupied: (tile: Tile) => boolean,
): void {
  for (const [column, row] of yards) {
    const sides = SIDES.filter(([dx, dy]) => !keys.has(key([column + dx, row + dy])));
    const isCorner = sides.length > 1;
    const isEdge = sides.length === 1 && scatter(Math.floor(column / 3), Math.floor(row / 3) + 0.3) < 0.4;
    const isStep = isOccupied([column, row - 1]) || isOccupied([column, row - 2]);
    if ((isCorner || isEdge) && !isStep && !terrain.isRoad(column, row)) continue;
    terrain.set(column, row, 'p');
  }
}

/** Radius that a gap leaves at this place. It runs out on both sides instead of being cut off. */
function gapAt(along: number, seed: number): number {
  const slot = Math.floor(along / GAP_DISTANCE);
  const start = (slot + 0.25 + 0.5 * scatter(slot + 0.5, seed)) * GAP_DISTANCE;
  const length = GAP_LENGTH * (0.7 + 0.6 * scatter(slot, seed + 0.5));
  const outside = Math.abs(along - start) - length / 2;
  return outside <= 0 ? 0 : 0.3 + outside / 2.5;
}

function sample({ width, points }: Road): Sample[] {
  return points.slice(1).flatMap((to, index): Sample[] => {
    const from = points[index] ?? to;
    const [dx, dy] = [to[0] - from[0], to[1] - from[1]];
    const length = Math.hypot(dx, dy) || 1;
    const count = Math.ceil(length / STEP);
    return Array.from({ length: count + 1 }, (_, i) => ({
      x: from[0] + width / 2 + (dx * i) / count,
      y: from[1] + width / 2 + (dy * i) / count,
      across: [-dy / length, dx / length],
    }));
  });
}

/** Average with the neighbors, so that the trail does not jump at obstacles and bends. */
function gentle(values: readonly number[], index: number): number {
  const near = values.slice(Math.max(0, index - 5), index + 6);
  return near.reduce((sum, value) => sum + value, 0) / near.length;
}

function stripAt({ width }: Road, x: number, y: number): Tile[] {
  const [column, row] = [Math.round(x - width / 2), Math.round(y - width / 2)];
  return Array.from({ length: width * width }, (_, i) => [column + (i % width), row + Math.floor(i / width)]);
}

/** Tiles whose center lies in the circle. Its edge is a little ragged. */
function tilesWithin([x, y]: Tile, radius: number): Tile[] {
  if (radius <= 0) return [];
  return around([Math.floor(x), Math.floor(y)], 2).filter(([column, row]) => {
    const ragged = radius > MIN_RADIUS ? 0.3 * scatter(column + 0.7, row) : 0;
    return Math.hypot(column + 0.5 - x, row + 0.5 - y) <= Math.max(Math.min(radius, MIN_RADIUS), radius - ragged);
  });
}

function around([column, row]: Tile, reach: number): Tile[] {
  const size = 2 * reach + 1;
  return Array.from({ length: size * size }, (_, i) => [
    column - reach + (i % size),
    row - reach + Math.floor(i / size),
  ]);
}

function distance([x, y]: Tile, targets: readonly Tile[]): number {
  return targets.reduce((least, [tx, ty]) => Math.min(least, Math.hypot(tx - x, ty - y)), Infinity);
}

/** Smooth value from 0 to 1 along a line. */
function noise(position: number, seed: number): number {
  const start = Math.floor(position);
  const share = position - start;
  const eased = share * share * (3 - 2 * share);
  return scatter(start, seed + 0.1) * (1 - eased) + scatter(start + 1, seed + 0.1) * eased;
}

const SIDES: readonly Tile[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];

function key([column, row]: Tile): string {
  return `${String(column)},${String(row)}`;
}
