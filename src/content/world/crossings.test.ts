import { describe, expect, it } from 'vitest';
import { CROSSING_DEPTH, LANE_LENGTH } from './borders';
import { MAPS } from './index';
import { explore } from './journey';
import { createOverworld } from './overworld';
import { createAutumn } from './regions/autumn';
import { createDesert } from './regions/desert';
import { createSnow } from './regions/snow';
import { key, type Tile } from './solver';

const ROADS = { overworld: createOverworld(), snow: createSnow(), desert: createDesert(), autumn: createAutumn() };
const reached = explore().reached;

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
});
