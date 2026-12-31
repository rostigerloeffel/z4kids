import { PROPS } from '../tilesets/armm1998/props';
import { at, type PlacedProp } from './assemble';
import type { Tile } from './terrain';

/** Ready-made small groups: a main thing with companions. The position is the top left corner. */
type Group = (...positions: readonly Tile[]) => PlacedProp[];

function group(build: (column: number, row: number) => PlacedProp[]): Group {
  return (...positions) => positions.flatMap(([column, row]) => build(column, row));
}

/** 2 x 2 tiles. */
export const flowerPatch = group((c, r) => [
  ...at(PROPS.flowersDense, [c, r]),
  ...at(PROPS.flowers, [c + 1, r]),
  ...at(PROPS.flowersSmall, [c, r + 1]),
]);

/** 3 x 3 tiles. */
export const flowerField = group((c, r) => [
  ...at(PROPS.flowersDense, [c + 1, r], [c, r + 1]),
  ...at(PROPS.flowers, [c + 1, r + 1], [c + 2, r + 2]),
  ...at(PROPS.flowersPair, [c + 2, r + 1]),
  ...at(PROPS.flowersSmall, [c + 1, r + 2]),
]);

/** 3 x 1 tiles, for house walls. */
export const flowerRow = group((c, r) => [
  ...at(PROPS.flowersPair, [c, r]),
  ...at(PROPS.flowersDense, [c + 1, r]),
  ...at(PROPS.flower, [c + 2, r]),
]);

/** 3 x 3 tiles, for the foot of cliffs. */
export const rockGroup = group((c, r) => [
  ...at(PROPS.rocks, [c, r]),
  ...at(PROPS.stone, [c + 2, r + 1]),
  ...at(PROPS.pebbles, [c + 1, r + 2]),
]);

/** 3 x 2 tiles. */
export const bushGroup = group((c, r) => [
  ...at(PROPS.bush, [c + 1, r]),
  ...at(PROPS.hedge, [c, r + 1]),
  ...at(PROPS.flowers, [c + 2, r + 1]),
]);
