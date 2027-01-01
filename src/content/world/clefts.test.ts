import { describe, expect, it } from 'vitest';
import { LAND_IDS, MAPS } from './index';
import { explore } from './journey';
import { key, type Tile } from './solver';

/** Shorter gaps in the rock are no cleft. */
const LENGTH = 3;

const lands = LAND_IDS.flatMap((id) => {
  const map = MAPS[id];
  return map ? [{ id, map }] : [];
});

describe('Clefts', () => {
  it.each(lands)('$id: a narrow way between two cliffs hides something', ({ id, map }) => {
    const reached = explore().reached.get(id) ?? new Set<string>();
    const covered = new Set(
      map.props.flatMap(({ prop, column, row }) =>
        prop.frames.flatMap((line, dy) => line.map((_, dx) => key([column + dx, row + dy]))),
      ),
    );
    const treasure = new Set([...map.coins, ...[...map.chests, ...map.goods].map(({ tile }) => tile)].map(key));
    const isRock = ([column, row]: Tile): boolean =>
      map.solid[row]?.[column] === true && map.low[row]?.[column] === false && !covered.has(key([column, row])) && !treasure.has(key([column, row]));
    const isNarrow = ([column, row]: Tile, [dx, dy]: Tile): boolean =>
      (reached.has(key([column, row])) || treasure.has(key([column, row]))) &&
      isRock([column - dy, row - dx]) &&
      isRock([column + dy, row + dx]);

    const empty: string[] = [];
    for (const way of [[0, 1], [1, 0]] as const) {
      for (let row = 0; row < map.rows; row++) {
        for (let column = 0; column < map.columns; column++) {
          if (isNarrow([column - way[0], row - way[1]], way)) continue;
          const cleft: string[] = [];
          for (let tile: Tile = [column, row]; isNarrow(tile, way); tile = [tile[0] + way[0], tile[1] + way[1]]) cleft.push(key(tile));
          if (cleft.length >= LENGTH && !cleft.some((tile) => treasure.has(tile))) empty.push(cleft.join(' '));
        }
      }
    }
    expect(empty).toEqual([]);
  });
});
