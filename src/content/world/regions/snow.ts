import { PROPS } from '../../tilesets/armm1998/props';
import { at, type SceneContent } from '../assemble';
import { hedgeRing, icicleRing, rockGroup } from '../groups';
import { Terrain } from '../terrain';

/**
 * The frost valley, a high valley north of the mountains. One arrives from the tunnel at the shelter.
 * A cold lake lies in the middle, fir forest stands in the east, glaciers rise in the north.
 * The ice temple lies at their foot. A circular path connects everything, rock walls close it off.
 */
export function createSnow(): Terrain {
  const terrain = new Terrain(108, 60, '.');
  // Glacier edge with ledges, above it a second step
  terrain.raise({ column: 0, row: 0, columns: 108, rows: 4 });
  terrain.raise({ column: 0, row: 0, columns: 14, rows: 8 });
  terrain.raise({ column: 24, row: 0, columns: 14, rows: 6 });
  terrain.raise({ column: 46, row: 0, columns: 17, rows: 8 });
  terrain.raise({ column: 72, row: 0, columns: 10, rows: 7 });
  terrain.raise({ column: 90, row: 0, columns: 18, rows: 9 });
  terrain.raise({ column: 4, row: 0, columns: 8, rows: 4 }, 2);
  terrain.raise({ column: 49, row: 0, columns: 11, rows: 4 }, 2);
  terrain.raise({ column: 94, row: 0, columns: 9, rows: 5 }, 2);
  // Sides and south
  terrain.raise({ column: 0, row: 0, columns: 3, rows: 60 });
  terrain.raise({ column: 105, row: 0, columns: 3, rows: 60 });
  terrain.raise({ column: 0, row: 57, columns: 108, rows: 3 });
  // Hill with the tunnel, rock needles in the crags
  terrain.raise({ column: 7, row: 34, columns: 11, rows: 5 });
  terrain.raise({ column: 77, row: 21, columns: 6, rows: 4 });
  terrain.raise({ column: 96, row: 17, columns: 6, rows: 4 });
  // Ledges of the side walls, each leaves a cleft beside a hill that leads to something hidden.
  terrain.raise({ column: 103, row: 17, columns: 2, rows: 3 });
  terrain.raise({ column: 3, row: 35, columns: 3, rows: 3 });
  terrain.ellipse([54, 44], 9, 5.5, '~');
  // Island with a chest, only ice leads there.
  terrain.ellipse([56, 42], 2.2, 1.6, '.');
  terrain.ellipse([10, 21], 4, 2.6, '~');
  // Circular path
  terrain.road(2, [12, 41], [12, 47], [20, 47], [30, 49], [38, 52], [48, 54], [62, 53], [68, 49], [76, 47], [87, 47], [88, 38], [87, 29], [89, 17], [76, 15], [62, 17], [54, 16], [44, 17], [34, 15], [22, 17], [21, 27], [23, 36], [20, 47]);
  terrain.road(2, [27, 9], [28, 12], [30, 16]);
  terrain.road(2, [54, 10], [54, 16]);
  return terrain;
}

const tree = PROPS.pine;

