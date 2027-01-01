import { fencedBed, frontGarden, jetty, hedgedBed, longHedge, lowWall, plankBridge, PROPS, woodenBridge } from '../../tilesets/armm1998/props';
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
    streets: [
      // Cross road and main road
      { column: 2, row: 15, columns: 20, rows: 1 },
      { column: 25, row: 15, columns: 17, rows: 1 },
      { column: 18, row: 2, columns: 1, rows: 27 },
      // To shop and tailor
      { column: 11, row: 7, columns: 1, rows: 9 },
      { column: 3, row: 11, columns: 6, rows: 1 },
      // Hen lane and the way through to the forest road
      { column: 4, row: 23, columns: 15, rows: 1 },
      { column: 7, row: 15, columns: 1, rows: 9 },
      // From the doors on the other bank to the road
      { column: 31, row: 10, columns: 1, rows: 6 },
      { column: 38, row: 6, columns: 1, rows: 17 },
      // To the bridges of the island
      { column: 18, row: 22, columns: 2, rows: 1 },
      { column: 37, row: 22, columns: 2, rows: 1 },
    ],
    // Where people live and unload, the banks are walled. The island and the south stay wild.
    quays: [
      { column: 17, row: 2, columns: 4, rows: 26 },
      { column: 21, row: 2, columns: 12, rows: 16 },
      { column: 24, row: 16, columns: 15, rows: 2 },
      { column: 34, row: 17, columns: 5, rows: 8 },
    ],
    // Market and the forecourt of the shrine
    squares: [{ column: 8, row: 8, columns: 8, rows: 4 }, { column: 25, row: 22, columns: 6, rows: 3 }],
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
      // The linden and the fountain stand on both sides of the way to the shop.
      ...at(PROPS.linden, [8, 7]),
      ...at(PROPS.fountain, [13, 8]),
      ...at(PROPS.redHouse, [1, 6]),
      ...at(PROPS.tailorSign, [4, 9]),
      // The shop is the biggest house, it stores what the boats bring.
      ...at(PROPS.yellowHall, [7, 2]),
      ...at(PROPS.shopSign, [12, 5]),
      // A wall with a row of flowers holds the market together. Pillars mark the way in.
      ...at(lowWall(7), [3, 13]),
      ...at(lowWall(2), [14, 13]),
      ...at(PROPS.gatePillar, [10, 12], [13, 12], [16, 12]),
      ...at(PROPS.redFlowers, [3, 12], [5, 12], [7, 12], [9, 12], [14, 12]),
      ...at(PROPS.yellowFlowers, [4, 12], [6, 12], [8, 12], [15, 12]),
      // Goods of the shop in a row, and the vases that the tailor dyes her cloth in
      ...at(PROPS.cornCrate, [13, 7]),
      ...at(PROPS.tomatoCrate, [14, 7]),
      ...at(PROPS.crate, [15, 7], [16, 7]),
      ...at(PROPS.pot, [6, 6], [6, 7], [6, 8], [6, 9]),
      // Quay: what the boats bring, unloaded in a row
      ...at(PROPS.crate, [12, 26], [13, 26]),
      ...at(PROPS.barrels, [14, 26]),
      // Hen lane
      ...at(PROPS.blueHouse, [2, 18]),
      ...at(PROPS.blueFlowers, [1, 23], [2, 23]),
      ...at(PROPS.shed, [9, 17]),
      ...at(fencedBed(5, 6), [12, 17]),
      ...at(PROPS.nest, [13, 18], [15, 19]),
      // The hedge leads from the quay to the door of the hero.
      ...at(longHedge(9), [2, 26]),
      ...at(PROPS.bench, [3, 24]),
      // Herb bank
      ...at(PROPS.greenHouse, [29, 5]),
      ...at(PROPS.herbSign, [32, 8]),
      // Two gardens in hedges on both sides of her door: herbs for the kettle, flowers for the bees
      ...at(hedgedBed(4, 4, 2), [26, 10]),
      ...at(hedgedBed(4, 4, 2), [33, 10]),
      ...at(PROPS.pinkFlowers, [27, 11], [28, 11]),
      ...at(PROPS.yellowFlowers, [27, 12], [28, 12]),
      ...at(PROPS.blueFlowers, [34, 11], [35, 11]),
      ...at(PROPS.redFlowers, [34, 12], [35, 12]),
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
      // An old shrine that somebody gave up long ago. Both chests can be seen from the quay.
      ...at(lowWall(2), [25, 19], [29, 19]),
      ...at(PROPS.statue, [27, 19]),
      ...at(PROPS.gatePillar, [25, 19], [30, 19], [25, 25], [30, 25]),
      ...at(PROPS.thicket, [29, 21]),
      ...at(PROPS.tree, [23, 19], [31, 19]),
      ...at(PROPS.blueFlowers, [24, 21], [31, 21]),
      ...at(PROPS.pinkFlowers, [24, 24], [31, 24]),
      // Avenue along the river
      ...at(PROPS.tree, [20, 4], [20, 7], [20, 10]),
      // Pillars welcome whoever comes in from the forest, the castle, the farm or the sea.
      ...at(PROPS.gatePillar, [5, 16], [16, 2], [20, 2], [39, 16], [16, 27], [20, 28]),
      ...at(PROPS.boat, [20, 18], [20, 25]),
      ...at(PROPS.reeds, [26, 1], [27, 1], [29, 2], [28, 3], [26, 28], [27, 28], [29, 28], [33, 28], [34, 27], [35, 26]),
      ...at(PROPS.lily, [24, 28], [28, 28], [33, 26]),
      ...at(PROPS.waterStone, [33, 19]),
    ],
    figures: [
      { person: 'jonas', facing: 'left', column: 18, row: 12 },
      { person: 'jule', facing: 'left', column: 18, row: 9 },
      { person: 'hilde', facing: 'left', column: 31, row: 12 },
      { person: 'ben', facing: 'down', column: 3, row: 15 },
      { person: 'greta', facing: 'right', column: 9, row: 15 },
      { person: 'rosa', facing: 'up', column: 38, row: 12 },
      { person: 'otto', facing: 'left', column: 39, row: 20 },
      { person: 'paul', facing: 'down', column: 18, row: 20 },
      { person: 'trude', facing: 'up', column: 14, row: 24 },
      { person: 'fiete', facing: 'up', column: 9, row: 24 },
    ],
    hens: [[14, 18], [14, 19], [15, 20], [13, 20], [14, 21], [8, 18], [7, 20]],
    vanes: { weathercock: [16, 24] },
    gates: [
      { tiles: [[23, 22], [23, 23]], lock: ['weathercock'] },
      { tiles: [[33, 22], [33, 23]], lock: ['weathercock'] },
    ],
    obstacles: [{ kind: 'boards', at: [10, 20] }, { kind: 'peg', at: [26, 21] }],
    // Whoever turns the cock gets the heart at once and comes back for the chests, with the hammer and with fire.
    coins: [
      [26, 22], [29, 22],
      [25, 23], [26, 23], [27, 23], [28, 23], [29, 23], [30, 23],
      [26, 24], [27, 24], [28, 24], [29, 24],
      [27, 25], [28, 25],
    ],
    chests: [
      { at: [26, 20], content: { kind: 'coins', amount: 40 } },
      { at: [29, 20], content: { kind: 'coins', amount: 40 } },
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
