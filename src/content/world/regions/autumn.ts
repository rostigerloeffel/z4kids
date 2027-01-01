import { fence, PROPS, soilBed } from '../../tilesets/armm1998/props';
import { at, type SceneContent } from '../assemble';
import { bushField, bushGroup, rockGroup } from '../groups';
import { Terrain } from '../terrain';

/**
 * The autumn heights east of the farmland. The tunnel of the mine ends at a hamlet.
 * A circular path leads past the leaf pond to the lookout rock with its pegged niche
 * and back through the golden forest. Rock edges close off the highland.
 */
export function createAutumn(): Terrain {
  const terrain = new Terrain(72, 60, '.');
  terrain.raise({ column: 0, row: 0, columns: 72, rows: 3 });
  terrain.raise({ column: 8, row: 0, columns: 10, rows: 5 });
  terrain.raise({ column: 28, row: 0, columns: 7, rows: 4 });
  terrain.raise({ column: 0, row: 0, columns: 3, rows: 60 });
  terrain.raise({ column: 69, row: 0, columns: 3, rows: 60 });
  terrain.raise({ column: 0, row: 57, columns: 72, rows: 3 });
  terrain.raise({ column: 5, row: 33, columns: 12, rows: 5 });
  // Lookout rock with a second step
  terrain.raise({ column: 44, row: 6, columns: 15, rows: 7 });
  // Its niche faces the path
  terrain.raise({ column: 44, row: 6, columns: 5, rows: 9 });
  terrain.raise({ column: 52, row: 6, columns: 7, rows: 9 });
  terrain.raise({ column: 46, row: 7, columns: 9, rows: 4 }, 2);
  // Rock with a niche that opens to the south
  terrain.raise({ column: 60, row: 5, columns: 8, rows: 3 });
  terrain.raise({ column: 60, row: 5, columns: 3, rows: 8 });
  terrain.raise({ column: 65, row: 5, columns: 3, rows: 8 });
  terrain.raise({ column: 59, row: 7, columns: 1, rows: 3 });
  terrain.raise({ column: 68, row: 6, columns: 1, rows: 5 });
  terrain.ellipse([53, 43], 5.5, 3.6, '~');
  terrain.road(2, [10, 40], [10, 46], [22, 47], [34, 50], [48, 51], [60, 49], [64, 42], [63, 30], [62, 22], [50, 20], [38, 21], [24, 18], [21, 28], [23, 38], [22, 47]);
  terrain.road(2, [50, 17], [50, 20]);
  // To the hut of the woodcutter
  terrain.road(2, [24, 18], [16, 17], [12, 15], [11, 12]);
  return terrain;
}

