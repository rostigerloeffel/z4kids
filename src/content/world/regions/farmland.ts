import { fence, PROPS } from '../../tilesets/armm1998/props';
import { at, type SceneContent } from '../assemble';
import { bushField, bushGroup, flowerField, flowerPatch, flowerRow, rockGroup } from '../groups';
import type { Tile } from '../terrain';

/** Bed in rows, the plants change every two rows. */
function crops(column: number, row: number, columns: number): readonly Tile[][] {
  return [0, 2, 4].map((offset) =>
    [0, 1].flatMap((line) =>
      Array.from({ length: columns }, (_, index): Tile => [column + index, row + offset + line]),
    ),
  );
}

function field(column: number, row: number, columns: number): SceneContent['props'] {
  const [first = [], second = [], third = []] = crops(column, row, columns);
  return [
    ...at(PROPS.cabbages, ...first),
    ...at(PROPS.corn, ...second),
    ...at(PROPS.tomatoes, ...third),
  ];
}

/** Farmland in the east: flat fields by the river, stony hills with a mine towards the south. */
export const FARMLAND: readonly SceneContent[] = [
  {
    // A farm with a barn, a bed, a berry field to harvest and a market stall by the road. Landmark: the market stall.
    id: 'farm',
    area: { column: 76, row: 28, columns: 36, rows: 32 },
    paths: [
      { column: 19, row: 12, columns: 12, rows: 5 },
      { column: 22, row: 11, columns: 3, rows: 1 },
    ],
    fields: [
      { column: 4, row: 21, columns: 8, rows: 6 },
      { column: 22, row: 21, columns: 8, rows: 6 },
    ],
    meadows: [{ center: [5, 4], radiusX: 5, radiusY: 3 }],
    woods: [
      { column: 32, row: 0, columns: 4, rows: 32, density: 1 },
      { column: 20, row: 0, columns: 12, rows: 4, density: 0.8 },
      { column: 0, row: 0, columns: 14, rows: 2, density: 0.8 },
      { column: 0, row: 29, columns: 14, rows: 3, density: 0.6 },
    ],
    props: [
      ...at(PROPS.house, [21, 6]),
      ...at(PROPS.closedHouse, [27, 7]),
      ...at(PROPS.stall, [6, 7]),
      ...at(PROPS.cabbageCrate, [4, 11]),
      ...at(PROPS.tomatoCrate, [11, 11]),
      ...at(PROPS.cornCrate, [12, 11]),
      ...at(PROPS.barrels, [29, 13]),
      ...at(PROPS.sack, [28, 12], [28, 13]),
      ...flowerRow([19, 10]),
      ...field(4, 21, 8),
      // Berry bushes, ripe for the sword
      ...bushField(22, 21, 8, 6),
      ...at(fence(10), [3, 19], [21, 19], [3, 28], [21, 28]),
      ...at(PROPS.tree, [1, 9], [1, 23], [30, 23]),
      ...flowerField([4, 3]),
      ...bushGroup([9, 4]),
      ...flowerPatch([12, 23], [13, 9], [20, 18]),
      ...at(PROPS.crate, [12, 26], [13, 26], [13, 25]),
    ],
    figures: [
      { person: 'karl', facing: 'down', column: 8, row: 13 },
      { person: 'lotte', facing: 'left', column: 27, row: 14 },
    ],
    hens: [[14, 14], [17, 15], [16, 18]],
    monsters: [{ kind: 'slime', tiles: [[6, 22], [9, 23], [7, 25]] }],
    // Lotte has drawn the butterflies on the flowers by the path. It can be seen from where she stands.
    goods: [{ kind: 'egg', tiles: [[3, 7], [13, 6], [32, 20]] }, { kind: 'pencil', tiles: [[22, 18]] }],
  },
  {
    // Orchard by the path, behind it the ground rises to the mine. Landmark: the tunnel in the hill.
    id: 'hills',
    area: { column: 76, row: 60, columns: 36, rows: 28 },
    paths: [{ column: 25, row: 11, columns: 6, rows: 3 }],
    meadows: [
      { center: [7, 6], radiusX: 6, radiusY: 5 },
      { center: [25, 21], radiusX: 4, radiusY: 3 },
    ],
    woods: [
      { column: 20, row: 0, columns: 14, rows: 10, density: 0.6, plateau: true },
      { column: 32, row: 0, columns: 4, rows: 28, density: 1 },
      { column: 20, row: 0, columns: 12, rows: 2, density: 1 },
      { column: 20, row: 24, columns: 12, rows: 4, density: 0.7 },
      { column: 0, row: 24, columns: 14, rows: 4, density: 0.7 },
    ],
    clearings: [{ column: 6, row: 22, columns: 2, rows: 6 }],
    props: [
      ...at(PROPS.caveEntrance, [27, 8]),
      ...at(PROPS.coal, [30, 10]),
      ...at(PROPS.coalSmall, [29, 10], [24, 10]),
      ...at(PROPS.crate, [31, 12], [31, 13], [30, 13]),
      ...at(PROPS.rocks, [20, 6]),
      ...rockGroup([28, 16], [5, 19]),
      ...at(PROPS.boulder, [22, 17], [10, 20]),
      ...at(PROPS.stones, [25, 18]),
      // Orchard: someone planted in rows here.
      ...at(PROPS.tree, [2, 3], [6, 3], [10, 3], [2, 7], [6, 7], [10, 7]),
      ...at(fence(12), [1, 11]),
      ...at(PROPS.cornCrate, [12, 5]),
      ...flowerPatch([4, 5], [8, 9]),
      ...flowerField([23, 20]),
      ...bushGroup([2, 21], [10, 17]),
      // A gap between these trees leads to hidden coins in the next scene.
      ...at(PROPS.forestTree, [4, 24], [8, 24], [4, 26], [8, 26]),
    ],
    // Two lead to the gap, the others lie behind the hill.
    coins: [[6, 23], [7, 25], [24, 2], [25, 2], [26, 2]],
    // The way to the mine and the autumn hills.
    obstacles: [{ kind: 'boulder', at: [27, 10] }],
    figures: [
      { person: 'bruno', facing: 'left', column: 29, row: 13 },
    ],
    monsters: [{ kind: 'stoneling', tiles: [[23, 19], [26, 20], [27, 18]] }, { kind: 'slime', tiles: [[4, 6], [8, 6]] }],
    goods: [{ kind: 'apple', tiles: [[5, 5], [9, 6], [12, 9]] }],
  },
];
