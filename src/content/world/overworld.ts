import { Terrain, type Tile } from './terrain';

/**
 * Level 1: the river valley.
 *
 * A mountain range stands in the north. The river drops into the valley as a waterfall in the northeast,
 * runs along the foot of the mountains, where it fills the moat of the castle, then turns south, divides the
 * village and embraces its island, flows through the meadows and reaches the sea. Forest grows in the west
 * down to the coast, fields lie in the east because the land is flat. The castle stands between two spurs of rock above the village.
 * The main road follows the river, a second one crosses it in the village.
 *
 * Mountains, dense forest and the sea bound the world.
 */
const COLUMNS = 112;
const ROWS = 116;

/** Coast lines as support points: where the sand and the water begin. */
const SAND_LINE: readonly Tile[] = [[0, 98], [20, 98], [34, 97], [48, 98], [70, 97], [84, 98], [111, 97]];
const SEA_LINE: readonly Tile[] = [[0, 107], [12, 105], [28, 107], [42, 105], [66, 105], [82, 107], [98, 105], [111, 107]];

export function createOverworld(): Terrain {
  const terrain = new Terrain(COLUMNS, ROWS, '.');
  raiseMountains(terrain);
  layCoast(terrain);
  layRiver(terrain);
  layRoads(terrain);
  return terrain;
}

function raiseMountains(terrain: Terrain): void {
  // Northern ridge with an irregular edge. The gaps at 16 and 41 hold cave entrances.
  terrain.raise({ column: 0, row: 0, columns: 12, rows: 9 });
  terrain.raise({ column: 12, row: 0, columns: 11, rows: 6 });
  // Together with the next one it frames the barred niche by the lake.
  terrain.raise({ column: 19, row: 6, columns: 3, rows: 2 });
  terrain.raise({ column: 23, row: 0, columns: 13, rows: 9 });
  // Two spurs hold the castle between them, the moat closes the third side.
  terrain.raise({ column: 36, row: 0, columns: 8, rows: 20 });
  terrain.raise({ column: 44, row: 0, columns: 21, rows: 3 });
  terrain.raise({ column: 65, row: 0, columns: 7, rows: 16 });
  terrain.raise({ column: 72, row: 0, columns: 15, rows: 7 });
  terrain.raise({ column: 87, row: 0, columns: 18, rows: 8 });
  terrain.raise({ column: 105, row: 0, columns: 7, rows: 26 });
  terrain.raise({ column: 0, row: 0, columns: 3, rows: 24 });
  // Ledges so that the edge does not look like masonry
  terrain.raise({ column: 3, row: 9, columns: 3, rows: 1 });
  terrain.raise({ column: 27, row: 9, columns: 5, rows: 1 });
  terrain.raise({ column: 74, row: 7, columns: 4, rows: 1 });
  terrain.raise({ column: 3, row: 19, columns: 1, rows: 4 });
  terrain.raise({ column: 104, row: 16, columns: 1, rows: 8 });
  // Second step
  terrain.raise({ column: 0, row: 0, columns: 9, rows: 4 }, 2);
  terrain.raise({ column: 12, row: 0, columns: 8, rows: 2 }, 2);
  terrain.raise({ column: 25, row: 0, columns: 9, rows: 4 }, 2);
  terrain.raise({ column: 37, row: 0, columns: 5, rows: 9 }, 2);
  terrain.raise({ column: 67, row: 0, columns: 4, rows: 7 }, 2);
  terrain.raise({ column: 87, row: 0, columns: 5, rows: 3 }, 2);
  terrain.raise({ column: 98, row: 0, columns: 6, rows: 3 }, 2);
  terrain.raise({ column: 107, row: 0, columns: 5, rows: 18 }, 2);
  // Hill in the deep forest with the root cave
  terrain.raise({ column: 14, row: 57, columns: 10, rows: 8 });
  terrain.raise({ column: 11, row: 58, columns: 3, rows: 4 });
  // Hill with the mine
  terrain.raise({ column: 98, row: 62, columns: 10, rows: 6 });
  // Cliffs at the coast
  terrain.raise({ column: 0, row: 90, columns: 4, rows: 15 });
  terrain.raise({ column: 97, row: 88, columns: 15, rows: 7 });
  terrain.raise({ column: 108, row: 88, columns: 4, rows: 17 });
}

function layCoast(terrain: Terrain): void {
  terrain.each((column, row) => {
    if (terrain.height(column, row) > 0) return;
    if (row >= lineAt(SEA_LINE, column)) terrain.set(column, row, '~');
    else if (row >= lineAt(SAND_LINE, column)) terrain.set(column, row, 's');
  });
}

