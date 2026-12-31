import { PROPS, jetty } from '../../tilesets/armm1998/props';
import { at, type SceneContent } from '../assemble';
import { rockGroup } from '../groups';
import { Terrain } from '../terrain';

/**
 * Glowsand, the desert in the southeast. The mountains keep the rain away, so almost nothing grows.
 * One arrives from the beach cave at the coast. Mesas lie in the west, groundwater feeds an oasis
 * in the middle, and the caravan route passes there and along the coast.
 * The sand temple stands in the rock in the northeast. Cliffs and the sea bound the land.
 */
export function createDesert(): Terrain {
  const terrain = new Terrain(108, 60, '.');
  terrain.raise({ column: 0, row: 0, columns: 108, rows: 4 });
  terrain.raise({ column: 16, row: 0, columns: 12, rows: 6 });
  terrain.raise({ column: 38, row: 0, columns: 9, rows: 5 });
  terrain.raise({ column: 60, row: 0, columns: 10, rows: 6 });
  terrain.raise({ column: 81, row: 0, columns: 19, rows: 9 });
  terrain.raise({ column: 85, row: 0, columns: 11, rows: 5 }, 2);
  terrain.raise({ column: 0, row: 0, columns: 4, rows: 60 });
  terrain.raise({ column: 104, row: 0, columns: 4, rows: 60 });
  // Mesas of the canyon
  terrain.raise({ column: 8, row: 10, columns: 8, rows: 5 });
  terrain.raise({ column: 10, row: 10, columns: 4, rows: 2 }, 2);
  terrain.raise({ column: 23, row: 10, columns: 7, rows: 6 });
  // Cliff with the beach cave
  terrain.raise({ column: 4, row: 31, columns: 13, rows: 6 });
  terrain.raise({ column: 82, row: 32, columns: 6, rows: 4 });
  terrain.each((column, row) => {
    if (terrain.height(column, row) > 0) return;
    const shore = 52 + Math.round(1.6 * Math.sin(column / 9));
    if (row >= shore) terrain.set(column, row, '~');
    else if (row >= shore - 6) terrain.set(column, row, 's');
  });
  terrain.ellipse([54, 13], 6, 3.8, '~');
  // Island with a chest, only ice leads there.
  terrain.ellipse([54, 13], 2.2, 1.6, '.');
  // Caravan route
  terrain.road(2, [10, 39], [10, 42], [20, 41], [32, 42], [50, 41], [64, 42], [78, 40], [91, 41], [92, 32], [90, 22], [78, 21], [64, 22], [52, 21], [38, 22], [26, 21], [18, 23], [19, 32], [20, 41]);
  terrain.road(2, [90, 11], [90, 22]);
  return terrain;
}

const tree = PROPS.cactus;

