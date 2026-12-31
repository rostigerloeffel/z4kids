import { PROPS } from '../tilesets/armm1998/props';
import { CASTLE_TERRAIN, HOUSE_TERRAIN } from '../tilesets/armm1998/terrain';
import { at } from './assemble';
import { build, cave, type Interior, type RoomContent } from './rooms';

/** A house fills exactly one screen. */
function house({ id, ...content }: RoomContent & { readonly id: string }): Interior {
  return build({
    rules: HOUSE_TERRAIN,
    size: [16, 14],
    rooms: [{ column: 2, row: 1, columns: 12, rows: 11 }],
    exits: [{ column: 7, row: 12, columns: 2 }],
    scenes: [{ ...content, id, area: { column: 0, row: 0, columns: 16, rows: 14 } }],
  });
}

export const INTERIORS = {
  // Home: bed, fireplace and a laid table.
  home: house({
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
      ...at(PROPS.chairWest, [10, 6]),
      ...at(PROPS.plant, [2, 10]),
      ...at(PROPS.pot, [11, 11], [12, 11]),
    ],
    coins: [[13, 10]],
  }),
  // Shop: counter in front, shelves on the wall, supplies in the corner.
  shop: house({
    id: 'shop',
    props: [
      ...at(PROPS.shelf, [2, 1], [5, 1]),
      ...at(PROPS.cupboard, [11, 1]),
      ...at(PROPS.window, [8, 1]),
      ...at(PROPS.counter, [3, 6], [6, 6]),
      ...at(PROPS.barrels, [12, 5]),
      ...at(PROPS.crates, [12, 8]),
      ...at(PROPS.sack, [11, 9]),
      ...at(PROPS.pot, [12, 11], [13, 11]),
      ...at(PROPS.leafPot, [2, 11]),
    ],
    figures: [{ person: 'frieda', facing: 'down', column: 9, row: 7 }],
    coins: [[11, 11]],
  }),
  // House of the elder: books, plants and pictures.
  elder: house({
    id: 'elder',
    props: [
      ...at(PROPS.bookshelf, [2, 2], [5, 2]),
      ...at(PROPS.landscape, [9, 1]),
      ...at(PROPS.bedPurple, [13, 3]),
      ...at(PROPS.leafPot, [12, 3]),
      ...at(PROPS.table, [3, 6]),
      ...at(PROPS.chairEast, [6, 6]),
      ...at(PROPS.rug, [9, 7]),
      ...at(PROPS.plant, [2, 10], [13, 10]),
      ...at(PROPS.pot, [11, 11], [12, 11]),
    ],
    figures: [{ person: 'alwin', facing: 'down', column: 8, row: 5 }],
    coins: [[2, 5]],
  }),
  // Farmhouse: large table, supplies, two beds.
  farmhouse: house({
    id: 'farmhouse',
    props: [
      ...at(PROPS.fireplace, [3, 1]),
      ...at(PROPS.window, [6, 1]),
      ...at(PROPS.cupboard, [9, 1]),
      ...at(PROPS.bedYellow, [12, 3], [13, 3]),
      ...at(PROPS.laidTable, [4, 6]),
      ...at(PROPS.chairWest, [3, 6]),
      ...at(PROPS.chairEast, [7, 6]),
      ...at(PROPS.barrels, [12, 9]),
      ...at(PROPS.sack, [11, 10]),
      ...at(PROPS.leafPot, [2, 11]),
    ],
    coins: [[13, 11]],
  }),
  // Fishing hut: sparse, with supplies for the next trip.
  hut: house({
    id: 'hut',
    props: [
      ...at(PROPS.window, [4, 1]),
      ...at(PROPS.fireplace, [8, 1]),
      ...at(PROPS.picture, [11, 1]),
      ...at(PROPS.bedPurple, [2, 3]),
      ...at(PROPS.table, [10, 6]),
      ...at(PROPS.chairWest, [9, 6]),
      ...at(PROPS.barrels, [2, 9]),
      ...at(PROPS.crates, [4, 9]),
    ],
    coins: [[3, 11]],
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
    coins: [[4, 14], [15, 14]],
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
        coins: [[7, 5], [11, 5], [32, 17], [21, 21]],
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
    props: [
      ...at(PROPS.fireplace, [7, 1]),
      ...at(PROPS.window, [3, 1], [11, 1]),
      ...at(PROPS.bedPurple, [2, 3], [13, 3]),
      ...at(PROPS.rug, [6, 5]),
      ...at(PROPS.table, [10, 7]),
      ...at(PROPS.chairWest, [9, 7]),
      ...at(PROPS.barrels, [2, 9]),
    ],
    chests: [{ at: [11, 4], content: { kind: 'gear', gear: 'lantern' } }],
    figures: [{ person: 'nils', facing: 'down', column: 4, row: 5 }],
    coins: [[13, 11]],
  }),
  // House of the caravan: goods along the walls, the carpet in the middle.
  'caravan-house': house({
    id: 'caravan-house',
    props: [
      ...at(PROPS.shelf, [2, 1]),
      ...at(PROPS.window, [6, 1]),
      ...at(PROPS.cupboard, [10, 1]),
      ...at(PROPS.rug, [6, 6]),
      ...at(PROPS.sack, [2, 8], [3, 9], [2, 10]),
      ...at(PROPS.crates, [12, 8]),
      ...at(PROPS.leafPot, [13, 4]),
    ],
    chests: [{ at: [9, 4], content: { kind: 'gear', gear: 'bombs' } }],
    figures: [{ person: 'amira', facing: 'down', column: 7, row: 5 }],
    coins: [[12, 11]],
  }),
  // Hut of the woodcutter: firewood along the walls, the axe on show.
  'wood-hut': house({
    id: 'wood-hut',
    props: [
      ...at(PROPS.fireplace, [3, 1]),
      ...at(PROPS.window, [11, 1]),
      ...at(PROPS.bedYellow, [13, 3]),
      ...at(PROPS.table, [3, 6]),
      ...at(PROPS.chairEast, [6, 6]),
      ...at(PROPS.barrels, [2, 9]),
      ...at(PROPS.crates, [12, 8]),
      ...at(PROPS.sack, [11, 9]),
    ],
    chests: [{ at: [7, 4], content: { kind: 'gear', gear: 'axe' } }],
    coins: [[13, 11]],
  }),
  // House of the herbalist: plants, books, small table.
  'herb-house': house({
    id: 'herb-house',
    props: [
      ...at(PROPS.bookshelf, [3, 2]),
      ...at(PROPS.window, [7, 1]),
      ...at(PROPS.fireplace, [10, 1]),
      ...at(PROPS.leafPot, [2, 4], [13, 4], [13, 6]),
      ...at(PROPS.plant, [2, 9], [13, 9]),
      ...at(PROPS.table, [4, 6]),
      ...at(PROPS.chairEast, [7, 6]),
    ],
    figures: [{ person: 'mila', facing: 'left', column: 9, row: 6 }],
    coins: [[5, 11]],
  }),
} as const satisfies Record<string, Interior>;
