import { fence, PROPS, jetty } from '../../tilesets/armm1998/props';
import { at, type SceneContent } from '../assemble';
import { bushGroup, flowerField, flowerPatch, flowerRow, rockGroup } from '../groups';

/** Coast in the south: a beach across the whole width, framed by two cliffs. */
export const COAST: readonly SceneContent[] = [
  {
    // Hut between forest and sea. Landmark: the pier.
    id: 'fishing-bay',
    area: { column: 0, row: 88, columns: 32, rows: 28 },
    grass: [{ column: 23, row: 2, columns: 6, rows: 5 }],
    meadows: [{ center: [25, 5], radiusX: 5, radiusY: 2.5 }],
    woods: [
      { column: 0, row: 2, columns: 6, rows: 16, density: 0.6, plateau: true },
      { column: 0, row: 0, columns: 8, rows: 4, density: 1 },
      { column: 10, row: 0, columns: 22, rows: 4, density: 0.9 },
      { column: 26, row: 4, columns: 6, rows: 4, density: 0.6 },
    ],
    clearings: [{ column: 11, row: 0, columns: 11, rows: 9 }],
    props: [
      ...at(PROPS.house, [12, 1]),
      ...at(jetty(8), [19, 16]),
      // The fisherman buys every catch.
      ...at(PROPS.fishBucket, [21, 20]),
      ...at(PROPS.barrels, [17, 4]),
      ...at(PROPS.crate, [20, 13], [21, 13], [21, 12], [21, 19]),
      ...at(PROPS.sack, [22, 13]),
      ...flowerRow([17, 6]),
      ...at(fence(4), [18, 2]),
      ...at(PROPS.waterRocks, [10, 20]),
      ...at(PROPS.waterStone, [13, 22], [28, 20]),
      ...at(PROPS.waterPebbles, [12, 20], [27, 22]),
      ...at(PROPS.stone, [6, 15]),
      ...at(PROPS.bush, [22, 8], [25, 9]),
      ...at(PROPS.tallBush, [23, 8]),
      ...at(PROPS.hedge, [26, 8]),
      ...at(PROPS.pebbles, [7, 16], [28, 14]),
      ...at(PROPS.trunk, [24, 14]),
      ...flowerPatch([23, 6]),
    ],
    figures: [{ person: 'ole', facing: 'down', column: 21, row: 22, stays: true, casts: 2 }],
    monsters: [{ kind: 'crab', tiles: [[6, 13], [8, 15], [10, 13]] }],
    goods: [{ kind: 'shell', tiles: [[24, 11], [12, 15]] }],
    // In sight of the pier, out of reach until something fetches them.
    coins: [[24, 21], [25, 21], [24, 22], [25, 22]],
  },
  {
    // The river reaches the sea. Landmark: the wide mouth, which can only be crossed further up.
    id: 'river-mouth',
    area: { column: 32, row: 88, columns: 44, rows: 28 },
    meadows: [
      { center: [15, 4], radiusX: 4, radiusY: 3 },
      { center: [36, 5], radiusX: 6, radiusY: 3 },
    ],
    woods: [
      { column: 0, row: 0, columns: 7, rows: 6, density: 0.8 },
      { column: 28, row: 0, columns: 16, rows: 4, density: 0.6 },
    ],
    props: [
      ...flowerField([13, 3], [35, 5]),
      ...bushGroup([12, 7], [30, 5]),
      ...rockGroup([30, 12]),
      ...at(PROPS.boulder, [39, 12]),
      ...at(PROPS.stones, [41, 13]),
      ...at(PROPS.trunk, [10, 13]),
      ...at(PROPS.pebbles, [13, 14], [35, 14], [4, 12]),
      ...at(PROPS.stone, [3, 14]),
      ...at(PROPS.waterRocks, [23, 18]),
      ...at(PROPS.waterStone, [26, 21], [8, 20]),
      ...at(PROPS.waterPebbles, [25, 19], [9, 21]),
      ...at(PROPS.lily, [24, 5]),
      ...at(PROPS.lilies, [23, 9]),
    ],
    monsters: [{ kind: 'crab', tiles: [[6, 12], [8, 14], [5, 14]] }, { kind: 'crab', tiles: [[36, 12], [37, 15], [34, 13]] }],
    // Felled, it bridges the last narrow spot of the river and joins both beaches.
    obstacles: [{ kind: 'notched-tree', at: [21, 2], across: 4 }],
  },
  {
    // End of the east road. Landmark: the cliff with the beach cave. A brook from the rock cuts it off,
    // the notched tree on its bank becomes the bridge.
    id: 'cliff-beach',
    area: { column: 76, row: 88, columns: 36, rows: 28 },
    meadows: [{ center: [6, 5], radiusX: 6, radiusY: 3 }],
    woods: [
      { column: 0, row: 0, columns: 14, rows: 4, density: 0.7 },
      { column: 20, row: 0, columns: 16, rows: 18, density: 0.6, plateau: true },
    ],
    clearings: [{ column: 5, row: 0, columns: 4, rows: 5 }],
    props: [
      ...at(PROPS.caveEntrance, [28, 7]),
      ...rockGroup([3, 11]),
      ...at(PROPS.stones, [30, 10]),
      ...at(PROPS.pebbles, [28, 13], [12, 14]),
      ...flowerField([0, 5]),
      ...bushGroup([11, 6]),
      // The coins show between the trees, but the only way to it starts behind the orchard in the north.
      ...at(PROPS.forestTree, [4, 0], [8, 0], [3, 2], [9, 2], [3, 4], [9, 4], [5, 5], [7, 5]),
      // A second row beside it, staggered so that its trunks end the room below the crowns of the first one
      ...at(PROPS.forestTree, [1, 1], [11, 1], [1, 3], [11, 3]),
      ...at(PROPS.stone, [3, 1], [8, 4]),
      ...at(PROPS.stones, [5, 4]),
      ...at(PROPS.flowersSmall, [5, 2]),
      ...at(PROPS.trunk, [14, 13]),
      ...at(PROPS.waterRocks, [27, 19]),
      ...at(PROPS.waterStone, [30, 21], [8, 21]),
      ...at(PROPS.waterPebbles, [26, 21], [10, 22]),
      ...at(PROPS.crate, [8, 12], [9, 12], [8, 11]),
    ],
    obstacles: [{ kind: 'notched-tree', at: [21, 11], across: 3 }],
    monsters: [{ kind: 'crab', tiles: [[16, 15], [19, 14], [17, 12]] }],
    goods: [{ kind: 'shell', tiles: [[10, 15]] }],
    coins: [[7, 2], [6, 3], [7, 3], [8, 3], [7, 4]],
  },
];
