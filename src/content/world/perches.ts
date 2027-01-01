import type { Point } from '../../core/place';
import { PROPS, type Prop } from '../tilesets/armm1998/props';
import { TILE_SIZE, tileCenter, type PlaceMap } from './assemble';
import type { Tile } from './terrain';

/** Insects sit right on them. */
const BLOSSOMS = new Set<Prop>([
  PROPS.flowers, PROPS.flower, PROPS.flowersDense, PROPS.flowersSmall, PROPS.flowersPair,
  PROPS.cabbages, PROPS.corn, PROPS.tomatoes,
]);
/** Insects sit on the ground at their foot, on top of them nobody would reach them. */
const SEATS = new Set<Prop>([
  PROPS.stump, PROPS.trunk, PROPS.rocks, PROPS.boulder, PROPS.stone, PROPS.stones, PROPS.tree, PROPS.magicTree, PROPS.cactus, PROPS.smallCactus,
  PROPS.caveRocks, PROPS.caveStone, PROPS.crystalBlue, PROPS.crystalPink, PROPS.crystalBlueSmall, PROPS.crystalPinkSmall, PROPS.glowShrooms, PROPS.glowShroom,
  PROPS.coral, PROPS.seaweed, PROPS.starfish,
]);
/** How close to the edge of the free tile, so that it still seems to belong to what stands there. */
const FOOT = 3;

/** Where insects like to sit: on flowers, and in front of and beside trunks, stones and trees. Always on ground one can walk on. */
export function perchesOf({ props, solid, water }: Pick<PlaceMap, 'props' | 'solid' | 'water'>): Point[] {
  const isFree = ([column, row]: Tile): boolean => solid[row]?.[column] === false && water[row]?.[column] !== true;
  return props.flatMap(({ prop, column, row }): Point[] => {
    if (BLOSSOMS.has(prop)) return isFree([column, row]) ? [tileCenter(column, row)] : [];
    if (!SEATS.has(prop)) return [];
    const below = row + prop.frames.length;
    const width = prop.frames[0]?.length ?? 0;
    const inFront = Array.from({ length: width }, (_, index): Tile => [column + index, below]).filter(isFree);
    const [left, right]: Tile[] = [[column - 1, below - 1], [column + width, below - 1]];
    return [
      ...inFront.map((tile) => ({ x: tileCenter(...tile).x, y: below * TILE_SIZE + FOOT })),
      ...(left && isFree(left) ? [{ x: column * TILE_SIZE - FOOT, y: tileCenter(...left).y }] : []),
      ...(right && isFree(right) ? [{ x: (column + width) * TILE_SIZE + FOOT, y: tileCenter(...right).y }] : []),
    ];
  });
}
