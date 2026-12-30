import { PROPS } from '../tilesets/armm1998/props';
import {
  CASTLE_TERRAIN,
  CAVE_TERRAIN,
  HOUSE_TERRAIN,
  type TerrainRules,
} from '../tilesets/armm1998/terrain';
import { assemble, at, type PlaceMap, type SceneContent } from './assemble';
import { Terrain, type Tile, type TileArea } from './terrain';

/** Ausgang nach unten: Öffnung in der Mauer unter dem Raum. */
export interface Exit {
  readonly column: number;
  readonly row: number;
  readonly columns: number;
}

export interface Interior {
  readonly map: PlaceMap;
  readonly exits: readonly Exit[];
}

interface Plan extends Omit<SceneContent, 'area' | 'paths' | 'woods' | 'meadows' | 'clearings'> {
  readonly rules: TerrainRules;
  readonly size: Tile;
  /** Räume und Gänge. Die oberen beiden Reihen werden zur Wand. */
  readonly rooms: readonly TileArea[];
  readonly water?: readonly TileArea[];
  readonly exits: readonly Exit[];
}

const DARKNESS = 42;

function build({ rules, size, rooms, water = [], exits, ...content }: Plan): Interior {
  const [columns, rows] = size;
  const terrain = new Terrain(columns, rows, '#');
  rooms.forEach((room) => {
    terrain.fill(room, '.');
  });
  const walls: [Tile, string][] = [];
  terrain.each((column, row, symbol) => {
    if (symbol !== '.') return;
    if (terrain.at(column, row - 1) === '#') walls.push([[column, row], 'w']);
    else if (terrain.at(column, row - 2) === '#') walls.push([[column, row], 'v']);
  });
  walls.forEach(([[column, row], symbol]) => {
    terrain.set(column, row, symbol);
  });
  water.forEach((pool) => {
    terrain.fill(pool, '~');
  });
  exits.forEach((exit) => {
    terrain.fill({ ...exit, rows: 1 }, '.');
  });

  const area = { column: 0, row: 0, columns, rows };
  const sheet = rules === CAVE_TERRAIN ? 'cave' : 'interior';
  const map = assemble(sheet, terrain, rules, '#wv~', [{ ...content, area }]);
  // Unter einem Ausgang bleibt es dunkel, ein Mauerrand sähe verschlossen aus.
  const layers = map.layers.map((layer, index) =>
    index > 0
      ? layer
      : layer.map((line, row) =>
          line.map((frame, column) =>
            exits.some(
              (exit) =>
                row === exit.row + 1 &&
                column >= exit.column - 1 &&
                column <= exit.column + exit.columns,
            )
              ? DARKNESS
              : frame,
          ),
        ),
  );
  return { map: { ...map, layers }, exits };
}

/** Ein Haus füllt genau einen Bildschirm. */
const HOUSE = {
  rules: HOUSE_TERRAIN,
  size: [16, 14],
  rooms: [{ column: 2, row: 1, columns: 12, rows: 11 }],
  exits: [{ column: 7, row: 12, columns: 2 }],
} as const satisfies Partial<Plan>;

