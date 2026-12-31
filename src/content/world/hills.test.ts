import { describe, expect, it } from 'vitest';
import { PROPS } from '../tilesets/armm1998/props';
import { carveHills } from './hills';
import { MAPS } from './index';
import { createOverworld } from './overworld';
import { createAutumn } from './regions/autumn';
import { createDesert } from './regions/desert';
import { createSnow } from './regions/snow';
import { Terrain } from './terrain';

const nothing = (): boolean => false;
const lands = Object.entries({
  overworld: createOverworld,
  snow: createSnow,
  desert: createDesert,
  autumn: createAutumn,
}).map(([id, create]) => ({ id, create }));

function carved(isOccupied: (tile: readonly [number, number]) => boolean = nothing): Terrain {
  const terrain = new Terrain(40, 30, '.');
  terrain.raise({ column: 10, row: 8, columns: 14, rows: 9 });
  carveHills(terrain, isOccupied);
  return terrain;
}

describe('Hills', () => {
  it('lose their corners but keep their core', () => {
    const terrain = carved();
    expect(terrain.height(10, 8) + terrain.height(23, 8) + terrain.height(10, 16) + terrain.height(23, 16)).toBe(0);
    expect(terrain.height(16, 12)).toBe(1);
  });

  it('keep the wall where an object leans against it', () => {
    const terrain = carved(([column, row]) => column === 12 && (row === 17 || row === 18));
    expect([11, 12, 13].map((column) => terrain.height(column, 16))).toEqual([1, 1, 1]);
  });

  it.each(lands)('$id: only grow at the sides of the world', ({ create }) => {
    const [plan, terrain] = [create(), create()];
    carveHills(terrain, nothing);
    const grown: string[] = [];
    let missing = 0;
    terrain.each((column, row) => {
      const difference = terrain.height(column, row) - plan.height(column, row);
      if (difference > 0 && Math.min(column, terrain.columns - 1 - column) > 12) grown.push(`${String(column)},${String(row)}`);
      if (difference < 0) missing++;
    });
    expect(grown).toEqual([]);
    expect(missing).toBeGreaterThan(50);
  });

  it.each(lands)('$id: every cave entrance lies in a wall', ({ id }) => {
    const map = MAPS[id];
    const entrances = map?.props.filter(({ prop }) => prop === PROPS.caveEntrance) ?? [];
    expect(entrances.length).toBeGreaterThan(0);
    // Beside the entrance the wall continues, below it one can stand.
    const loose = entrances.filter(
      ({ column, row }) =>
        !(
          [column - 1, column + 1].every((c) => map?.solid[row]?.[c] && map.solid[row + 1]?.[c]) &&
          map?.solid[row + 2]?.[column] === false
        ),
    );
    expect(loose).toEqual([]);
  });
});
