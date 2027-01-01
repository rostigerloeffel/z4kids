import { describe, expect, it } from 'vitest';
import { OVERWORLD_TERRAIN } from '../tilesets/armm1998/terrain';
import { MAPS, PLACES } from './index';
import { createOverworld } from './overworld';
import { createAutumn } from './regions/autumn';
import { createDesert } from './regions/desert';
import { createSnow } from './regions/snow';
import type { Tile } from './terrain';

const TRAIL_FRAMES = new Set<number | undefined>([
  OVERWORLD_TERRAIN.fill.p,
  ...(OVERWORLD_TERRAIN.variants?.p?.frames ?? []),
]);
const LANDS = { overworld: createOverworld, snow: createSnow, desert: createDesert, autumn: createAutumn };

const lands = Object.entries(LANDS).flatMap(([id, create]) => {
  const [map, place] = [MAPS[id], PLACES[id]];
  if (!map || !place) return [];
  const isTrail = (column: number, row: number): boolean =>
    TRAIL_FRAMES.has(map.layers[0]?.[row]?.[column]) || map.layers.slice(2).some((stones) => (stones[row]?.[column] ?? -1) >= 0);
  const isTrailNear = ([column, row]: Tile, reach: number): boolean => {
    for (let r = Math.floor(row) - reach; r <= row + reach; r++) {
      for (let c = Math.floor(column) - reach; c <= column + reach; c++) if (isTrail(c, r)) return true;
    }
    return false;
  };
  const sceneOf = ([column, row]: Tile): number =>
    map.scenes.findIndex(
      ({ area }) =>
        column >= area.column &&
        column < area.column + area.columns &&
        row >= area.row &&
        row < area.row + area.rows,
    );
  const terrain = create();
  /** The middle of every road, one sample per tile. */
  const roads = terrain.roads.map(({ width, points }) =>
    points.slice(1).flatMap((to, index): Tile[] => {
      const from = points[index] ?? to;
      const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]), 1);
      return Array.from({ length: steps }, (_, step): Tile => [
        from[0] + ((to[0] - from[0]) * step) / steps + (width - 1) / 2,
        from[1] + ((to[1] - from[1]) * step) / steps + (width - 1) / 2,
      ]);
    }),
  );
  return [{ id, map, place, terrain, roads, isTrail, isTrailNear, sceneOf }];
});

describe('Trails', () => {
  it('exist in every land', () => {
    expect(lands.map(({ id }) => id)).toEqual(Object.keys(LANDS));
  });

  it.each(lands)('$id: cover clearly less than the planned roads', ({ terrain, isTrail }) => {
    let [planned, visible] = [0, 0];
    terrain.each((column, row) => {
      if (!terrain.isRoad(column, row)) return;
      planned++;
      if (isTrail(column, row)) visible++;
    });
    expect(visible / planned).toBeGreaterThan(0.4);
    expect(visible / planned).toBeLessThan(0.85);
  });

  it.each(lands)('$id: are interrupted, but never so long that one loses them', ({ roads, isTrailNear }) => {
    const gaps = roads.flatMap((road) => {
      const lengths: number[] = [];
      let length = 0;
      // The last tiles of a road may fade away.
      for (const tile of road.slice(0, -6)) {
        if (isTrailNear(tile, 2)) length = 0;
        else lengths.push(++length);
      }
      return lengths;
    });
    expect(Math.max(0, ...gaps)).toBeLessThanOrEqual(5);
    const holes = roads.flat().filter((tile) => !isTrailNear(tile, 1));
    expect(holes.length).toBeGreaterThan(0);
  });

  it.each(lands)('$id: lead visibly into the next scene', ({ roads, isTrailNear, sceneOf }) => {
    const lost = roads.flatMap((road) =>
      road.filter((tile, index) => {
        const next = road[index + 1];
        const isCrossing = next !== undefined && sceneOf(roundTile(next)) !== sceneOf(roundTile(tile));
        return isCrossing && !(isTrailNear(tile, 1) && isTrailNear(next, 1));
      }),
    );
    expect(lost).toEqual([]);
  });

  it.each(lands)('$id: reach every door', ({ place, terrain, isTrailNear }) => {
    const { doors, tileSize } = place;
    const lost = doors.filter(({ trigger }) => {
      const column = Math.floor((trigger.x + trigger.width / 2) / tileSize);
      const row = Math.floor(trigger.y / tileSize);
      // Nobody leaves a trail in the sand of a beach.
      return terrain.at(column, row) !== 's' && !isTrailNear([column, row], 2);
    });
    expect(lost.map(({ target }) => target.place)).toEqual([]);
  });

  it.each(lands)('$id: the strip of a road is free of obstacles, even where grass covers it', ({ map, terrain }) => {
    const landmarks = new Set<string>();
    map.props.forEach(({ prop, column, row }) => {
      prop.frames.forEach((line, dy) => {
        line.forEach((_, dx) => landmarks.add(`${String(column + dx)},${String(row + dy)}`));
      });
    });
    map.obstacles.forEach(({ tiles }) => {
      tiles.forEach(([column, row]) => landmarks.add(`${String(column)},${String(row)}`));
    });
    map.figures.forEach(({ column, row }) => landmarks.add(`${String(column)},${String(row)}`));
    const blocked: Tile[] = [];
    terrain.each((column, row) => {
      const isBuilt = landmarks.has(`${String(column)},${String(row)}`) || terrain.isCliff(column, row);
      if (terrain.isRoad(column, row) && !isBuilt && map.solid[row]?.[column] === true) blocked.push([column, row]);
    });
    expect(blocked).toEqual([]);
  });
});

function roundTile([column, row]: Tile): Tile {
  return [Math.floor(column), Math.floor(row)];
}
