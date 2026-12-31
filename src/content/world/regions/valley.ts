import { fence, PROPS, jetty, woodenBridge } from '../../tilesets/armm1998/props';
import { at, type SceneContent } from '../assemble';
import { bushGroup, flowerField, flowerPatch, flowerRow, rockGroup } from '../groups';

/** River valley in the middle: the village at the crossroads, open meadows below. */
export const VALLEY: readonly SceneContent[] = [
  {
    // Village for about 20 people: five houses around a square, shop by the main road, vegetable garden.
    // Landmark: fountain on the crossroads.
    id: 'village',
    area: { column: 32, row: 28, columns: 44, rows: 32 },
    paths: [
      { column: 12, row: 11, columns: 13, rows: 8 },
      // Northern lane with branches to the doors
      { column: 4, row: 9, columns: 22, rows: 2 },
      { column: 4, row: 8, columns: 3, rows: 1 },
      { column: 11, row: 7, columns: 3, rows: 2 },
      { column: 23, row: 8, columns: 3, rows: 1 },
      // Southern lane
      { column: 5, row: 25, columns: 24, rows: 2 },
      { column: 5, row: 24, columns: 3, rows: 1 },
      { column: 26, row: 24, columns: 3, rows: 1 },
    ],
    // Vegetable garden
    fields: [{ column: 11, row: 21, columns: 4, rows: 2 }],
    meadows: [
      { center: [40, 7], radiusX: 4, radiusY: 4 },
      { center: [40, 25], radiusX: 4, radiusY: 4 },
      { center: [24, 29.5], radiusX: 5, radiusY: 2 },
    ],
    woods: [
      { column: 0, row: 0, columns: 3, rows: 13, density: 1 },
      { column: 0, row: 19, columns: 3, rows: 13, density: 1 },
      { column: 3, row: 28, columns: 13, rows: 4, density: 0.7 },
      { column: 38, row: 0, columns: 6, rows: 12, density: 0.7 },
      { column: 38, row: 19, columns: 6, rows: 13, density: 0.7 },
    ],
    clearings: [{ column: 38, row: 5, columns: 4, rows: 5 }],
    props: [
      ...at(PROPS.fountain, [17, 14]),
      ...at(PROPS.stoneBridge, [31, 13]),
      ...at(PROPS.stoneRampWest, [30, 14]),
      ...at(PROPS.stoneRampEast, [35, 14]),
      ...at(PROPS.house, [3, 3], [22, 3], [4, 19]),
      ...at(PROPS.closedHouse, [10, 2], [25, 19]),
      // House of the hero
      ...flowerRow([7, 8]),
      ...at(PROPS.barrels, [8, 6]),
      ...at(PROPS.bush, [2, 7]),
      // House of the neighbour
      ...at(PROPS.flowerPot, [10, 7], [14, 7]),
      // Shop with goods in front of the door
      ...at(PROPS.cornCrate, [27, 6]),
      ...at(PROPS.tomatoCrate, [28, 6]),
      ...at(PROPS.crates, [20, 6]),
      ...at(PROPS.sack, [27, 9]),
      // Square
      ...at(PROPS.bench, [13, 12], [21, 12]),
      ...at(PROPS.flowerPot, [12, 18], [24, 18], [24, 11]),
      ...bushGroup([26, 11]),
      // South side with garden
      ...at(PROPS.cabbages, [11, 21], [12, 21]),
      ...at(PROPS.tomatoes, [13, 21], [14, 21]),
      ...at(PROPS.corn, [11, 22], [12, 22], [13, 22], [14, 22]),
      ...at(fence(4), [11, 20]),
      ...at(PROPS.sack, [10, 22]),
      ...flowerRow([8, 24], [22, 24]),
      ...at(PROPS.barrels, [30, 22]),
      ...at(PROPS.tree, [21, 21], [8, 12], [28, 29], [21, 0], [15, 0]),
      ...flowerPatch([5, 12], [28, 1], [30, 28]),
      // River bank and east side
      ...at(PROPS.waterStone, [33, 8]),
      ...at(PROPS.lily, [33, 24], [34, 26]),
      ...rockGroup([36, 10]),
      ...flowerField([39, 6]),
      ...bushGroup([36, 20]),
    ],
    figures: [
      { person: 'jonas', facing: 'down', column: 22, row: 14 },
      { person: 'rosa', facing: 'right', column: 15, row: 23 },
      { person: 'hilde', facing: 'left', column: 26, row: 15 },
      { person: 'ben', facing: 'down', column: 8, row: 10 },
    ],
    coins: [[1, 12], [30, 5], [41, 8], [9, 27], [26, 27]],
  },
  {
    // The river bends and has left an oxbow in the east. People rest and fish here,
    // nobody builds because of the floods. Landmark: wooden bridge between the meadows.
    id: 'river-meadows',
    area: { column: 32, row: 60, columns: 44, rows: 28 },
    meadows: [
      { center: [16, 11], radiusX: 4, radiusY: 3 },
      { center: [15, 24], radiusX: 4, radiusY: 3 },
      { center: [39, 6], radiusX: 3, radiusY: 4 },
    ],
    woods: [
      { column: 0, row: 0, columns: 7, rows: 19, density: 0.85 },
      { column: 0, row: 23, columns: 7, rows: 5, density: 0.85 },
      { column: 28, row: 24, columns: 16, rows: 4, density: 0.7 },
      { column: 37, row: 0, columns: 7, rows: 13, density: 0.55 },
    ],
    // Gap in the riverside forest, otherwise the trees stand in a straight row
    clearings: [{ column: 35, row: 26, columns: 2, rows: 2 }],
    props: [
      ...at(woodenBridge(5), [25, 6]),
      // Grove in the fork of the path
      ...at(PROPS.tree, [12, 5], [14, 6], [17, 4]),
      ...flowerPatch([19, 5]),
      // Resting place at the bridgehead
      ...at(PROPS.bench, [31, 11]),
      ...at(PROPS.tree, [34, 10]),
      ...bushGroup([36, 11], [28, 2]),
      ...flowerPatch([36, 3]),
      ...at(PROPS.waterRocks, [32, 7]),
      ...at(PROPS.waterPebbles, [31, 8]),
      // Flower meadow on the west bank, water lilies in the calm inner bend
      ...flowerField([14, 9]),
      ...at(PROPS.tree, [16, 13]),
      ...at(PROPS.lilies, [20, 13]),
      ...at(PROPS.lily, [19, 14]),
      ...at(PROPS.lilySmall, [20, 15]),
      ...at(PROPS.waterStone, [23, 8]),
      // Felled tree to rest on
      ...at(PROPS.stump, [14, 17]),
      ...at(PROPS.trunk, [15, 19]),
      ...at(PROPS.flowersSmall, [16, 18]),
      // Blooming corner in the southwest
      ...flowerField([15, 22]),
      ...bushGroup([14, 23]),
      // Stony east bank on the outer bend
      ...rockGroup([25, 20]),
      ...at(PROPS.waterStone, [23, 20]),
      ...at(PROPS.waterPebbles, [24, 21]),
      ...flowerPatch([24, 15]),
      // Oxbow with fishing pier
      ...at(jetty(3), [34, 21]),
      ...at(PROPS.sack, [37, 20]),
      ...bushGroup([26, 18]),
      ...flowerPatch([35, 18], [35, 26]),
      ...at(PROPS.lilies, [31, 21]),
      ...at(PROPS.lilySmall, [32, 22]),
      ...at(PROPS.lily, [40, 22], [39, 23]),
    ],
    figures: [{ person: 'finn', facing: 'down', column: 36, row: 22 }],
    monsters: [{ kind: 'slime', tiles: [[15, 9], [17, 12], [13, 11]] }, { kind: 'slime', tiles: [[14, 22], [17, 24]] }],
    goods: [{ kind: 'ball', tiles: [[19, 25]] }, { kind: 'flower', tiles: [[22, 5], [37, 13], [30, 4]] }],
    coins: [[18, 11], [35, 22], [17, 26], [22, 5]],
  },
];