export const AUTUMN: readonly SceneContent[] = [
  {
    // Colorful forest with two clearings. Landmark: the fallen giant by the path.
    id: 'golden-wood',
    area: { column: 0, row: 0, columns: 36, rows: 30 },
    grass: [
      { column: 8, row: 13, columns: 8, rows: 3 },
      { column: 27, row: 24, columns: 6, rows: 3 },
      { column: 16, row: 17, columns: 6, rows: 3 },
    ],
    woods: [{ column: 3, row: 3, columns: 33, rows: 27, density: 0.93 }],
    clearings: [
      { column: 7, row: 9, columns: 10, rows: 8 },
      { column: 15, row: 15, columns: 9, rows: 6 },
      { column: 27, row: 23, columns: 7, rows: 5 },
      { column: 22, row: 23, columns: 6, rows: 3 },
      { column: 9, row: 7, columns: 6, rows: 4 },
      { column: 16, row: 11, columns: 3, rows: 2 },
    ],
    props: [
      // The hut of the woodcutter, wood in front of it. A notched tree beside it hides a chest.
      ...at(PROPS.house, [9, 7]),
      ...at(PROPS.barrels, [14, 10]),
      ...at(PROPS.forestTree, [17, 9], [19, 9], [19, 11], [17, 13], [19, 13]),
      ...at(PROPS.trunk, [18, 20]),
      ...at(PROPS.stump, [7, 12]),
      ...at(PROPS.stones, [8, 11]),
      ...at(PROPS.stone, [16, 10]),
      ...at(PROPS.boulder, [30, 24]),
    ],
    obstacles: [{ kind: 'notched-tree', at: [16, 11] }],
    chests: [{ at: [18, 11], content: { kind: 'coins', amount: 15 } }],
    monsters: [
      { kind: 'log', tiles: [[16, 19], [20, 18], [21, 16]] },
      { kind: 'slime', tiles: [[28, 24], [29, 23]] },
    ],
  },
  {
    // Open height with rock. Landmark: the lookout rock with the cave entrance below.
    id: 'lookout',
    area: { column: 36, row: 0, columns: 36, rows: 30 },
    grass: [
      { column: 28, row: 22, columns: 5, rows: 4 },
      { column: 3, row: 16, columns: 4, rows: 3 },
    ],
    meadows: [
      { center: [7, 13], radiusX: 4, radiusY: 4 },
      { center: [17, 25], radiusX: 6, radiusY: 2.6 },
    ],
    woods: [
      { column: 24, row: 5, columns: 9, rows: 9, density: 0.6 },
      { column: 0, row: 5, columns: 8, rows: 4, density: 0.6 },
      { column: 0, row: 25, columns: 9, rows: 5, density: 0.8 },
      { column: 8, row: 7, columns: 14, rows: 8, density: 0.4, plateau: true },
    ],
    clearings: [{ column: 25, row: 9, columns: 6, rows: 8 }],
    props: [
      ...rockGroup([10, 17], [19, 17]),
      ...at(PROPS.stump, [6, 12]),
      ...at(PROPS.boulder, [23, 14]),
      // Whoever lets something grow on the plate opens the niche.
      ...at(soilBed(3, 2), [27, 17]),
    ],
    plates: { 'lookout-bed': [29, 18] },
    gates: [{ tiles: [[27, 14], [28, 14]], lock: ['lookout-bed'] }],
    // At the end of the path: pegs in front of the niche in the lookout rock.
    obstacles: [{ kind: 'peg', at: [12, 16] }, { kind: 'peg', at: [13, 16] }, { kind: 'peg', at: [14, 16] }, { kind: 'peg', at: [15, 16] }],
    chests: [
      { at: [27, 11], content: { kind: 'coins', amount: 20 } },
      { at: [14, 15], content: { kind: 'coins', amount: 25 } },
    ],
    monsters: [
      { kind: 'stoneling', tiles: [[23, 17], [26, 19], [22, 20]] },
      { kind: 'slime', tiles: [[14, 25], [18, 26], [20, 24]] },
    ],
  },
  {
    // Small hamlet at the foot of the mine. Landmark: the lonely house with the garden.
    id: 'autumn-hamlet',
    area: { column: 0, row: 30, columns: 36, rows: 30 },
    grass: [
      { column: 14, row: 14, columns: 6, rows: 3 },
      { column: 29, row: 19, columns: 4, rows: 3 },
    ],
    paths: [
      { column: 26, row: 11, columns: 7, rows: 3 },
      { column: 24, row: 11, columns: 3, rows: 2 },
    ],
    woods: [
      { column: 3, row: 11, columns: 6, rows: 16, density: 0.85 },
      { column: 12, row: 21, columns: 19, rows: 6, density: 0.75 },
      { column: 26, row: 0, columns: 10, rows: 5, density: 0.8 },
      { column: 5, row: 3, columns: 12, rows: 5, density: 0.5, plateau: true },
    ],
    clearings: [{ column: 32, row: 6, columns: 4, rows: 2 }, { column: 32, row: 8, columns: 2, rows: 2 }],
    props: [
      // Behind the house a gap between these trees leads to hidden coins in the next scene.
      ...at(PROPS.forestTree, [34, 4], [34, 8]),
      ...at(PROPS.caveEntrance, [10, 8]),
      ...at(PROPS.closedHouse, [27, 5]),
      ...at(PROPS.cabbageCrate, [25, 9]),
      ...at(PROPS.pot, [32, 10]),
      ...at(PROPS.pot, [33, 12], [33, 13]),
      // Pumpkins behind the house
      ...bushField(27, 14, 5, 1),
      ...at(fence(5), [27, 16]),
      ...bushGroup([13, 12], [30, 18]),
    ],
    figures: [{ person: 'knut', facing: 'down', column: 25, row: 13 }],
    // In the corner behind the cleft beside the mine
    coins: [[4, 2], [3, 3], [5, 3]],
  },
  {
    // Pond full of leaves. Landmark: the water between red trees.
    id: 'leaf-pond',
    area: { column: 36, row: 30, columns: 36, rows: 30 },
    grass: [
      { column: 9, row: 19, columns: 8, rows: 3 },
      { column: 26, row: 8, columns: 5, rows: 4 },
    ],
    woods: [
      { column: 0, row: 0, columns: 25, rows: 6, density: 0.8 },
      { column: 0, row: 6, columns: 7, rows: 9, density: 0.7 },
      { column: 3, row: 24, columns: 28, rows: 3, density: 0.6 },
    ],
    clearings: [{ column: 0, row: 6, columns: 2, rows: 2 }, { column: 2, row: 5, columns: 4, rows: 4 }],
    props: [
      // The coins show between the trees, but the only way to it starts behind the house in the west.
      ...at(PROPS.forestTree, [0, 4], [0, 8], [2, 3], [4, 3], [2, 8], [4, 8], [6, 4], [6, 6], [6, 8]),
      // A second row, staggered so that its trunks end the room below the crowns of the first one
      ...at(PROPS.forestTree, [8, 5], [8, 7]),
      ...at(PROPS.lilies, [15, 13]),
      ...at(PROPS.lily, [19, 12], [17, 15]),
      ...at(PROPS.waterStone, [20, 14]),
      ...at(PROPS.trunk, [9, 17]),
      ...at(PROPS.stump, [25, 10]),
      ...bushGroup([22, 7], [8, 9]),
    ],
    goods: [{ kind: 'herb', tiles: [[13, 19], [25, 8], [7, 12]] }],
    monsters: [
      { kind: 'slime', tiles: [[11, 11], [10, 14], [13, 8]] },
      { kind: 'log', tiles: [[24, 13], [25, 16]] },
    ],
    coins: [[3, 5], [5, 5], [4, 6], [3, 7], [5, 7]],
  },
];
