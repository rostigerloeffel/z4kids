import { describe, expect, it } from 'vitest';
import { PROPS, type Prop } from '../tilesets/armm1998/props';
import { CLIFF_FRAMES } from '../tilesets/armm1998/terrain';
import { MAPS } from './index';

const lands = ['overworld', 'snow', 'desert', 'autumn'].flatMap((id) => {
  const map = MAPS[id];
  return map ? [{ id, map }] : [];
});
const TREES = new Set<Prop>([PROPS.forestTree, PROPS.magicTree, PROPS.pine]);

/** Longest run of tiles in a row for which `is` holds. */
function longest(columns: number, rows: number, is: (column: number, row: number) => boolean): number {
  let best = 0;
  for (let row = 0; row < rows; row++) {
    for (let column = 0, length = 0; column < columns; column++) {
      length = is(column, row) ? length + 1 : 0;
      best = Math.max(best, length);
    }
  }
  return best;
}

// Whatever people have built may be straight, nature never is.
describe('Nature', () => {
  it.each(lands)('$id', ({ map }) => {
    const trees = new Set(map.props.filter(({ prop }) => TREES.has(prop)).flatMap(({ column, row }) => [`${String(column)},${String(row)}`, `${String(column + 1)},${String(row)}`]));
    const wall = (c: number, r: number): boolean => CLIFF_FRAMES.wall.flat().some((f) => f === map.layers[0]?.[r]?.[c]);
    const water = (c: number, r: number): boolean => map.low[r]?.[c] === true;
    // One screen is 16 tiles wide.
    expect(longest(map.columns, map.rows, (c, r) => trees.has(`${String(c)},${String(r)}`)), 'trees').toBeLessThanOrEqual(12);
    expect(longest(map.columns, map.rows, (c, r) => wall(c, r) && !wall(c, r + 1)), 'cliff').toBeLessThanOrEqual(14);
    expect(longest(map.columns, map.rows, (c, r) => water(c, r) && !water(c, r - 1)), 'northern shore').toBeLessThanOrEqual(10);
    expect(longest(map.columns, map.rows - 1, (c, r) => water(c, r) && !water(c, r + 1)), 'southern shore').toBeLessThanOrEqual(10);
  });
});