function layRiver(terrain: Terrain): void {
  terrain.band(
    '~',
    3,
    [94, 0],
    [94, 13],
    [90, 18],
    [86, 18],
    [83, 17],
    [79, 16],
    [74, 17],
    [70, 18],
    [66, 17],
    [62, 18],
    [62, 24],
    [58, 29],
    [55, 33],
    [54, 38],
    [54, 46],
    [62, 54],
    [64, 58],
    [64, 60],
    [64, 65],
    [62, 67],
    [55, 67],
    [52, 70],
    [51, 75],
    [54, 81],
    [56, 86],
    [55, 92],
    [55, 104],
  );
  // In the village the river widens into a basin around an island.
  terrain.ellipse([60, 50.5], 8.6, 6.4, '~');
  terrain.fill({ column: 52, row: 46, columns: 4, rows: 9 }, '~');
  terrain.ellipse([59.5, 50.5], 6, 5.2, '.');
  terrain.fill({ column: 63, row: 45, columns: 3, rows: 1 }, '.');
  // Brook from the cliff in front of the beach cave
  terrain.band('~', 3, [100, 97], [100, 109]);
  // Basin below the waterfall
  terrain.ellipse([95, 13], 5.5, 3.6, '~');
  // Island below the waterfall, only hook or ice lead there.
  terrain.fill({ column: 93, row: 12, columns: 4, rows: 3 }, '.');
  terrain.fill({ column: 95, row: 12, columns: 3, rows: 4 }, '.');
  // Moat
  terrain.band('~', 3, [44, 17], [50, 17], [54, 18], [58, 17], [62, 18]);
  // River mouth, wider towards the south
  for (let row = 92; row < 107; row++) {
    const spread = Math.floor((row - 90) / 3);
    terrain.fill({ column: 55 - spread, row, columns: 3 + 2 * spread, rows: 1 }, '~');
  }
  // Mountain lake and forest pond
  terrain.ellipse([7.5, 15], 3.6, 2.6, '~');
  terrain.ellipse([25.5, 53.5], 3.2, 2.4, '~');
  // Oxbow in the meadows: the river ran here before it dug a new bed.
  terrain.band('~', 3, [62, 79], [65, 82], [70, 82], [72, 80]);
  // Open water on both sides of the pier, otherwise nobody could cast a line from there.
  terrain.fill({ column: 66, row: 81, columns: 6, rows: 1 }, '~');
  // A cove, so that the south shore does not run straight.
  terrain.fill({ column: 71, row: 84, columns: 3, rows: 2 }, '~');
  // Islands with treasure in sight of the shore
  terrain.fill({ column: 64, row: 81, columns: 2, rows: 2 }, '.');
  terrain.fill({ column: 24, row: 109, columns: 2, rows: 2 }, 's');
}

function layRoads(terrain: Terrain): void {
  // Main road: castle, village, meadows, beach
  terrain.fadingRoad(3, [50, 23], [49, 29], [49, 57], [46, 61], [40, 64], [40, 70], [42, 76], [42, 82], [40, 88], [40, 93]);
  // Cross road: forest edge, village, bridge, farm
  terrain.road(3, [24, 43], [30, 42], [69, 42], [75, 43], [81, 42], [92, 42]);
  // Mountain road: mountain lake, castle, bridge, spring
  terrain.road(3, [30, 19], [36, 23], [44, 23], [52, 24], [58, 22], [67, 22], [73, 24], [80, 22], [86, 23], [92, 22]);
  terrain.road(2, [12, 19], [17, 20], [24, 18], [30, 19]);
  // East road: spring, farm, hills, cliff beach
  terrain.fadingRoad(3, [92, 22], [94, 27], [92, 33], [92, 48], [91, 54], [93, 65], [92, 74], [90, 80], [92, 87], [92, 93]);
  // Forest path: mountain lake, northern forest, deep forest, fishing bay
  terrain.road(2, [24, 43], [18, 43], [18, 50], [13, 51], [8, 50], [6, 44], [8, 36], [12, 29], [12, 19]);
  terrain.road(2, [8, 50], [6, 56], [8, 62], [14, 68], [14, 83], [8, 89], [8, 94], [14, 94]);
  // Hidden trail from the deep forest to the meadows
  terrain.road(2, [14, 80], [22, 82], [31, 79], [42, 80]);
  // Across the wooden bridge to the hills
  terrain.road(2, [50, 59], [55, 62], [58, 64], [58, 71], [62, 75], [70, 76], [78, 73], [84, 74], [92, 74]);
  // To the caves
  terrain.road(2, [16, 8], [16, 19]);
  terrain.road(2, [81, 9], [82, 13], [82, 22]);
  terrain.road(2, [102, 10], [102, 18], [98, 22], [92, 22]);
  terrain.road(2, [17, 70], [15, 72]);
  terrain.road(2, [94, 72], [103, 72], [103, 70]);
}

/** Row of the line in this column, straight between the support points. */
function lineAt(points: readonly Tile[], column: number): number {
  for (const [index, to] of points.entries()) {
    const from = points[index - 1] ?? to;
    if (column <= to[0]) {
      const share = to[0] === from[0] ? 0 : (column - from[0]) / (to[0] - from[0]);
      return Math.round(from[1] + share * (to[1] - from[1]));
    }
  }
  return points.at(-1)?.[1] ?? 0;
}
