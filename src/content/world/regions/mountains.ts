import { castleWall, PROPS, soilBed } from '../../tilesets/armm1998/props';
import { at, type SceneContent } from '../assemble';
import { bushGroup, flowerField, flowerPatch, flowerRow, hedgeRing, rockGroup } from '../groups';

/** Mountains in the north: barren at the walls, green by the water. From the lake past the spring to the castle. */
export const MOUNTAINS: readonly SceneContent[] = [
  {
    // Quiet lake in the basin, next to it the entrance to the crystal cave.
    id: 'mountain-lake',
    area: { column: 0, row: 0, columns: 32, rows: 28 },
    meadows: [
      { center: [23, 15], radiusX: 5, radiusY: 2.5 },
      { center: [21, 24], radiusX: 7, radiusY: 2.6 },
    ],
    woods: [
      { column: 0, row: 0, columns: 32, rows: 24, density: 0.45, plateau: true },
      { column: 0, row: 22, columns: 12, rows: 6, density: 1 },
      { column: 14, row: 24, columns: 18, rows: 4, density: 0.75 },
      { column: 26, row: 11, columns: 6, rows: 6, density: 0.5 },
    ],
    clearings: [{ column: 16, row: 22, columns: 5, rows: 4 }],
    props: [
      ...at(PROPS.caveEntrance, [16, 6]),
      ...rockGroup([12, 11]),
      // Wedged between rock and cliff: a barred treasure. Only the bow reaches the lever on the island.
      ...at(PROPS.boulder, [20, 8], [20, 11]),
      ...at(PROPS.stones, [14, 9]),
      ...at(PROPS.lilies, [6, 13]),
      ...at(PROPS.lily, [6, 16]),
      ...at(PROPS.waterStone, [10, 15]),
      ...flowerPatch([4, 19], [21, 14]),
      ...flowerField([22, 22]),
      ...at(PROPS.bush, [4, 12], [11, 17]),
      ...at(PROPS.trunk, [6, 19]),
    ],
    monsters: [{ kind: 'stoneling', tiles: [[21, 14], [24, 13], [23, 16]] }],
    levers: { 'lake-lever': [8, 14] },
    gates: [{ tiles: [[22, 9], [23, 9]], lock: ['lake-lever'] }],
    // A rock blocks the nook next to it.
    obstacles: [{ kind: 'boulder', at: [23, 10] }],
    chests: [
      { at: [22, 8], content: { kind: 'coins', amount: 15 } },
      { at: [25, 10], content: { kind: 'coins', amount: 20 } },
    ],
    coins: [[4, 13], [18, 24], [28, 18]],
  },
  {
    // The river drops into the valley. Landmark: waterfall with basin.
    id: 'waterfall',
    area: { column: 32, row: 0, columns: 44, rows: 28 },
    meadows: [
      { center: [18, 13], radiusX: 5, radiusY: 3 },
      { center: [9, 24], radiusX: 6, radiusY: 2.4 },
      { center: [38, 24], radiusX: 5, radiusY: 2.4 },
    ],
    woods: [
      { column: 0, row: 0, columns: 44, rows: 10, density: 0.45, plateau: true },
      { column: 0, row: 24, columns: 16, rows: 4, density: 0.8 },
      { column: 21, row: 24, columns: 8, rows: 4, density: 0.6 },
      { column: 34, row: 24, columns: 10, rows: 4, density: 0.8 },
      { column: 0, row: 12, columns: 7, rows: 6, density: 0.55 },
      { column: 38, row: 12, columns: 6, rows: 5, density: 0.5 },
    ],
    props: [
      ...at(PROPS.waterfall, [30, 7]),
      ...at(PROPS.caveEntrance, [9, 7], [38, 8]),
      ...at(PROPS.stoneBridge, [29, 18]),
      ...at(PROPS.stoneRampWest, [28, 19]),
      ...at(PROPS.stoneRampEast, [33, 19]),
      ...rockGroup([12, 10]),
      ...at(PROPS.boulder, [22, 10]),
      ...at(PROPS.stones, [24, 11]),
      ...at(PROPS.waterRocks, [27, 11]),
      ...at(PROPS.waterStone, [35, 11]),
      ...at(PROPS.waterPebbles, [33, 11]),
      ...at(PROPS.trunk, [23, 17]),
      ...flowerField([17, 12]),
      ...flowerPatch([25, 22], [35, 16], [13, 16]),
      ...bushGroup([21, 22], [4, 9]),
      ...at(PROPS.bush, [27, 17]),
    ],
    figures: [{ person: 'gerda', facing: 'right', column: 21, row: 15 }],
    monsters: [{ kind: 'stoneling', tiles: [[13, 13], [16, 14]] }, { kind: 'slime', tiles: [[37, 22], [39, 23], [41, 23]] }],
    // Someone rammed pegs into the ground in front of the tunnel to the frost valley.
    obstacles: [37, 38, 39].map((column) => ({ kind: 'peg', at: [column, 10] })),
    // An island below the waterfall, the hook leads there and back.
    posts: [[24, 13], [31, 13]],
    chests: [{ at: [32, 14], content: { kind: 'coins', amount: 25 } }],
    coins: [[38, 12], [6, 11], [15, 20], [41, 22]],
  },
  {
    // Castle with forecourt and garden. Landmark: two towers with the gate in between.
    id: 'castle',
    area: { column: 76, row: 0, columns: 36, rows: 28 },
    paths: [{ column: 12, row: 13, columns: 10, rows: 4 }],
    meadows: [
      { center: [6, 15], radiusX: 4, radiusY: 2.5 },
      { center: [24, 24], radiusX: 5, radiusY: 2.3 },
    ],
    woods: [
      { column: 0, row: 0, columns: 36, rows: 28, density: 0.5, plateau: true },
      { column: 0, row: 24, columns: 14, rows: 4, density: 0.85 },
      { column: 20, row: 25, columns: 9, rows: 3, density: 0.6 },
      { column: 0, row: 9, columns: 5, rows: 9, density: 0.5 },
    ],
    props: [
      ...at(castleWall(12), [11, 5]),
      ...at(PROPS.tower, [8, 5], [23, 5]),
      ...at(PROPS.castleGate, [15, 9]),
      ...at(PROPS.castleSteps, [15, 12]),
      ...at(PROPS.banner, [13, 8], [20, 8]),
      ...at(PROPS.statue, [9, 13], [23, 13]),
      // Secret garden: the hedge has no gate.
      ...hedgeRing(23, 18, 4, 3),
      ...flowerField([24, 18]),
      ...flowerRow([8, 17], [26, 15]),
      ...at(PROPS.flowerPot, [14, 13], [19, 13]),
      // Between tower and cliff the king keeps a treasure. Something has to grow on the plate.
      ...at(PROPS.boulder, [26, 6]),
      ...at(PROPS.stone, [28, 7]),
      ...at(soilBed(3, 2), [25, 12]),
      ...bushGroup([5, 21]),
      ...flowerPatch([10, 22], [2, 16]),
    ],
    figures: [
      { person: 'kuno', facing: 'down', column: 13, row: 14, stays: true },
      { person: 'udo', facing: 'down', column: 20, row: 14, stays: true },
    ],
    plates: { 'castle-bed': [27, 13] },
    gates: [{ tiles: [[26, 9], [27, 9], [28, 9]], lock: ['castle-bed'] }],
    chests: [{ at: [27, 8], content: { kind: 'coins', amount: 20 } }],
    coins: [[23, 19], [26, 20], [23, 20], [4, 18]],
  },
];
