import { describe, expect, it } from 'vitest';
import { PROPS, type PlacedProp } from '../tilesets/armm1998/props';
import { at } from './assemble';
import { openCrowns, type Canopy } from './crowns';
import { MAPS } from './index';
import { flood, key, near, type Tile } from './solver';

const SIZE = 12;
const scenes = [{ area: { column: 0, row: 0, columns: SIZE, rows: SIZE } }];
const grid = (isMarked: (tile: Tile) => boolean): boolean[][] =>
  Array.from({ length: SIZE }, (_, row) => Array.from({ length: SIZE }, (__, column) => isMarked([column, row])));

/** `walls` are solid on their own, the trees come on top. */
function open(trees: readonly PlacedProp[], walls: (tile: Tile) => boolean = () => false, rest: Partial<Canopy> = {}): string[] {
  const isTree = ([c, r]: Tile): boolean => trees.some(({ column, row }) => c >= column && c < column + 2 && r >= row && r < row + 2);
  const canopy = { scenes, solid: grid((tile) => walls(tile) || isTree(tile)), ground: grid(walls), isBlocked: () => false, ...rest };
  return openCrowns(trees, canopy).map(key).sort();
}

describe('Crowns', () => {
  it('let one stand behind a tree, but not in its trunk', () => {
    expect(open(at(PROPS.forestTree, [5, 5]))).toEqual(['5,5', '6,5']);
  });

  it('stay closed below the trunk of another tree', () => {
    expect(open(at(PROPS.forestTree, [5, 3], [5, 5]))).toEqual(['5,3', '6,3']);
    expect(open(at(PROPS.forestTree, [5, 3], [6, 5]))).toEqual(['5,3', '6,3', '7,5']);
  });

  it('keep a row of trees closed', () => {
    const trees = at(PROPS.forestTree, [1, 5], [3, 5], [5, 5], [7, 5], [9, 5]);
    const opened = open(trees, ([column]) => column === 0 || column === SIZE - 1);
    expect(opened).toHaveLength(10);
  });

  it('never open a way through a wall', () => {
    // The wall ends at the crown on both sides, one row further down on the right.
    const wall = ([column, row]: Tile): boolean => (column < 5 && row === 5) || (column > 6 && row === 4);
    expect(open(at(PROPS.forestTree, [5, 5]), wall)).toEqual([]);
  });

  it('never open a way around a bush', () => {
    const wall = ([column, row]: Tile): boolean => (column < 5 && row === 5) || (column > 7 && row === 4);
    const isBlocked = (tile: Tile): boolean => key(tile) === '7,4';
    expect(open(at(PROPS.forestTree, [5, 5]), wall, { isBlocked })).toEqual([]);
  });

  it('stay closed over water and at the border of a scene', () => {
    expect(open(at(PROPS.forestTree, [5, 5]), () => false, { ground: grid(([, row]) => row === 5) })).toEqual([]);
    expect(open(at(PROPS.forestTree, [0, 5]))).toEqual(['1,5']);
  });
});

const lands = ['overworld', 'snow', 'desert', 'autumn'].flatMap((id) => {
  const map = MAPS[id];
  return map ? [{ id, map }] : [];
});

describe.each(lands)('Trees of $id', ({ map }) => {
  const isFree = ([column, row]: Tile): boolean => map.solid[row]?.[column] === false;
  const crowns = map.props.flatMap(({ prop, column, row }): Tile[] =>
    prop.footprint?.[0] === '^^' ? [[column, row], [column + 1, row]] : [],
  );
  const opened = crowns.filter(isFree);
  const names = new Set(opened.map(key));
  const withoutCrowns = (tile: Tile): boolean => isFree(tile) && !names.has(key(tile));

  it('mostly have room behind them', () => {
    const edge = crowns.filter(([column, row]) => withoutCrowns([column, row - 1]));
    expect(opened.length / edge.length).toBeGreaterThan(0.7);
  });

  it('open no way that is not there without them', () => {
    const areas = new Map<string, number>();
    map.solid.forEach((line, row) => {
      line.forEach((_, column) => {
        if (areas.has(key([column, row]))) return;
        flood([[column, row]], withoutCrowns).forEach((name) => areas.set(name, row * map.columns + column));
      });
    });
    const joining = opened.filter((crown) => {
      const around = [...flood([crown], (tile) => names.has(key(tile)))].flatMap((name) => {
        const [column = 0, row = 0] = name.split(',').map(Number);
        return near([column, row]).flatMap((tile) => areas.get(key(tile)) ?? []);
      });
      return new Set(around).size > 1;
    });
    expect(joining.map(key)).toEqual([]);
  });
});
