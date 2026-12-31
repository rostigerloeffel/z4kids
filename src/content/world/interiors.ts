import { PROPS, type Prop } from '../tilesets/armm1998/props';
import { CASTLE_TERRAIN, HOUSE_TERRAIN } from '../tilesets/armm1998/terrain';
import { at, type PlacedProp } from './assemble';
import { build, cave, type Interior, type RoomContent } from './rooms';
import type { Tile } from './terrain';

/**
 * A house with one room around the door in columns 7 and 8. `size` counts the two rows of wall, which
 * are rows 2 and 3. As small as its people need it: an empty floor looks like nobody lives there.
 */
function house({ id, size, ...content }: RoomContent & { readonly id: string; readonly size: readonly [number, number] }): Interior {
  const [columns, rows] = size;
  return build({
    rules: HOUSE_TERRAIN,
    size: [16, 14],
    rooms: [{ column: 8 - columns / 2, row: 2, columns, rows }],
    exits: [{ column: 7, row: 2 + rows, columns: 2 }],
    scenes: [{ ...content, id, area: { column: 0, row: 0, columns: 16, rows: 14 } }],
  });
}

/** Table or counter with things on it, their tiles count from its corner. */
function laid(
  table: Prop,
  [column, row]: Tile,
  things: readonly (readonly [thing: Prop, column: number, row: number])[],
): PlacedProp[] {
  return [
    { prop: table, column, row },
    ...things.map(([thing, right, down]) => ({
      prop: { sheet: thing.sheet, frames: thing.frames, lift: table.frames.length - 1 - down },
      column: column + right,
      row: row + down,
    })),
  ];
}