export const SNOW: readonly SceneContent[] = [
  {
    // End of the glacier with a melt lake. Landmark: the lake below the ice wall.
    id: 'glacier',
    area: { column: 0, row: 0, columns: 36, rows: 30 },
    grass: [
      { column: 19, row: 10, columns: 6, rows: 4 },
      { column: 14, row: 13, columns: 4, rows: 3 },
      { column: 3, row: 13, columns: 4, rows: 5 },
    ],
    woods: [
      { column: 3, row: 24, columns: 15, rows: 6, density: 0.8, tree },
      { column: 25, row: 20, columns: 11, rows: 10, density: 0.6, tree },
      { column: 0, row: 0, columns: 36, rows: 8, density: 0.3, tree, plateau: true },
    ],
    props: [
      // Crack in the ice wall
      ...at(PROPS.caveEntrance, [27, 6]),
      ...rockGroup([5, 11], [31, 9]),
      ...at(PROPS.boulder, [15, 9]),
      ...at(PROPS.stones, [17, 10]),
      ...at(PROPS.waterStone, [11, 20]),
      ...at(PROPS.trunk, [15, 21]),
    ],
    monsters: [
      { kind: 'frostling', tiles: [[9, 13], [12, 15], [14, 12]] },
      { kind: 'stoneling', tiles: [[28, 13], [32, 12]] },
    ],
  },
  {
    // Square in front of the ice temple. Landmark: the entrance between two statues.
    // Its gate only opens while the fires of the village burn.
    id: 'ice-temple-gate',
    area: { column: 36, row: 0, columns: 36, rows: 30 },
    grass: [
      { column: 3, row: 11, columns: 8, rows: 3 },
      { column: 25, row: 11, columns: 8, rows: 3 },
      { column: 15, row: 25, columns: 6, rows: 3 },
    ],
    paths: [{ column: 14, row: 12, columns: 10, rows: 4 }],
    woods: [
      { column: 0, row: 21, columns: 14, rows: 9, density: 0.75, tree },
      { column: 22, row: 21, columns: 14, rows: 9, density: 0.75, tree },
      { column: 0, row: 0, columns: 36, rows: 8, density: 0.3, tree, plateau: true },
    ],
    props: [
      ...at(PROPS.caveEntrance, [18, 8]),
      ...at(PROPS.statue, [15, 10], [21, 10]),
      ...at(PROPS.banner, [13, 11], [24, 11]),
      ...rockGroup([5, 8], [29, 8]),
      ...at(PROPS.stump, [17, 24]),
    ],
    gates: [{ tiles: [[17, 11], [18, 11], [19, 11], [20, 11]], lock: ['fire-west', 'fire-south', 'fire-east'] }],
    monsters: [{ kind: 'frostling', tiles: [[15, 21], [19, 21], [18, 23]] }],
  },
  {
    // Narrow crags in the northeast, barren and steep. Landmark: two rock needles by the path.
    id: 'ice-peaks',
    area: { column: 72, row: 0, columns: 36, rows: 30 },
    grass: [
      { column: 3, row: 10, columns: 8, rows: 3 },
      { column: 13, row: 23, columns: 6, rows: 5 },
      { column: 20, row: 18, columns: 4, rows: 3 },
    ],
    woods: [
      { column: 20, row: 24, columns: 13, rows: 6, density: 0.5, tree },
      { column: 0, row: 0, columns: 36, rows: 9, density: 0.3, tree, plateau: true },
    ],
    clearings: [{ column: 26, row: 22, columns: 7, rows: 8 }],
    props: [
      ...icicleRing(5, 19, 2, 1),
      // The cleft beside the eastern needle is the only way to the corner behind it.
      ...at(PROPS.iceSpikes, [30, 18]),
      ...at(PROPS.boulder, [25, 23], [24, 25], [26, 27], [28, 28], [30, 28]),
      ...at(PROPS.stones, [32, 28], [32, 29]),
      ...at(PROPS.rocks, [31, 25]),
      ...rockGroup([12, 8], [5, 26]),
      ...at(PROPS.boulder, [21, 13], [12, 21]),
      ...at(PROPS.stones, [23, 14], [14, 23]),
      ...at(PROPS.stone, [11, 11]),
    ],
    chests: [{ at: [5, 19], content: { kind: 'costume', piece: 'wizard-trousers' } }, { at: [29, 26], content: { kind: 'coins', amount: 30 } }],
    monsters: [
      { kind: 'stoneling', tiles: [[26, 13], [29, 15], [22, 21]] },
      { kind: 'stoneling', tiles: [[15, 22], [12, 24]] },
    ],
  },
  {
    // Rest for travellers from the tunnel. Landmark: the shelter with three cold fire bowls.
    id: 'snow-village',
    area: { column: 0, row: 30, columns: 36, rows: 30 },
    grass: [
      { column: 18, row: 6, columns: 8, rows: 3 },
      { column: 14, row: 16, columns: 6, rows: 3 },
      { column: 31, row: 16, columns: 3, rows: 4 },
    ],
    paths: [{ column: 25, row: 12, columns: 6, rows: 3 }],
    woods: [
      { column: 3, row: 19, columns: 8, rows: 8, density: 0.9, tree },
      { column: 13, row: 22, columns: 20, rows: 5, density: 0.8, tree },
      { column: 27, row: 0, columns: 9, rows: 6, density: 0.7, tree },
      { column: 7, row: 4, columns: 11, rows: 5, density: 0.4, tree, plateau: true },
    ],
    props: [
      ...at(PROPS.caveEntrance, [12, 9]),
      ...at(PROPS.house, [26, 7]),
      ...at(PROPS.trunk, [31, 11]),
      ...at(PROPS.stump, [32, 13]),
      ...at(PROPS.barrels, [24, 10]),
      ...at(PROPS.pot, [23, 12], [24, 13]),
      // Snow fort of the children, with their treasure inside
      ...hedgeRing(5, 14, 3, 3),
      ...at(PROPS.pot, [6, 14]),
      // A snowy bush hides the cleft beside the hill, the coins lie in the corner behind it.
      ...at(PROPS.bush, [6, 9]),
    ],
    torches: { 'fire-west': [24, 15], 'fire-south': [28, 17], 'fire-east': [33, 15] },
    figures: [{ person: 'ida', facing: 'down', column: 29, row: 14 }],
    coins: [[5, 15], [7, 15], [6, 16], [4, 2], [3, 3], [5, 3]],
  },
  {
    // Cold lake with island stones. Landmark: the water itself.
    id: 'frozen-lake',
    area: { column: 36, row: 30, columns: 36, rows: 30 },
    grass: [
      { column: 9, row: 6, columns: 10, rows: 3 },
      { column: 3, row: 16, columns: 5, rows: 4 },
      { column: 27, row: 18, columns: 6, rows: 3 },
    ],
    woods: [
      { column: 0, row: 0, columns: 36, rows: 5, density: 0.85, tree },
      { column: 0, row: 5, columns: 6, rows: 10, density: 0.6, tree },
      { column: 30, row: 5, columns: 6, rows: 9, density: 0.6, tree },
    ],
    props: [
      ...at(PROPS.waterRocks, [15, 12]),
      ...at(PROPS.waterStone, [22, 15], [13, 16]),
      ...at(PROPS.waterPebbles, [17, 14]),
      ...rockGroup([28, 17], [6, 17]),
      ...at(PROPS.trunk, [8, 7]),
    ],
    chests: [{ at: [20, 12], content: { kind: 'coins', amount: 15 } }],
    goods: [{ kind: 'fish', tiles: [[13, 20]] }],
    monsters: [
      { kind: 'frostling', tiles: [[12, 6], [15, 6], [23, 6]] },
      { kind: 'frostling', tiles: [[29, 14], [31, 16]] },
    ],
  },
  {
    // Dense fir forest with a clearing. Landmark: the stump in the middle of it.
    id: 'pine-forest',
    area: { column: 72, row: 30, columns: 36, rows: 30 },
    grass: [
      { column: 20, row: 7, columns: 10, rows: 3 },
      { column: 22, row: 11, columns: 8, rows: 3 },
      { column: 4, row: 8, columns: 5, rows: 3 },
    ],
    woods: [{ column: 0, row: 0, columns: 33, rows: 27, density: 0.95, tree }],
    clearings: [
      { column: 20, row: 6, columns: 11, rows: 9 },
      { column: 17, row: 9, columns: 4, rows: 3 },
      { column: 4, row: 5, columns: 8, rows: 7 },
      { column: 6, row: 11, columns: 3, rows: 6 },
    ],
    props: [
      ...at(PROPS.pine, [12, 5], [14, 6], [14, 8], [12, 9]),
      ...at(PROPS.stump, [25, 9]),
      ...at(PROPS.trunk, [22, 13]),
      ...at(PROPS.boulder, [6, 6]),
      ...at(PROPS.stones, [8, 7]),
      ...at(PROPS.stone, [10, 7], [11, 6]),
    ],
    obstacles: [{ kind: 'notched-tree', at: [11, 7] }],
    chests: [{ at: [13, 7], content: { kind: 'coins', amount: 20 } }],
    monsters: [
      { kind: 'log', tiles: [[23, 8], [28, 9], [26, 12]] },
      { kind: 'frostling', tiles: [[7, 9], [9, 10]] },
    ],
  },
];