export const INTERIORS = {
  // Zuhause: Bett, Kamin und gedeckter Tisch.
  home: build({
    ...HOUSE,
    id: 'home',
    props: [
      ...at(PROPS.window, [5, 1]),
      ...at(PROPS.picture, [3, 1]),
      ...at(PROPS.fireplace, [8, 1]),
      ...at(PROPS.bookshelf, [11, 2]),
      ...at(PROPS.bedYellow, [2, 3]),
      ...at(PROPS.leafPot, [3, 3]),
      ...at(PROPS.rug, [7, 5]),
      ...at(PROPS.laidTable, [11, 6]),
      ...at(PROPS.stool, [10, 7]),
      ...at(PROPS.plant, [2, 10]),
    ],
    coins: [[13, 10]],
  }),
  // Laden: Tresen vorn, Regale an der Wand, Vorräte in der Ecke.
  shop: build({
    ...HOUSE,
    id: 'shop',
    props: [
      ...at(PROPS.shelf, [2, 1], [5, 1]),
      ...at(PROPS.cupboard, [11, 1]),
      ...at(PROPS.window, [8, 1]),
      ...at(PROPS.counter, [3, 6], [6, 6]),
      ...at(PROPS.barrels, [12, 5]),
      ...at(PROPS.crates, [12, 8]),
      ...at(PROPS.sack, [11, 9]),
      ...at(PROPS.leafPot, [2, 11]),
    ],
    figures: [{ kind: 'villager', look: 2, facing: 'down', column: 6, row: 5 }],
    coins: [[11, 11]],
  }),
  // Haus der Ältesten: Bücher, Pflanzen und Bilder.
  elder: build({
    ...HOUSE,
    id: 'elder',
    props: [
      ...at(PROPS.bookshelf, [2, 2], [5, 2]),
      ...at(PROPS.landscape, [9, 1]),
      ...at(PROPS.bedPurple, [13, 3]),
      ...at(PROPS.leafPot, [12, 3]),
      ...at(PROPS.table, [3, 6]),
      ...at(PROPS.stool, [6, 7]),
      ...at(PROPS.rug, [9, 7]),
      ...at(PROPS.plant, [2, 10], [13, 10]),
    ],
    figures: [{ kind: 'villager', look: 3, facing: 'down', column: 8, row: 5 }],
    coins: [[2, 5]],
  }),
  // Bauernhaus: großer Tisch, Vorräte, zwei Betten.
  farmhouse: build({
    ...HOUSE,
    id: 'farmhouse',
    props: [
      ...at(PROPS.fireplace, [3, 1]),
      ...at(PROPS.window, [6, 1]),
      ...at(PROPS.cupboard, [9, 1]),
      ...at(PROPS.bedYellow, [12, 3], [13, 3]),
      ...at(PROPS.laidTable, [4, 6]),
      ...at(PROPS.stool, [3, 7], [7, 7]),
      ...at(PROPS.barrels, [12, 9]),
      ...at(PROPS.sack, [11, 10]),
      ...at(PROPS.leafPot, [2, 11]),
    ],
    coins: [[13, 11]],
  }),
  // Fischerhütte: karg, mit Vorräten für die nächste Fahrt.
  hut: build({
    ...HOUSE,
    id: 'hut',
    props: [
      ...at(PROPS.window, [4, 1]),
      ...at(PROPS.fireplace, [8, 1]),
      ...at(PROPS.picture, [11, 1]),
      ...at(PROPS.bedPurple, [2, 3]),
      ...at(PROPS.table, [10, 6]),
      ...at(PROPS.stool, [9, 7]),
      ...at(PROPS.barrels, [2, 9]),
      ...at(PROPS.crates, [4, 9]),
    ],
    coins: [[3, 11]],
  }),
  // Burgsaal: langer Teppich zwischen Statuen.
  'castle-hall': build({
    id: 'castle-hall',
    rules: CASTLE_TERRAIN,
    size: [20, 22],
    rooms: [{ column: 3, row: 1, columns: 14, rows: 19 }],
    exits: [{ column: 9, row: 20, columns: 2 }],
    props: [
      ...at(PROPS.banner, [5, 1], [8, 1], [11, 1], [14, 1]),
      ...at(PROPS.statue, [4, 5], [14, 5], [4, 10], [14, 10]),
      ...at(PROPS.rug, [8, 4]),
      ...at(PROPS.bookshelf, [3, 15]),
      ...at(PROPS.plant, [16, 17], [3, 18]),
      ...at(PROPS.flowerPot, [7, 3], [12, 3]),
    ],
    figures: [{ kind: 'villager', look: 0, facing: 'down', column: 9, row: 4 }],
    coins: [[4, 14], [15, 14]],
  }),
  // Verbindet Bergsee und Wasserfall. Zwei Kammern mit See, dazwischen ein Gang.
  'crystal-cave': build({
    id: 'crystal-cave',
    rules: CAVE_TERRAIN,
    size: [36, 28],
    rooms: [
      { column: 3, row: 9, columns: 11, rows: 15 },
      { column: 13, row: 12, columns: 9, rows: 6 },
      { column: 20, row: 3, columns: 13, rows: 21 },
      { column: 6, row: 2, columns: 7, rows: 8 },
    ],
    water: [
      { column: 23, row: 8, columns: 7, rows: 5 },
      { column: 5, row: 18, columns: 4, rows: 3 },
    ],
    exits: [
      { column: 10, row: 24, columns: 2 },
      { column: 25, row: 24, columns: 2 },
    ],
    props: [
      ...at(PROPS.candle, [15, 12], [19, 12], [8, 2], [28, 3]),
      ...at(PROPS.caveIdol, [21, 14], [31, 14]),
      ...at(PROPS.caveRocks, [3, 12], [30, 21]),
      ...at(PROPS.caveStone, [5, 13], [29, 22], [32, 7]),
      ...at(PROPS.cavePebbles, [5, 15], [28, 21], [22, 20], [16, 16]),
      ...at(PROPS.caveWaterStone, [25, 10]),
      ...at(PROPS.chest, [9, 5]),
      ...at(PROPS.pot, [6, 4], [12, 4]),
    ],
    coins: [[7, 7], [9, 7], [11, 7], [31, 6], [21, 22]],
  }),
  // Bergwerk: Kohlehaufen an den Wänden, hinten eine Nebenkammer.
  mine: build({
    id: 'mine',
    rules: CAVE_TERRAIN,
    size: [30, 24],
    rooms: [
      { column: 9, row: 9, columns: 11, rows: 11 },
      { column: 3, row: 3, columns: 24, rows: 8 },
    ],
    exits: [{ column: 14, row: 20, columns: 2 }],
    props: [
      ...at(PROPS.candle, [6, 3], [14, 3], [22, 3]),
      ...at(PROPS.coal, [4, 6], [23, 5], [18, 12]),
      ...at(PROPS.coalSmall, [6, 7], [22, 7], [17, 13]),
      ...at(PROPS.crates, [24, 8]),
      ...at(PROPS.barrels, [9, 17]),
      ...at(PROPS.caveRocks, [10, 12]),
      ...at(PROPS.cavePebbles, [12, 13], [20, 8], [8, 9]),
    ],
    figures: [{ kind: 'villager', look: 1, facing: 'up', column: 19, row: 7 }],
    coins: [[4, 9], [25, 6], [12, 7], [18, 18]],
  }),
  // Strandhöhle: Flutbecken und dahinter der Schatz.
  'beach-cave': build({
    id: 'beach-cave',
    rules: CAVE_TERRAIN,
    size: [24, 24],
    rooms: [
      { column: 3, row: 2, columns: 18, rows: 13 },
      { column: 8, row: 14, columns: 8, rows: 6 },
    ],
    water: [{ column: 7, row: 7, columns: 10, rows: 4 }],
    exits: [{ column: 11, row: 20, columns: 2 }],
    props: [
      ...at(PROPS.candle, [5, 2], [18, 2]),
      ...at(PROPS.chest, [11, 4], [12, 4]),
      ...at(PROPS.pot, [10, 4], [13, 4]),
      ...at(PROPS.caveRocks, [3, 12], [19, 4]),
      ...at(PROPS.caveStone, [5, 13], [18, 13]),
      ...at(PROPS.cavePebbles, [4, 11], [9, 16], [14, 18]),
      ...at(PROPS.caveWaterStone, [9, 9], [14, 8]),
    ],
    coins: [[8, 5], [15, 5], [4, 8], [19, 8]],
  }),
} as const satisfies Record<string, Interior>;
