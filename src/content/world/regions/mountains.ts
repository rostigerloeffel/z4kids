import { castleWall, PROPS, soilBed, woodenBridge } from '../../tilesets/armm1998/props';
import { at, type SceneContent } from '../assemble';
import { bushGroup, flowerField, flowerPatch, rockGroup } from '../groups';

/** Mountains in the north: barren at the walls, green by the water. From the lake past the castle to the spring. */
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
      // In a niche of the cliff: a barred treasure. Only the bow reaches the lever on the island.
      ...at(PROPS.boulder, [20, 11]),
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
  },
  {
    // The castle above the village: two towers with the gate in between, a moat in front.
    // The bridge is gone, only the hook leads across. The spurs of rock close both sides.
    id: 'castle-moat',
    area: { column: 32, row: 0, columns: 44, rows: 28 },
    paths: [{ column: 16, row: 13, columns: 10, rows: 3 }],
    meadows: [
      { center: [24, 25], radiusX: 4, radiusY: 1.8 },
      { center: [39, 20.5], radiusX: 4, radiusY: 1.4 },
    ],
    woods: [
      { column: 0, row: 0, columns: 44, rows: 20, density: 0.5, plateau: true },
      { column: 0, row: 25, columns: 15, rows: 3, density: 0.8 },
      { column: 21, row: 26, columns: 8, rows: 2, density: 0.6 },
      { column: 34, row: 25, columns: 10, rows: 3, density: 0.85 },
      { column: 0, row: 11, columns: 4, rows: 9, density: 0.6 },
    ],
    props: [
      ...at(castleWall(12), [15, 5]),
      ...at(PROPS.tower, [12, 5], [27, 5]),
      ...at(PROPS.castleGate, [19, 9]),
      ...at(PROPS.castleSteps, [19, 12]),
      ...at(PROPS.banner, [17, 8], [24, 8]),
      ...at(PROPS.statue, [13, 13], [27, 13]),
      ...at(PROPS.flowerPot, [18, 13], [23, 13]),
      // Between tower and cliff the king keeps a treasure. Something has to grow on the plate.
      ...at(PROPS.boulder, [30, 6]),
      ...at(PROPS.stone, [32, 7]),
      ...at(soilBed(3, 2), [29, 12]),
      // The secret passage ends in the spur on the left.
      ...at(PROPS.caveEntrance, [7, 20]),
      ...at(PROPS.stones, [10, 22]),
      ...at(PROPS.stoneBridge, [29, 21]),
      ...at(PROPS.stoneRampWest, [28, 22]),
      ...at(PROPS.stoneRampEast, [33, 22]),
      ...at(PROPS.waterStone, [14, 18]),
      ...at(PROPS.waterPebbles, [25, 19]),
      ...at(PROPS.lilies, [20, 18]),
      ...bushGroup([24, 22], [38, 22]),
      ...flowerPatch([20, 21], [12, 24]),
    ],
    figures: [
      { person: 'kuno', facing: 'down', column: 17, row: 14, stays: true },
      { person: 'udo', facing: 'down', column: 24, row: 14, stays: true },
      { person: 'flocke', facing: 'up', column: 18, row: 21, stays: true },
    ],
    monsters: [{ kind: 'slime', tiles: [[38, 23], [40, 23], [41, 24]] }],
    plates: { 'castle-bed': [31, 13] },
    gates: [{ tiles: [[30, 9], [31, 9], [32, 9]], lock: ['castle-bed'] }],
    posts: [[15, 15], [15, 21]],
    chests: [{ at: [31, 8], content: { kind: 'costume', piece: 'knight-top' } }],
  },
  {
    // The river drops into the valley. Landmark: waterfall with basin.
    id: 'waterfall',
    area: { column: 76, row: 0, columns: 36, rows: 28 },
    meadows: [
      { center: [9, 12], radiusX: 4, radiusY: 2 },
      { center: [20, 25], radiusX: 5, radiusY: 2 },
    ],
    woods: [
      { column: 0, row: 0, columns: 36, rows: 10, density: 0.45, plateau: true },
      { column: 0, row: 25, columns: 14, rows: 3, density: 0.8 },
      { column: 22, row: 24, columns: 7, rows: 4, density: 0.8 },
      { column: 25, row: 13, columns: 4, rows: 3, density: 0.5 },
      { column: 29, row: 0, columns: 7, rows: 26, density: 0.5, plateau: true },
    ],
    props: [
      ...at(PROPS.waterfall, [18, 7]),
      // The cold of the frost valley has closed the tunnel with icicles. Only fire melts them.
      ...at(PROPS.iceSpikes, [25, 12], [26, 12], [27, 12], [28, 12]),
      ...at(PROPS.caveEntrance, [5, 7], [26, 8]),
      ...at(woodenBridge(5), [5, 14]),
      ...rockGroup([8, 10]),
      ...at(PROPS.boulder, [11, 9]),
      ...at(PROPS.waterRocks, [15, 11]),
      ...at(PROPS.waterStone, [23, 11]),
      ...at(PROPS.waterPebbles, [21, 11]),
      ...at(PROPS.trunk, [12, 20]),
      ...flowerField([7, 11]),
      ...flowerPatch([3, 21], [22, 19]),
      ...bushGroup([20, 21], [2, 12]),
      ...at(PROPS.bush, [11, 15]),
    ],
    figures: [{ person: 'gerda', facing: 'right', column: 23, row: 17 }],
    monsters: [{ kind: 'stoneling', tiles: [[3, 13], [9, 13], [10, 14]] }, { kind: 'slime', tiles: [[11, 22], [13, 24], [6, 24]] }],
    // An island below the waterfall, the hook leads there and back.
    posts: [[12, 13], [19, 13]],
    chests: [{ at: [20, 14], content: { kind: 'coins', amount: 25 } }],
  },
];
