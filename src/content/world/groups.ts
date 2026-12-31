import { PROPS, type Prop } from '../tilesets/armm1998/props';
import { at, type PlacedProp } from './assemble';
import { scatter, type Tile } from './terrain';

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

/** Bushes grow as they like: `b` single, `H` two wide, `T` two tall, `f` `s` `d` flowers. */
const THICKETS = [
  ['.b.', 'Hhf'],
  ['T.b', 't.f'],
  ['Hhs', '.b.'],
  ['bdT', '.st'],
  ['fTb', '.t.'],
  ['b.f', 'sHh'],
  ['.Tb', 'bt.'],
  ['Hh.', 'f.b'],
] as const;
const THICKET_PROPS = new Map([
  ['b', PROPS.bush],
  ['H', PROPS.hedge],
  ['T', PROPS.tallBush],
  ['f', PROPS.flowers],
  ['s', PROPS.flowersSmall],
  ['d', PROPS.flowersDense],
]);

/** 3 x 2 tiles, a different thicket in every place. */
export const bushGroup = group((c, r) => {
  const thicket = THICKETS[Math.floor(scatter(c + 0.4, r) * THICKETS.length)] ?? THICKETS[0];
  return drawProps(thicket, THICKET_PROPS, c, r);
});

function drawProps(
  plan: readonly string[],
  props: ReadonlyMap<string, Prop>,
  column: number,
  row: number,
): PlacedProp[] {
  return plan.flatMap((line, dy) =>
    Array.from(line).flatMap((symbol, dx) => {
      const prop = props.get(symbol);
      return prop ? at(prop, [column + dx, row + dy]) : [];
    }),
  );
}

/** Rows of bushes to harvest with a free row in between. Belongs on a field of soil. */
export function bushField(column: number, row: number, columns: number, rows: number): PlacedProp[] {
  return Array.from({ length: Math.ceil(rows / 2) }, (_, line) =>
    Array.from({ length: columns }, (__, index): Tile => [column + index, row + 2 * line]),
  ).flatMap((tiles) => at(PROPS.bush, ...tiles));
}

/** Hedge around a hidden place of `columns` x `rows` tiles. Whoever wants in has to cut a gap. */
export function hedgeRing(column: number, row: number, columns: number, rows: number): PlacedProp[] {
  return at(PROPS.bush, ...ringTiles(column, row, columns, rows));
}

/** The same of bare branches, only fire opens it. */
export function thicketRing(column: number, row: number, columns: number, rows: number): PlacedProp[] {
  return ringTiles(column, row, columns, rows).flatMap((tile, index) =>
    at(index % 2 === 0 ? PROPS.thicket : PROPS.thicketWide, tile),
  );
}

/** The same of icicles, only fire melts them. */
export function icicleRing(column: number, row: number, columns: number, rows: number): PlacedProp[] {
  return at(PROPS.iceSpikes, ...ringTiles(column, row, columns, rows));
}

function ringTiles(column: number, row: number, columns: number, rows: number): Tile[] {
  const tiles: Tile[] = [];
  for (let c = -1; c <= columns; c++) {
    for (let r = -1; r <= rows; r++) {
      const [isSide, isEnd] = [c === -1 || c === columns, r === -1 || r === rows];
      // Without its corners it looks grown and is just as tight.
      if (isSide !== isEnd) tiles.push([column + c, row + r]);
    }
  }
  return tiles;
}
