import { describe, expect, it } from 'vitest';
import { LAND_IDS, MAPS } from './index';
import { explore } from './journey';
import { key, near, type Tile } from './solver';

/** Shorter gaps in the rock are no cleft. */
const LENGTH = 3;
/** How many steps behind it the treasure may lie. */
const BEHIND = 12;

const lands = LAND_IDS.flatMap((id) => {
  const map = MAPS[id];
  return map ? [{ id, map }] : [];
});

describe('Clefts', () => {
  it.each(lands)('$id: a narrow way between two cliffs leads to something', ({ id, map }) => {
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

    const leadsToTreasure = (cleft: readonly Tile[]): boolean => {
      const seen = new Set(cleft.map(key));
      let edge = cleft;
      for (let step = 0; step <= BEHIND; step++) {
        if (edge.some((tile) => treasure.has(key(tile)))) return true;
        edge = edge.flatMap(near).filter((tile) => {
          const id = key(tile);
          if (seen.has(id) || !(reached.has(id) || treasure.has(id))) return false;
          seen.add(id);
          return true;
        });
      }
      return false;
    };

    const empty: string[] = [];
    for (const way of [[0, 1], [1, 0]] as const) {
      for (let row = 0; row < map.rows; row++) {
        for (let column = 0; column < map.columns; column++) {
          if (isNarrow([column - way[0], row - way[1]], way)) continue;
          const cleft: Tile[] = [];
          for (let tile: Tile = [column, row]; isNarrow(tile, way); tile = [tile[0] + way[0], tile[1] + way[1]]) cleft.push(tile);
          if (cleft.length >= LENGTH && !leadsToTreasure(cleft)) empty.push(cleft.map(key).join(' '));
        }
      }
    }
    expect(empty).toEqual([]);
  });
});
