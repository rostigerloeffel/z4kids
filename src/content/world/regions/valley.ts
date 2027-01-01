import { fencedBed, frontGarden, jetty, longHedge, lowWall, plankBridge, PROPS, woodenBridge } from '../../tilesets/armm1998/props';
import { at, type SceneContent } from '../assemble';
import { bushGroup, flowerField, flowerPatch, rockGroup } from '../groups';

/** River valley in the middle: the village at the crossroads, open meadows below. */
export const VALLEY: readonly SceneContent[] = [
  {
    // Village for about 20 people at the only bridge between forest, castle, sea and farm. What crosses
    // the river is unloaded, sold and washed here, so the life of the village turns to the water:
    // - Market at the bridgehead: tailor and shop, fountain. The roads only touch its edge.
    // - Quay along the basin: crates and barrels, and the weathercock that tells the boats the wind.
    // - Hen lane towards the forest: home of the hero, hens, shed.
    // - Herb bank and the elder on the quiet side of the river, a grove in the southeast.
    // - Island in the middle of it all: everybody sees the treasure, the weathercock opens both gates.
    // What borders a place tells whose it is: a wall around the market, hedges along the gardens, a fence
    // for the hens, and pillars where the streets come in.
    // Every door stands open, only the shed is boarded up until there are bombs.
    id: 'village',
    area: { column: 32, row: 28, columns: 44, rows: 32 },
    pavement: [
      // Cross road and main road
      { column: 2, row: 14, columns: 20, rows: 2 },
      { column: 25, row: 14, columns: 16, rows: 2 },
      { column: 17, row: 2, columns: 2, rows: 27 },
      // Market, its entrances from both roads and the steps of shop and tailor
      { column: 8, row: 8, columns: 9, rows: 4 },
      { column: 11, row: 7, columns: 2, rows: 7 },
      { column: 3, row: 11, columns: 5, rows: 1 },
      // Hen lane and the way through to the forest road
      { column: 4, row: 23, columns: 13, rows: 1 },
      { column: 7, row: 16, columns: 1, rows: 7 },
      // From the doors on the other bank to the road
      { column: 31, row: 10, columns: 1, rows: 4 },
      { column: 38, row: 6, columns: 1, rows: 8 },
      // To the bridges of the island
      { column: 19, row: 22, columns: 1, rows: 2 },
      { column: 38, row: 16, columns: 1, rows: 6 },
      { column: 37, row: 22, columns: 2, rows: 1 },
    ],
    // Vegetables of the elder
    fields: [{ column: 36, row: 6, columns: 5, rows: 3 }],
    meadows: [{ center: [40, 27], radiusX: 4, radiusY: 4 }, { center: [9, 29], radiusX: 5, radiusY: 2 }],
    woods: [
      { column: 0, row: 0, columns: 6, rows: 5, density: 0.9 },
      { column: 0, row: 18, columns: 2, rows: 14, density: 1 },
      { column: 2, row: 27, columns: 12, rows: 5, density: 0.8 },
      { column: 34, row: 0, columns: 10, rows: 3, density: 0.9 },
      { column: 42, row: 0, columns: 2, rows: 13, density: 1 },
      { column: 38, row: 24, columns: 6, rows: 8, density: 0.8 },
      { column: 42, row: 17, columns: 2, rows: 8, density: 1 },
    ],
    props: [
      ...at(plankBridge(3, 3), [21, 13]),
      // Market
      ...at(PROPS.fountain, [13, 8]),
      ...at(PROPS.bench, [8, 8]),
      ...at(PROPS.redHouse, [1, 6]),
      ...at(PROPS.tailorSign, [4, 9]),
      // The shop is the biggest house, it stores what the boats bring.
      ...at(PROPS.yellowHall, [7, 2]),
      ...at(PROPS.shopSign, [12, 5]),
      // A wall holds the market together, flowers grow along it. Pillars mark the way in.
      ...at(lowWall(7), [3, 13]),
      ...at(lowWall(2), [14, 13]),
      ...at(PROPS.gatePillar, [10, 12], [13, 12], [16, 12]),
      ...at(PROPS.redFlowers, [4, 12], [8, 12], [15, 12]),
      ...at(PROPS.redFlowersPair, [6, 12]),
      ...at(PROPS.yellowFlowers, [5, 12], [9, 12], [14, 12]),
      ...at(PROPS.yellowFlowersPair, [3, 12], [7, 12]),
      ...at(PROPS.cornCrate, [8, 7]),
      ...at(PROPS.tomatoCrate, [9, 7]),
      // Quay: what the boats bring
      ...at(PROPS.crate, [14, 7], [15, 7]),
      ...at(PROPS.barrels, [14, 26]),
      // Hen lane
      ...at(PROPS.blueHouse, [2, 18]),
      ...at(PROPS.blueFlowersPair, [2, 23], [6, 23]),
      ...at(PROPS.shed, [9, 17]),
      ...at(fencedBed(5, 6), [12, 17]),
      ...at(PROPS.nest, [13, 18], [15, 19]),
      // The hedge leads from the quay to the door of the hero.
      ...at(longHedge(11), [2, 26]),
      ...at(PROPS.blueFlowers, [3, 23], [7, 24], [9, 24]),
      ...at(PROPS.blueFlowersPair, [5, 25], [10, 25]),
      ...at(PROPS.flowersDense, [9, 16], [13, 16], [8, 18]),
      ...at(PROPS.flowersPair, [10, 16], [8, 20]),
      // Herb bank
      ...at(PROPS.greenHouse, [29, 5]),
      ...at(PROPS.herbSign, [32, 8]),
      // Herbs in every color, as many as the kettle needs
      ...at(PROPS.yellowFlowersPair, [26, 10], [28, 11], [29, 12]),
      ...at(PROPS.pinkFlowersPair, [27, 10], [26, 11], [29, 10]),
      ...at(PROPS.pinkFlowers, [28, 10], [27, 12]),
      ...at(PROPS.blueFlowersPair, [27, 11], [26, 12]),
      ...at(PROPS.blueFlowers, [29, 11], [28, 9]),
      ...at(PROPS.yellowFlowers, [28, 12], [27, 9]),
      ...at(PROPS.tree, [33, 10]),
      // Hedges keep both gardens apart from the road, the gaps show the way to the doors.
      ...at(longHedge(4), [26, 13]),
      ...at(longHedge(5), [32, 13]),
      ...at(longHedge(3), [39, 13]),
      // Elder
      ...at(PROPS.purpleCottage, [36, 2]),
      ...at(frontGarden(7, 4), [35, 6]),
      ...at(PROPS.cabbages, [36, 6], [37, 6], [39, 6], [40, 6]),
      ...at(PROPS.corn, [36, 7], [37, 7], [39, 7], [40, 7]),
      ...at(PROPS.tomatoes, [36, 8], [37, 8], [39, 8], [40, 8]),
      // Grove with a view of the island
      ...at(PROPS.trunk, [37, 26]),
      ...at(PROPS.stump, [40, 22]),
      ...at(longHedge(5, true), [41, 17]),
      // Island
      ...at(plankBridge(4, 2), [19, 21]),
      ...at(plankBridge(4, 2), [32, 21]),
      ...at(PROPS.redFlowers, [25, 20]),
      ...at(PROPS.yellowFlowers, [31, 20]),
      ...at(PROPS.blueFlowers, [25, 25]),
      ...at(PROPS.pinkFlowers, [31, 25]),
      // Bank of the river: trees along the main road, flowers by the water
      ...at(PROPS.tree, [20, 6], [20, 10]),
      ...at(PROPS.pinkFlowersPair, [20, 5], [21, 12], [19, 26]),
      ...at(PROPS.pinkFlowers, [20, 12], [19, 9], [20, 27]),
      ...at(PROPS.blueFlowersPair, [20, 8], [19, 17]),
      ...at(PROPS.flowersPair, [28, 16], [33, 16], [35, 17]),
      ...at(PROPS.yellowFlowersPair, [30, 16], [36, 16]),
      // Pillars welcome whoever comes in from the forest, the castle, the farm or the sea.
      ...at(PROPS.gatePillar, [5, 16], [16, 2], [20, 2], [39, 16], [16, 27], [20, 28]),
      // Edges of the village
      ...at(PROPS.bush, [6, 6], [6, 7],),
      ...at(PROPS.pinkFlowers, [36, 10], [40, 10]),
      ...at(PROPS.pinkFlowersPair, [39, 10], [37, 11], [40, 11]),
      ...at(PROPS.lily, [21, 26], [25, 28]),
      ...at(PROPS.waterStone, [26, 18]),
      ...flowerPatch([20, 3], [36, 18]),
    ],
    figures: [
      { person: 'jonas', facing: 'left', column: 17, row: 11 },
      { person: 'jule', facing: 'right', column: 9, row: 11 },
      { person: 'hilde', facing: 'left', column: 29, row: 11 },
      { person: 'ben', facing: 'down', column: 3, row: 15 },
      { person: 'greta', facing: 'right', column: 9, row: 15 },
      { person: 'rosa', facing: 'up', column: 38, row: 12 },
      { person: 'otto', facing: 'left', column: 39, row: 20 },
      { person: 'paul', facing: 'down', column: 18, row: 20 },
      { person: 'trude', facing: 'up', column: 14, row: 24 },
      { person: 'fiete', facing: 'up', column: 9, row: 24 },
    ],
    hens: [[14, 18], [14, 19], [15, 20], [13, 20], [14, 21], [5, 24], [6, 24]],
    vanes: { weathercock: [16, 24] },
    gates: [
      { tiles: [[23, 22], [23, 23]], lock: ['weathercock'] },
      { tiles: [[33, 22], [33, 23]], lock: ['weathercock'] },
    ],
    obstacles: [{ kind: 'boards', at: [10, 20] }],
    // A heart
    coins: [
      [27, 21], [29, 21],
      [26, 22], [27, 22], [28, 22], [29, 22], [30, 22],
      [26, 23], [27, 23], [28, 23], [29, 23], [30, 23],
      [27, 24], [28, 24], [29, 24],
      [28, 25],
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