export const DESERT: readonly SceneContent[] = [
  {
    // Between mesas. Landmark: the stepped mesa.
    id: 'canyon',
    area: { column: 0, row: 0, columns: 36, rows: 30 },
    grass: [
      { column: 18, row: 19, columns: 8, rows: 4 },
      { column: 31, row: 9, columns: 3, rows: 5 },
    ],
    meadows: [{ center: [10, 24], radiusX: 5, radiusY: 2.6 }],
    woods: [{ column: 4, row: 20, columns: 12, rows: 9, density: 0.2, tree }],
    props: [
      ...rockGroup([17, 9], [31, 17], [5, 17]),
      ...at(PROPS.boulder, [20, 13]),
      ...at(PROPS.stones, [19, 16]),
      ...at(PROPS.smallCactus, [32, 8], [28, 25]),
      ...at(PROPS.cactus, [30, 24]),
    ],
    coins: [[19, 8], [6, 8], [33, 12], [28, 27]],
    monsters: [
      { kind: 'stoneling', tiles: [[18, 12], [20, 18], [17, 17]] },
      { kind: 'scorpion', tiles: [[8, 23], [11, 25], [25, 25]] },
    ],
  },
  {
    // The only green spot. Landmark: the pond under trees.
    id: 'oasis',
    area: { column: 36, row: 0, columns: 36, rows: 30 },
    meadows: [
      { center: [7, 13], radiusX: 4, radiusY: 4 },
      { center: [29, 14], radiusX: 4, radiusY: 4 },
    ],
    props: [
      ...at(PROPS.magicTree, [9, 8], [11, 6], [25, 7], [27, 9], [9, 16]),
      ...at(PROPS.tree, [7, 10], [26, 16]),
      ...at(PROPS.bush, [12, 9], [24, 9], [11, 18]),
      ...at(PROPS.lilies, [15, 13]),
      ...at(PROPS.lily, [22, 13], [19, 15]),
      ...at(PROPS.bench, [16, 18]),
      ...at(PROPS.pot, [20, 19], [21, 19]),
      ...at(PROPS.smallCactus, [4, 25], [31, 26]),
      ...at(PROPS.cactus, [5, 26], [29, 25]),
      ...rockGroup([13, 26]),
    ],
    goods: [{ kind: 'date', tiles: [[11, 10], [26, 10], [12, 17]] }],
    chests: [{ at: [18, 13], content: { kind: 'coins', amount: 15 } }],
    coins: [[18, 7], [10, 13], [27, 13], [15, 25], [24, 26]],
    monsters: [{ kind: 'scorpion', tiles: [[8, 26], [20, 26], [25, 25]] }],
  },
  {
    // Forecourt of the sand temple. Landmark: the entrance between statues in the red rock.
    id: 'sand-temple-gate',
    area: { column: 72, row: 0, columns: 36, rows: 30 },
    paths: [{ column: 14, row: 13, columns: 10, rows: 4 }],
    meadows: [{ center: [6, 15], radiusX: 4, radiusY: 3 }],
    props: [
      ...at(PROPS.caveEntrance, [18, 9]),
      ...at(PROPS.statue, [15, 11], [21, 11]),
      ...at(PROPS.pot, [14, 17], [23, 17]),
      ...rockGroup([4, 7], [28, 12]),
      ...at(PROPS.boulder, [26, 25]),
      ...at(PROPS.cactus, [5, 25], [28, 20]),
      ...at(PROPS.smallCactus, [8, 26], [30, 22]),
    ],
    coins: [[7, 9], [30, 15], [10, 26], [28, 26]],
    monsters: [
      { kind: 'scorpion', tiles: [[8, 14], [6, 17]] },
      { kind: 'scorpion', tiles: [[25, 22], [28, 24]] },
    ],
  },
  {
    // Arrival at the coast. Landmark: the cliff with the cave and the pier.
    id: 'dune-coast',
    area: { column: 0, row: 30, columns: 36, rows: 30 },
    grass: [
      { column: 18, row: 4, columns: 7, rows: 4 },
      { column: 28, row: 9, columns: 6, rows: 3 },
    ],
    props: [
      ...at(PROPS.caveEntrance, [10, 7]),
      ...at(jetty(7), [26, 20]),
      ...rockGroup([6, 9], [14, 9]),
      ...at(PROPS.trunk, [12, 19]),
      ...at(PROPS.crates, [24, 17]),
      ...at(PROPS.pot, [22, 17], [23, 18]),
      ...at(PROPS.cactus, [26, 4], [30, 6]),
      ...at(PROPS.smallCactus, [28, 8]),
      ...at(PROPS.pebbles, [18, 18], [7, 18]),
      ...at(PROPS.waterRocks, [14, 26]),
      ...at(PROPS.waterStone, [17, 27]),
    ],
    coins: [[27, 24], [6, 19], [32, 18], [32, 9]],
    monsters: [
      { kind: 'crab', tiles: [[15, 18], [18, 19], [20, 18]] },
      { kind: 'scorpion', tiles: [[24, 6], [27, 7]] },
    ],
  },
  {
    // Camp of the caravan by the route. Landmark: house and market stall.
    id: 'caravan-camp',
    area: { column: 36, row: 30, columns: 36, rows: 30 },
    grass: [
      { column: 29, row: 5, columns: 5, rows: 4 },
      { column: 3, row: 6, columns: 4, rows: 3 },
    ],
    paths: [{ column: 9, row: 8, columns: 19, rows: 4 }],
    props: [
      ...at(PROPS.house, [20, 3]),
      ...at(PROPS.stall, [11, 2]),
      ...at(PROPS.sack, [17, 7], [18, 7]),
      ...at(PROPS.barrels, [25, 6]),
      ...at(PROPS.pot, [27, 6], [27, 7], [28, 7]),
      ...at(PROPS.crates, [8, 6]),
      ...at(PROPS.cactus, [27, 2], [4, 4]),
      ...at(PROPS.smallCactus, [35, 7], [6, 7]),
      // A hiding place between the rocks, the first one to blow open.
      ...at(PROPS.boulder, [29, 3], [31, 1], [33, 2], [29, 5], [33, 4]),
      ...at(PROPS.bench, [14, 14]),
      ...at(PROPS.trunk, [26, 19]),
      ...at(PROPS.pebbles, [10, 18]),
      ...at(PROPS.waterRocks, [22, 26]),
    ],
    figures: [
      { person: 'samira', facing: 'down', column: 13, row: 8 },
      { person: 'tarik', facing: 'left', column: 25, row: 9 },
    ],
    obstacles: [{ kind: 'boulder', at: [31, 5] }],
    coins: [[31, 3], [32, 3], [32, 4], [5, 9], [31, 8], [20, 19], [6, 19]],
  },
  {
    // Cacti as far as one can see. Landmark: the single rock in the field.
    id: 'cactus-field',
    area: { column: 72, row: 30, columns: 36, rows: 30 },
    grass: [
      { column: 12, row: 10, columns: 8, rows: 3 },
      { column: 26, row: 11, columns: 5, rows: 4 },
    ],
    woods: [
      { column: 0, row: 1, columns: 17, rows: 8, density: 0.4, tree },
      { column: 23, row: 1, columns: 9, rows: 14, density: 0.45, tree },
    ],
    props: [
      ...at(PROPS.smallCactus, [8, 14], [15, 14], [26, 15]),
      ...rockGroup([11, 9], [28, 16]),
      ...at(PROPS.trunk, [12, 19]),
      ...at(PROPS.pebbles, [18, 19]),
    ],
    coins: [[3, 6], [19, 6], [29, 9], [22, 18]],
    monsters: [
      { kind: 'scorpion', tiles: [[6, 7], [8, 5], [5, 14]] },
      { kind: 'scorpion', tiles: [[25, 9], [28, 11]] },
      { kind: 'crab', tiles: [[8, 18], [16, 18]] },
    ],
  },
];
