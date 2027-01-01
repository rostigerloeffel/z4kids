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
  // Ledge above a corner where something is hidden
  terrain.raise({ column: 4, row: 22, columns: 2, rows: 3 });
  // Mesas of the canyon
  terrain.raise({ column: 8, row: 10, columns: 8, rows: 5 });
  terrain.raise({ column: 10, row: 10, columns: 4, rows: 2 }, 2);
  // The one on the right has a niche, the miner keeps his bombs there.
  terrain.raise({ column: 23, row: 8, columns: 8, rows: 3 });
  terrain.raise({ column: 23, row: 8, columns: 3, rows: 8 });
  terrain.raise({ column: 28, row: 8, columns: 3, rows: 8 });
  // Cliff with the beach cave
  terrain.raise({ column: 4, row: 30, columns: 13, rows: 7 });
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
    // Between mesas. Landmark: the stepped mesa. A miner has laid rails to the barred niche,
    // but his load does not get to the end of them.
    id: 'canyon',
    area: { column: 0, row: 0, columns: 36, rows: 30 },
    grass: [
      { column: 18, row: 19, columns: 8, rows: 4 },
      { column: 31, row: 9, columns: 3, rows: 5 },
    ],
    meadows: [{ center: [10, 24], radiusX: 5, radiusY: 2.6 }],
    woods: [{ column: 4, row: 20, columns: 12, rows: 9, density: 0.2, tree }],
    props: [
      ...rockGroup([17, 9], [32, 17], [5, 17]),
      ...at(PROPS.rail, [20, 19], [21, 19], [22, 19], [23, 19], [24, 19]),
      ...at(PROPS.cart, [30, 18]),
      ...at(PROPS.coalSmall, [29, 19]),
      ...at(PROPS.stones, [18, 12]),
      ...at(PROPS.smallCactus, [32, 8], [28, 25]),
      ...at(PROPS.cactus, [30, 24]),
    ],
    // In the corner below the western rock, and in the gap behind the barred niche
    coins: [[4, 27], [5, 27], [5, 28], [26, 7], [27, 7], [28, 7]],
    monsters: [
      { kind: 'stoneling', tiles: [[18, 7], [20, 9], [19, 13]] },
      { kind: 'scorpion', tiles: [[8, 23], [11, 25], [25, 26]] },
    ],
    figures: [{ person: 'emil', facing: 'down', column: 23, row: 21 }],
    plates: { 'miner-rails': [24, 19] },
    blocks: [[21, 19]],
    gates: [{ tiles: [[26, 17], [27, 17]], lock: ['miner-rails'] }],
    chests: [{ at: [26, 14], content: { kind: 'gear', gear: 'bombs' } }],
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
      ...at(PROPS.pot, [20, 19], [21, 19]),
      ...at(PROPS.smallCactus, [4, 25], [31, 26]),
      ...at(PROPS.cactus, [5, 26], [29, 25]),
      ...rockGroup([13, 26]),
    ],
    goods: [{ kind: 'date', tiles: [[11, 10], [26, 10], [12, 17]] }],
    chests: [{ at: [18, 13], content: { kind: 'coins', amount: 15 } }],
    monsters: [{ kind: 'scorpion', tiles: [[8, 26], [20, 26], [25, 25]] }],
  },
  {
    // Forecourt of the sand temple. Landmark: the entrance between statues in the red rock.
    // A rock has come down in front of it.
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
    monsters: [
      { kind: 'scorpion', tiles: [[8, 14], [6, 17]] },
      { kind: 'scorpion', tiles: [[25, 22], [28, 24]] },
    ],
    obstacles: [{ kind: 'boulder', at: [18, 11] }],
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
      ...at(PROPS.crate, [24, 18], [25, 18], [25, 17], [27, 23]),
      ...at(PROPS.pot, [22, 17], [23, 18]),
      ...at(PROPS.cactus, [26, 4], [30, 6]),
      ...at(PROPS.smallCactus, [28, 8]),
      ...at(PROPS.pebbles, [18, 18], [7, 18]),
      ...at(PROPS.waterRocks, [14, 26]),
      ...at(PROPS.waterStone, [17, 27]),
    ],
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
      ...at(PROPS.crate, [8, 7], [9, 7], [8, 6]),
      ...at(PROPS.cactus, [27, 2], [4, 4]),
      ...at(PROPS.smallCactus, [35, 7], [6, 7]),
      // A hiding place between the rocks, the first one to blow open.
      ...at(PROPS.boulder, [29, 3], [31, 1], [33, 2], [29, 5], [33, 4]),
      ...at(PROPS.trunk, [26, 19]),
      ...at(PROPS.pebbles, [10, 18]),
      ...at(PROPS.waterRocks, [22, 26]),
    ],
    figures: [
      { person: 'samira', facing: 'down', column: 13, row: 8 },
      { person: 'tarik', facing: 'left', column: 25, row: 9 },
    ],
    obstacles: [{ kind: 'boulder', at: [31, 5] }],
    coins: [[31, 3], [32, 3], [32, 4]],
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
    monsters: [
      { kind: 'scorpion', tiles: [[6, 7], [8, 5], [5, 14]] },
      { kind: 'scorpion', tiles: [[25, 9], [28, 11]] },
      { kind: 'crab', tiles: [[8, 18], [16, 18]] },
    ],
  },
];
