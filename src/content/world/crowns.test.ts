import { describe, expect, it } from 'vitest';
import { PROPS, type PlacedProp } from '../tilesets/armm1998/props';
import { CLIFF_FRAMES } from '../tilesets/armm1998/terrain';
import { at } from './assemble';
import { arrangeTrees, type Canopy } from './crowns';
import { MAPS } from './index';
import { explore } from './journey';
import { key, near, type Tile } from './solver';

const SIZE = 12;
const scenes = [{ area: { column: 0, row: 0, columns: SIZE, rows: SIZE } }];
const grid = (isMarked: (tile: Tile) => boolean): boolean[][] =>
  Array.from({ length: SIZE }, (_, row) => Array.from({ length: SIZE }, (__, column) => isMarked([column, row])));

/** `walls` are solid on their own, the trees come on top. */
function arrange(trees: readonly PlacedProp[], walls: (tile: Tile) => boolean = () => false, rest: Partial<Canopy> = {}) {
  const isTree = ([c, r]: Tile): boolean => trees.some(({ column, row }) => c >= column && c < column + 2 && r >= row && r < row + 2);
  const canopy: Canopy = {
    scenes,
    solid: grid((tile) => walls(tile) || isTree(tile)),
    ground: grid(walls),
    isBlocked: () => false,
    canGrow: () => true,
    isUsed: () => true,
    opensLater: () => false,
    isTarget: () => false,
    ...rest,
  };
  const { trees: arranged, opened } = arrangeTrees(trees, [], canopy);
  return { trees: arranged, opened: opened.map(key).sort() };
}

describe('Trees', () => {
  it('have room behind them, only the trunk stops anybody', () => {
    expect(arrange(at(PROPS.forestTree, [5, 5]))).toMatchObject({ opened: ['5,5', '6,5'] });
  });

  // The wall ends at the crown on both sides, one row further up on the right.
  const wall = ([column, row]: Tile): boolean => (column < 5 && row === 5) || (column > 6 && row === 4);

  it('grow a second, staggered row instead of opening a way', () => {
    const column = at(PROPS.forestTree, [5, 0], [5, 2], [5, 4], [5, 6], [5, 8], [5, 10]);
    const { trees, opened } = arrange(column);
    const trunks = new Set(trees.filter(({ prop }) => prop !== PROPS.boulder).flatMap(({ prop, column: c, row: r }) => [c, c + 1].map((x) => key([x, r + prop.frames.length - 1]))));
    expect(trees.length).toBeGreaterThan(column.length);
    opened.forEach((crown) => {
      expect(trunks).not.toContain(crown);
    });
    const taken = trees.flatMap(({ prop, column: c, row: r }) => prop.frames.flatMap((line, dy) => line.map((_, dx) => key([c + dx, r + dy]))));
    expect(new Set(taken).size, 'no tree covers another one').toBe(taken.length);
  });

  it('never open a way through a wall', () => {
    expect(arrange(at(PROPS.forestTree, [5, 5]), wall).opened).not.toContain('5,5');
  });

  it('never open a way around a bush', () => {
    const isBlocked = (tile: Tile): boolean => key(tile) === '7,4';
    const { opened } = arrange(at(PROPS.forestTree, [5, 5]), (tile) => wall(tile) && !isBlocked(tile), { isBlocked });
    expect(opened).not.toContain('5,5');
  });

  it('never open a way to a chest', () => {
    // Walls all around the chest beside the crown
    const isTarget = (tile: Tile): boolean => key(tile) === '7,5';
    const walls = (tile: Tile): boolean => isTarget(tile) || ['7,4', '8,5', '7,6'].includes(key(tile));
    expect(arrange(at(PROPS.forestTree, [5, 5]), walls, { isTarget }).opened).not.toContain('6,5');
  });

  it('give way to a rock where no other tree can grow', () => {
    expect(arrange(at(PROPS.forestTree, [5, 5]), wall, { canGrow: () => false }).trees).toEqual(at(PROPS.boulder, [5, 5]));
  });

  it('stay closed over cliffs and water', () => {
    expect(arrange(at(PROPS.forestTree, [5, 5]), ([, row]) => row === 5)).toMatchObject({ opened: [] });
  });
});

const { top, side, brink, wall: walls } = CLIFF_FRAMES;
const EDGES = new Set<number>([...top, side[0], side[2], ...brink, ...walls.flat()]);
const everything = explore().reached;
const lands = ['overworld', 'snow', 'desert', 'autumn'].flatMap((id) => {
  const map = MAPS[id];
  return map ? [{ id, map }] : [];
});

it.each(lands)('no crown of $id stops anybody without showing why', ({ id, map }) => {
  const covered = new Set(
    map.props.flatMap(({ prop, column, row }) =>
      (prop.footprint ?? []).flatMap((line, dy) => Array.from(line).flatMap((mark, dx) => (mark === '#' ? [key([column + dx, row + dy])] : []))),
    ),
  );
  // They open together with the obstacle.
  const isNotched = (tile: Tile): boolean => map.obstacles.some(({ tiles }) => tiles.slice(2).some((other) => key(other) === key(tile)));
  const isCliff = ([column, row]: Tile): boolean => map.layers.some((layer) => EDGES.has(layer[row]?.[column] ?? -1));
  const odd = map.props
    .filter(({ prop }) => prop.footprint?.[0] === '^^')
    .flatMap(({ column, row }): Tile[] => [[column, row], [column + 1, row]])
    .concat(map.obstacles.filter(({ kind }) => kind === 'notched-tree').flatMap(({ tiles }) => tiles.slice(0, 2)))
    .filter((tile) => map.solid[tile[1]]?.[tile[0]] && !covered.has(key(tile)) && !isCliff(tile) && !isNotched(tile))
    .filter((tile) => near(tile).some((next) => everything.get(id)?.has(key(next))));
  expect(odd.map(key)).toEqual([]);
});
