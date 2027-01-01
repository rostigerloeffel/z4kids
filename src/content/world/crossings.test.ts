import { describe, expect, it } from 'vitest';
import { CROSSING_DEPTH, LANE_LENGTH } from './borders';
import { MAPS, PLACES } from './index';
import { explore } from './journey';
import { createOverworld } from './overworld';
import { createAutumn } from './regions/autumn';
import { createDesert } from './regions/desert';
import { createSnow } from './regions/snow';
import { flood, key, near, type Tile } from './solver';
import type { TileArea } from './terrain';

const ROADS = { overworld: createOverworld(), snow: createSnow(), desert: createDesert(), autumn: createAutumn() };
const reached = explore().reached;

function contains({ column, row, columns, rows }: TileArea, [c, r]: Tile): boolean {
  return c >= column && c < column + columns && r >= row && r < row + rows;
}

const lands = Object.entries(ROADS).flatMap(([id, terrain]) => {
  const map = MAPS[id];
  return map ? [{ id, map, terrain }] : [];
});

describe('Crossings', () => {
  it.each(lands)('$id: no narrow lane runs along the border of a scene', ({ id, map, terrain }) => {
    const isFree = (tile: Tile): boolean => reached.get(id)?.has(key(tile)) ?? false;
    const lanes = map.scenes.flatMap(({ id: scene, area }) => {
      const { column, row, columns, rows } = area;
      // First tile of every side, the way along it and the way inwards.
      const sides: readonly (readonly [start: Tile, along: Tile, inward: Tile, length: number])[] = [
        [[column, row], [1, 0], [0, 1], columns],
        [[column, row + rows - 1], [1, 0], [0, -1], columns],
        [[column, row], [0, 1], [1, 0], rows],
        [[column + columns - 1, row], [0, 1], [-1, 0], rows],
      ];
      return sides.flatMap(([start, along, inward, length]) => {
        let run = 0;
        const found: string[] = [];
        for (let index = 0; index < length; index++) {
          const tile: Tile = [start[0] + along[0] * index, start[1] + along[1] * index];
          const beyond: Tile = [tile[0] - inward[0], tile[1] - inward[1]];
          const isCrossing = isFree(tile) && isFree(beyond) && !terrain.isRoad(...tile) && !terrain.isRoad(...beyond);
          const isRoomy = Array.from({ length: CROSSING_DEPTH }, (_, step): Tile => [
            tile[0] + inward[0] * step,
            tile[1] + inward[1] * step,
          ]).every(isFree);
          run = isCrossing && !isRoomy ? run + 1 : 0;
          if (run === LANE_LENGTH) found.push(`${scene} ${key(tile)}`);
        }
        return found;
      });
    });
    expect(lanes).toEqual([]);
  });

  it.each([
    { scene: 'cliff-beach', from: 'hills', land: 'overworld', treasure: [83, 91] },
    { scene: 'leaf-pond', from: 'autumn-hamlet', land: 'autumn', treasure: [40, 36] },
  ] as const)('treasure in $scene is only reached through a gap in $from', ({ scene, from, land, treasure }) => {
    const [map, place] = [MAPS[land], PLACES[land]];
    const areaOf = (id: string): TileArea | undefined => map?.scenes.find((other) => other.id === id)?.area;
    const [area, origin] = [areaOf(scene), areaOf(from)];
    if (!map || !area || !origin) throw new Error(`There is no way from "${from}" to "${scene}".`);
    expect([...map.coins, ...map.chests.map(({ tile }) => tile)].map(key)).toContain(key(treasure));
    const isFree = (tile: Tile): boolean => place?.solid[tile[1]]?.[tile[0]] === false;
    const pocket = flood(near(treasure), (tile) => isFree(tile) && contains(area, tile));
    const neighbours = [...pocket]
      .map((tile): Tile => {
        const [column = 0, row = 0] = tile.split(',').map(Number);
        return [column, row];
      })
      .flatMap(near)
      .filter((tile) => isFree(tile) && !pocket.has(key(tile)));
    expect(pocket.size).toBeLessThan(30);
    expect(neighbours.length).toBeGreaterThan(0);
    expect(neighbours.every((tile) => contains(origin, tile) && reached.get(land)?.has(key(tile)))).toBe(true);
  });
});
