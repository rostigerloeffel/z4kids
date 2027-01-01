import { fencedBed, frontGarden, jetty, paving, plankBridge, PROPS, woodenBridge } from '../../tilesets/armm1998/props';
import { at, type SceneContent } from '../assemble';
import { bushGroup, flowerField, flowerPatch, rockGroup } from '../groups';

/** River valley in the middle: the village at the crossroads, open meadows below. */
export const VALLEY: readonly SceneContent[] = [
  {
    // Village for about 20 people, the place to come back to. Five houses around a square, everybody
    // knows theirs by the color of the roof and the flowers in the front garden: the hero lives under
    // the blue one, the tailor under the red one, the shop is yellow, the elder purple and the herbalist
    // by the river green. Landmark: fountain on the crossroads, the weathercock beside it.
    // To find out: the cock opens the garden across the river, bombs open the shed, and the hens strike back.
    id: 'village',
    area: { column: 32, row: 28, columns: 44, rows: 32 },
    paths: [
      // Square
      { column: 12, row: 11, columns: 13, rows: 8 },
      // From the doors through the gardens to the road
      { column: 5, row: 8, columns: 1, rows: 3 },
      { column: 4, row: 11, columns: 3, rows: 3 },
      { column: 12, row: 7, columns: 1, rows: 4 },
      { column: 23, row: 8, columns: 1, rows: 3 },
      { column: 27, row: 24, columns: 1, rows: 3 },
      // Yard of the shed
      { column: 11, row: 23, columns: 5, rows: 2 },
      // Southern lane
      { column: 5, row: 27, columns: 24, rows: 2 },
      // To the garden across the river
      { column: 39, row: 11, columns: 3, rows: 3 },
    ],
    // Vegetables of the elder
    fields: [{ column: 4, row: 24, columns: 5, rows: 2 }],
    meadows: [
      { center: [40, 25], radiusX: 4, radiusY: 4 },
      { center: [11, 30], radiusX: 4, radiusY: 2 },
    ],
    woods: [
      { column: 0, row: 0, columns: 3, rows: 13, density: 1 },
      { column: 0, row: 19, columns: 3, rows: 13, density: 1 },
      { column: 3, row: 29, columns: 7, rows: 3, density: 0.7 },
      { column: 36, row: 0, columns: 8, rows: 13, density: 0.8 },
      { column: 38, row: 19, columns: 6, rows: 13, density: 0.7 },
    ],
    clearings: [{ column: 36, row: 3, columns: 8, rows: 10 }, { column: 36, row: 22, columns: 5, rows: 5 }],
    props: [
      ...at(paving(9, 7), [14, 12]),
      ...at(PROPS.fountain, [17, 14]),
      ...at(plankBridge(3, 3), [31, 13]),
      // House of the hero, blue
      ...at(PROPS.blueHouse, [3, 3]),
      ...at(frontGarden(7, 3), [2, 8]),
      ...at(PROPS.blueFlowers, [3, 9], [7, 8]),
      ...at(PROPS.blueFlowersPair, [4, 8], [6, 9]),
      ...at(PROPS.bush, [3, 8], [7, 9]),
      ...at(PROPS.barrel, [8, 6]),
      // Tailor, red, the sign tells what there is to buy
      ...at(PROPS.redHouse, [10, 2]),
      ...at(frontGarden(7, 3), [9, 7]),
      ...at(PROPS.tailorSign, [13, 5]),
      ...at(PROPS.redFlowers, [11, 8], [13, 7]),
      ...at(PROPS.redFlowersPair, [10, 7], [14, 8]),
      ...at(PROPS.leafPot, [10, 8], [14, 7]),
      // Shop, yellow, with goods in front of the door
      ...at(PROPS.yellowHouse, [21, 3]),
      ...at(frontGarden(7, 3), [20, 8]),
      ...at(PROPS.shopSign, [24, 6]),
      ...at(PROPS.yellowFlowers, [22, 9], [24, 8]),
      ...at(PROPS.yellowFlowersPair, [21, 8], [25, 9]),
      ...at(PROPS.pot, [21, 9], [25, 8]),
      ...at(PROPS.cornCrate, [26, 6]),
      ...at(PROPS.tomatoCrate, [27, 6]),
      ...at(PROPS.crate, [28, 7], [29, 7], [29, 6]),
      // Elder, purple, with a bed of vegetables
      ...at(PROPS.purpleHouse, [4, 19]),
      ...at(frontGarden(7, 3), [3, 24]),
      ...at(PROPS.cabbages, [4, 24], [5, 24]),
      ...at(PROPS.tomatoes, [7, 24], [8, 24]),
      ...at(PROPS.corn, [4, 25], [5, 25], [7, 25], [8, 25]),
      ...at(PROPS.pinkFlowers, [3, 18], [8, 18]),
      ...at(PROPS.pinkFlowersPair, [9, 20]),
      // Herbalist, green
      ...at(PROPS.greenHouse, [25, 19]),
      ...at(frontGarden(7, 3), [24, 24]),
      ...at(PROPS.herbSign, [28, 22]),
      ...at(PROPS.leafPot, [25, 24], [29, 25]),
      ...at(PROPS.pinkFlowers, [26, 25], [29, 24]),
      ...at(PROPS.yellowFlowersPair, [25, 25], [28, 24]),
      ...at(PROPS.barrel, [30, 21]),
      // Square
      ...at(PROPS.bench, [13, 11], [23, 11]),
      ...at(PROPS.pot, [14, 18], [22, 17], [12, 11]),
      // Shed that nobody gets open
      ...at(PROPS.shed, [11, 18]),
      ...at(PROPS.crate, [10, 21], [10, 22]),
      ...at(PROPS.sack, [14, 22]),
      // Hen yard
      ...at(fencedBed(5, 5), [20, 19]),
      ...at(PROPS.nest, [21, 20], [23, 21]),
      ...at(PROPS.appleBasket, [23, 20]),
      // Berries for everybody
      ...at(fencedBed(5, 4), [27, 9]),
      ...at(PROPS.bush, [28, 10], [30, 10], [28, 11], [30, 11]),
      ...at(PROPS.flower, [29, 10]),
      // Secret garden behind a gate
      ...at(fencedBed(7, 7, 3), [37, 4]),
      ...at(PROPS.redFlowers, [38, 5]),
      ...at(PROPS.yellowFlowers, [42, 5]),
      ...at(PROPS.blueFlowers, [38, 9]),
      ...at(PROPS.pinkFlowers, [42, 9]),
      ...at(PROPS.pinkFlowersPair, [36, 8], [43, 11]),
      ...at(PROPS.yellowFlowersPair, [37, 12]),
      // Resting place by the river
      ...at(PROPS.trunk, [37, 24]),
      ...at(PROPS.stump, [37, 21]),
      ...at(PROPS.blueFlowersPair, [39, 23]),
      ...bushGroup([36, 17]),
      // Edges
      ...at(PROPS.bush, [2, 6], [13, 26], [14, 25]),
      ...at(PROPS.tree, [22, 29], [27, 29], [25, 0], [14, 0]),
      ...flowerPatch([28, 1], [30, 28], [25, 30]),
      ...at(PROPS.waterStone, [33, 8]),
      ...at(PROPS.lily, [33, 24], [34, 26]),
      ...rockGroup([40, 18]),
    ],
    figures: [
      { person: 'jonas', facing: 'down', column: 23, row: 15 },
      { person: 'rosa', facing: 'left', column: 11, row: 27 },
      { person: 'hilde', facing: 'left', column: 27, row: 15 },
      { person: 'ben', facing: 'down', column: 8, row: 14 },
      { person: 'greta', facing: 'right', column: 15, row: 14 },
      { person: 'otto', facing: 'down', column: 20, row: 12 },
      { person: 'jule', facing: 'up', column: 18, row: 20 },
      { person: 'paul', facing: 'right', column: 12, row: 16 },
      { person: 'trude', facing: 'up', column: 23, row: 25 },
      { person: 'fiete', facing: 'left', column: 15, row: 24 },
    ],
    hens: [[21, 22], [22, 21], [23, 22], [22, 22], [8, 12], [18, 27], [26, 17]],
    vanes: { weathercock: [15, 17] },
    gates: [{ tiles: [[39, 10], [40, 10], [41, 10]], lock: ['weathercock'] }],
    obstacles: [{ kind: 'boards', at: [12, 21] }],
    // A heart
    coins: [
      [39, 5], [41, 5],
      [38, 6], [39, 6], [40, 6], [41, 6], [42, 6],
      [38, 7], [39, 7], [40, 7], [41, 7], [42, 7],
      [39, 8], [40, 8], [41, 8],
      [40, 9],
    ],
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
      // Tree at the bridgehead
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
      ...at(jetty(4), [35, 20]),
      ...at(PROPS.sack, [34, 20]),
      ...at(PROPS.crate, [34, 18], [34, 19]),
      ...bushGroup([26, 18]),
      ...flowerPatch([35, 18], [35, 25]),
      ...at(PROPS.lilies, [31, 20]),
      ...at(PROPS.lilySmall, [33, 23]),
      ...at(PROPS.lily, [40, 22], [39, 23]),
    ],
    figures: [{ person: 'finn', facing: 'down', column: 37, row: 22, stays: true, casts: 2 }],
    monsters: [{ kind: 'slime', tiles: [[15, 9], [17, 12], [13, 11]] }, { kind: 'slime', tiles: [[14, 22], [17, 24]] }],
    goods: [{ kind: 'float', tiles: [[29, 21]] }, { kind: 'ball', tiles: [[19, 25]] }, { kind: 'flower', tiles: [[22, 5], [37, 13], [30, 4]] }],
    coins: [[32, 21], [33, 21], [32, 22], [33, 22]],
  },
];