export const INTERIORS = {
  // Home: bed, fireplace and a laid table.
  home: house({
    id: 'home',
    size: [10, 9],
    props: [
      ...at(PROPS.picture, [4, 2]),
      ...at(PROPS.window, [5, 2]),
      ...at(PROPS.warmFireplace, [8, 2]),
      ...at(PROPS.bookshelf, [10, 3]),
      ...at(PROPS.bedYellow, [3, 4]),
      ...at(PROPS.leafPot, [4, 4]),
      ...at(PROPS.rug, [5, 6]),
      ...laid(PROPS.laidTable, [10, 6], [[PROPS.meal, 0, 1], [PROPS.jugs, 1, 0], [PROPS.plate, 2, 1]]),
      ...at(PROPS.chairWest, [9, 6]),
      ...at(PROPS.plant, [3, 9]),
      ...at(PROPS.pot, [11, 10], [12, 10]),
    ],
  }),
  // Shop: counter in front, shelves on the wall, supplies in the corner.
  shop: house({
    id: 'shop',
    size: [12, 9],
    props: [
      ...at(PROPS.shelf, [2, 2], [5, 2]),
      ...at(PROPS.window, [8, 2]),
      ...at(PROPS.portrait, [10, 2]),
      ...at(PROPS.cupboard, [11, 2]),
      ...laid(PROPS.counter, [3, 6], [[PROPS.plates, 0, 0], [PROPS.cups, 1, 0], [PROPS.blueFlower, 2, 0]]),
      ...laid(PROPS.counter, [6, 6], [[PROPS.glasses, 0, 0], [PROPS.openBook, 2, 0]]),
      ...at(PROPS.barrels, [12, 5]),
      ...at(PROPS.crates, [12, 8]),
      ...at(PROPS.sack, [11, 9], [11, 10]),
      ...at(PROPS.pot, [12, 10], [13, 10]),
      ...at(PROPS.leafPot, [2, 10]),
    ],
    figures: [{ person: 'frieda', facing: 'down', column: 9, row: 7 }],
  }),
  // House of the elder: books, plants and pictures.
  elder: house({
    id: 'elder',
    size: [10, 9],
    props: [
      ...at(PROPS.bookshelf, [3, 3], [6, 3]),
      ...at(PROPS.landscape, [9, 2]),
      ...at(PROPS.seaChart, [11, 2]),
      ...at(PROPS.bedPurple, [12, 4]),
      ...at(PROPS.leafPot, [11, 4]),
      ...laid(PROPS.table, [3, 6], [[PROPS.openBook, 1, 1], [PROPS.candlestick, 0, 0], [PROPS.cups, 2, 0]]),
      ...at(PROPS.chairEast, [6, 6]),
      ...at(PROPS.rug, [8, 6]),
      ...at(PROPS.plant, [3, 9], [12, 9]),
      ...at(PROPS.pot, [11, 10]),
    ],
    figures: [{ person: 'alwin', facing: 'down', column: 8, row: 5 }],
  }),
  // Farmhouse: large table, supplies, two beds.
  farmhouse: house({
    id: 'farmhouse',
    size: [10, 9],
    props: [
      ...at(PROPS.warmFireplace, [3, 2]),
      ...at(PROPS.window, [5, 2]),
      ...at(PROPS.cupboard, [7, 2]),
      ...at(PROPS.landscape, [10, 2]),
      ...at(PROPS.bedYellow, [11, 4], [12, 4]),
      ...laid(PROPS.laidTable, [4, 6], [[PROPS.plate, 0, 1], [PROPS.meal, 2, 1], [PROPS.jugs, 1, 0], [PROPS.blueFlower, 2, 0]]),
      ...at(PROPS.chairWest, [3, 6]),
      ...at(PROPS.chairEast, [7, 6]),
      ...at(PROPS.barrels, [11, 8]),
      ...at(PROPS.sack, [10, 9], [10, 10]),
      ...at(PROPS.pot, [11, 10], [12, 10]),
      ...at(PROPS.leafPot, [3, 10]),
    ],
  }),
  // Fishing hut: sparse, with supplies for the next trip.
  hut: house({
    id: 'hut',
    size: [8, 8],
    props: [
      ...at(PROPS.window, [5, 2]),
      ...at(PROPS.fireplace, [8, 2]),
      ...at(PROPS.seaChart, [10, 2]),
      ...at(PROPS.bedPurple, [4, 4]),
      ...laid(PROPS.table, [9, 5], [[PROPS.meal, 0, 1], [PROPS.candlestick, 1, 0]]),
      ...at(PROPS.chairWest, [8, 5]),
      ...at(PROPS.barrels, [4, 8]),
      ...at(PROPS.crates, [10, 8]),
    ],
  }),
  // Castle hall: long carpet between statues.
  'castle-hall': build({
    rules: CASTLE_TERRAIN,
    size: [28, 22],
    // The treasury lies behind the bars on the right.
    rooms: [
      { column: 3, row: 1, columns: 14, rows: 19 },
      { column: 17, row: 6, columns: 2, rows: 4 },
      { column: 19, row: 5, columns: 6, rows: 7 },
    ],
    exits: [{ column: 9, row: 20, columns: 2 }],
    scenes: [{
    id: 'castle-hall',
    area: { column: 0, row: 0, columns: 28, rows: 22 },
    props: [
      ...at(PROPS.banner, [5, 1], [8, 1], [11, 1], [14, 1]),
      ...at(PROPS.statue, [4, 5], [14, 5], [4, 10], [14, 10]),
      ...at(PROPS.rug, [8, 4]),
      ...at(PROPS.bookshelf, [3, 15]),
      ...at(PROPS.plant, [16, 17], [3, 18]),
      ...at(PROPS.flowerPot, [7, 3], [12, 3]),
    ],
    beams: [{ at: [3, 14], direction: 'right' }],
    crystals: { 'castle-light': [12, 8] },
    gates: [{ tiles: [[17, 8], [17, 9]], lock: ['castle-light'] }],
    chests: [
      { at: [21, 7], content: { kind: 'coins', amount: 50 } },
      { at: [23, 7], content: { kind: 'coins', amount: 50 } },
    ],
    figures: [{ person: 'theo', facing: 'down', column: 9, row: 4 }],
    }],
  }),
  // Connects mountain lake and waterfall. The bow lies on the stage. A lever beyond the water opens
  // the treasure chamber: only an arrow gets there. Two guardian statues show where to shoot from.
  'crystal-cave': cave({
    sheet: 'crystal',
    plan: `
      ####################################
      ######wwwwwww#######################
      ######wwwwwww#######################
      ######.......www#####wwwwwwwwww#####
      ######.......www###wwwwwwwwwwwwww###
      ######..........###ww..........ww###
      ######..........###..............###
      #########..########..............###
      #########..########~~~~~~~~~~~~~~###
      ###wwwwww..www#####~~~~~~~~~~~~~~###
      ###wwwwww..www#####~~~~~~~~~~~~~~###
      ###...........#####~~~~~~~~~~~~~~###
      ###...........wwwww..............###
      ###...........wwwww..............###
      ###...........xxxxx..............###
      ###...........=====.........^^^^^###
      ###...........=====.........^^^^^###
      ###...........xxxxx.........^^^^^###
      ###..~~~~.....#####.........mSSmm###
      ###..~~~~.....#####.........mSSmm###
      ###..~~~~.....#####..............###
      ###...........#####..............###
      ####..........######............####
      ######........########........######
      #############################..#####
      #############################..#####
      #############################..#####
      ####################################`,
    exits: [
      { column: 10, row: 24, columns: 2 },
      { column: 25, row: 24, columns: 2 },
    ],
    scenes: [
      {
        id: 'crystal-cave',
        area: { column: 0, row: 0, columns: 36, rows: 28 },
        meadows: [
          { center: [8, 14], radiusX: 5, radiusY: 2.5 },
          { center: [24, 20], radiusX: 5, radiusY: 3 },
        ],
        props: [
          ...at(PROPS.candle, [14, 12], [18, 12], [7, 1], [11, 1], [23, 3], [28, 3]),
          ...at(PROPS.caveIdol, [24, 13], [28, 14]),
          ...at(PROPS.crystalPink, [4, 11], [21, 5]),
          ...at(PROPS.crystalBlue, [12, 12], [29, 5], [20, 19], [7, 21]),
          ...at(PROPS.crystalBlueSmall, [6, 13], [22, 21], [31, 7], [9, 20]),
          ...at(PROPS.crystalPinkSmall, [13, 14], [28, 22], [19, 12], [3, 17]),
          ...at(PROPS.gemOre, [4, 9], [12, 10], [16, 13], [25, 4]),
          ...at(PROPS.caveWaterStone, [22, 10], [7, 19]),
          ...at(PROPS.cavePebbles, [9, 14], [24, 21]),
          ...at(PROPS.pot, [6, 3], [12, 3]),
        ],
        goods: [{ kind: 'crown', tiles: [[9, 5]] }],
        coins: [[7, 5], [11, 5]],
        monsters: [
          { kind: 'bat', tiles: [[22, 16], [26, 17], [25, 20]] },
          { kind: 'bat', tiles: [[5, 15], [11, 17]] },
        ],
        levers: { crystal: [26, 6] },
        // The light crosses both halves and ends at a statue. From the right spot on the far side it reaches over the lake.
        beams: [{ at: [3, 16], direction: 'right' }],
        crystals: { 'cave-light': [23, 6] },
        gates: [
          { tiles: [[9, 10], [10, 10]], lock: ['crystal'] },
          { tiles: [[13, 5], [13, 6]], lock: ['cave-light'] },
        ],
        obstacles: [{ kind: 'boulder', at: [29, 24] }],
        chests: [
          { at: [30, 16], content: { kind: 'gear', gear: 'bow' } },
          { at: [8, 3], content: { kind: 'coins', amount: 10 } },
          { at: [10, 3], content: { kind: 'heart' } },
          { at: [15, 5], content: { kind: 'coins', amount: 50 } },
          { at: [29, 26], content: { kind: 'coins', amount: 20 } },
        ],
      },
    ],
  }),
  // Shelter in the frost valley: fireplace and two beds for travellers.
  'snow-lodge': house({
    id: 'snow-lodge',
    size: [10, 9],
    props: [
      ...at(PROPS.window, [4, 2], [10, 2]),
      ...at(PROPS.warmFireplace, [7, 2]),
      ...at(PROPS.bedPurple, [3, 4], [12, 4]),
      ...at(PROPS.rug, [6, 5]),
      ...laid(PROPS.table, [10, 7], [[PROPS.cups, 0, 1], [PROPS.jugs, 1, 0], [PROPS.candlestick, 2, 0]]),
      ...at(PROPS.chairWest, [9, 7]),
      ...at(PROPS.barrels, [3, 9]),
      ...at(PROPS.sack, [5, 10]),
    ],
    chests: [{ at: [10, 4], content: { kind: 'gear', gear: 'lantern' } }],
    figures: [{ person: 'nils', facing: 'down', column: 5, row: 6 }],
  }),
  // House of the caravan: goods along the walls, the carpet in the middle.
  'caravan-house': house({
    id: 'caravan-house',
    size: [10, 8],
    props: [
      ...at(PROPS.shelf, [3, 2]),
      ...at(PROPS.window, [6, 2]),
      ...at(PROPS.seaChart, [8, 2]),
      ...at(PROPS.cupboard, [9, 2]),
      ...at(PROPS.leafPot, [12, 4]),
      ...at(PROPS.rug, [6, 6]),
      ...at(PROPS.sack, [3, 6], [3, 7], [4, 8], [3, 9]),
      ...at(PROPS.barrels, [11, 6]),
      ...at(PROPS.crates, [11, 8]),
    ],
    chests: [{ at: [7, 4], content: { kind: 'gear', gear: 'bombs' } }],
    figures: [{ person: 'amira', facing: 'down', column: 6, row: 6 }],
  }),
  // Hut of the woodcutter: firewood along the walls, the axe on show.
  'wood-hut': house({
    id: 'wood-hut',
    size: [8, 8],
    props: [
      ...at(PROPS.warmFireplace, [4, 2]),
      ...at(PROPS.picture, [7, 2]),
      ...at(PROPS.window, [9, 2]),
      ...at(PROPS.bedYellow, [11, 4]),
      ...laid(PROPS.table, [4, 6], [[PROPS.meal, 2, 1], [PROPS.jugs, 0, 0]]),
      ...at(PROPS.chairEast, [7, 6]),
      ...at(PROPS.crates, [10, 8]),
    ],
    chests: [{ at: [7, 4], content: { kind: 'gear', gear: 'axe' } }],
  }),
  // House of the herbalist: plants, books, small table.
  'herb-house': house({
    id: 'herb-house',
    size: [10, 9],
    props: [
      ...at(PROPS.bookshelf, [3, 3]),
      ...at(PROPS.window, [6, 2]),
      ...at(PROPS.warmFireplace, [8, 2]),
      ...at(PROPS.cupboard, [10, 2]),
      ...at(PROPS.leafPot, [3, 5], [12, 5], [12, 7], [11, 10]),
      ...laid(PROPS.table, [4, 6], [[PROPS.flowerVase, 0, 0], [PROPS.blueFlower, 1, 0], [PROPS.openBook, 2, 1]]),
      ...at(PROPS.chairEast, [7, 6]),
      ...at(PROPS.rug, [9, 7]),
      ...at(PROPS.plant, [3, 9], [12, 9]),
    ],
    figures: [{ person: 'mila', facing: 'left', column: 9, row: 6 }],
  }),
} as const satisfies Record<string, Interior>;
