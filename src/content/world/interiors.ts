import { PROPS, type Prop } from '../tilesets/armm1998/props';
import { HOUSE_TERRAIN } from '../tilesets/armm1998/terrain';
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
export function laid(
  table: Prop,
  [column, row]: Tile,
  things: readonly (readonly [thing: Prop, column: number, row: number])[],
): PlacedProp[] {
  return [
    { prop: table, column, row },
    ...things.map(([thing, right, down]) => ({
      prop: { sheet: thing.sheet, frames: thing.frames, animation: thing.animation, light: thing.light, lift: table.frames.length - 1 - down },
      column: column + right,
      row: row + down,
    })),
  ];
}

export const INTERIORS = {
  // Home: bed, fireplace, a laid table and the cat on the carpet.
  home: house({
    id: 'home',
    size: [10, 9],
    props: [
      ...at(PROPS.picture, [4, 2]),
      ...at(PROPS.window, [5, 2]),
      ...at(PROPS.clock, [7, 3]),
      ...at(PROPS.fireplace, [8, 2]),
      ...at(PROPS.bookshelf, [10, 3]),
      ...at(PROPS.hangingPans, [10, 2]),
      ...at(PROPS.bedYellow, [3, 4]),
      ...at(PROPS.leafPot, [4, 4]),
      ...at(PROPS.rugRed, [5, 6]),
      ...at(PROPS.cat, [6, 7]),
      ...laid(PROPS.laidTable, [10, 6], [[PROPS.fruitBowl, 0, 0], [PROPS.jugs, 1, 0], [PROPS.meal, 0, 1], [PROPS.bread, 1, 1], [PROPS.plate, 2, 1]]),
      ...at(PROPS.chairWest, [9, 6]),
      ...at(PROPS.plant, [3, 9]),
      ...at(PROPS.woolBasket, [4, 10]),
      ...at(PROPS.doormat, [7, 10]),
      ...at(PROPS.pot, [11, 10], [12, 10]),
    ],
  }),
  // Shop: counters with bread and jam in front, full shelves on the wall, supplies in the corner.
  shop: house({
    id: 'shop',
    size: [12, 9],
    props: [
      ...at(PROPS.shelfGoods, [2, 2]),
      ...at(PROPS.shelfFood, [5, 2]),
      ...at(PROPS.window, [8, 2]),
      ...at(PROPS.broom, [10, 3]),
      ...at(PROPS.hangingHerbs, [11, 2]),
      ...at(PROPS.dresser, [12, 3]),
      ...laid(PROPS.counterFood, [2, 6], [[PROPS.bread, 0, 0], [PROPS.cheese, 1, 0], [PROPS.blueFlower, 2, 0]]),
      ...at(PROPS.breadBasket, [2, 5]),
      ...at(PROPS.crate, [8, 4], [9, 4]),
      ...at(PROPS.barrels, [12, 9]),
      ...at(PROPS.sack, [10, 10], [11, 10]),
      ...at(PROPS.appleBasket, [2, 9]),
      ...at(PROPS.leafPot, [2, 10]),
      ...at(PROPS.pot, [3, 10], [4, 10]),
      ...at(PROPS.doormat, [7, 10]),
    ],
    wares: [
      { at: [6, 7], content: { kind: 'gear', gear: 'wood' }, price: 15 },
      { at: [9, 7], content: { kind: 'container' }, price: 40, restock: { raise: 20, limit: 5 } },
      { at: [12, 7], content: { kind: 'gear', gear: 'longsword' }, price: 100 },
    ],
    figures: [{ person: 'frieda', facing: 'right', column: 4, row: 9 }],
  }),
  // Tailor: one piece of every costume on a stand, cloth and thread around them.
  tailor: house({
    id: 'tailor',
    size: [12, 9],
    props: [
      ...at(PROPS.picture, [2, 2]),
      ...at(PROPS.dresser, [2, 3]),
      ...at(PROPS.coatHooks, [4, 2]),
      ...at(PROPS.clothRolls, [4, 3]),
      ...at(PROPS.window, [6, 2], [9, 2]),
      ...at(PROPS.dressForm, [8, 3]),
      ...at(PROPS.shelfCloth, [11, 2]),
      ...at(PROPS.rugPurple, [7, 8]),
      ...laid(PROPS.table, [2, 8], [[PROPS.candlestick, 0, 0], [PROPS.sewing, 1, 0], [PROPS.teapot, 2, 0], [PROPS.openBook, 1, 1]]),
      ...at(PROPS.spinningWheel, [12, 8]),
      ...at(PROPS.stool, [11, 9]),
      ...at(PROPS.woolBasket, [12, 10]),
      ...at(PROPS.leafPot, [13, 10]),
    ],
    wares: [
      { at: [3, 6], content: { kind: 'costume', piece: 'ranger-hat' }, price: 10 },
      { at: [6, 6], content: { kind: 'costume', piece: 'pirate-top' }, price: 15 },
      { at: [9, 6], content: { kind: 'costume', piece: 'knight-trousers' }, price: 15 },
      { at: [12, 6], content: { kind: 'costume', piece: 'wizard-top' }, price: 20 },
    ],
    figures: [{ person: 'nadja', facing: 'right', column: 5, row: 9 }],
  }),
  // House of the elder: books, plants and pictures.
  elder: house({
    id: 'elder',
    size: [10, 9],
    props: [
      ...at(PROPS.nightSky, [4, 2]),
      ...at(PROPS.bookshelf, [3, 3], [6, 3]),
      ...at(PROPS.wallShelf, [7, 2]),
      ...at(PROPS.landscape, [9, 2]),
      ...at(PROPS.clock, [10, 3]),
      ...at(PROPS.seaChart, [11, 2]),
      ...at(PROPS.bedPurple, [12, 4]),
      ...at(PROPS.leafPot, [11, 4]),
      ...laid(PROPS.table, [3, 6], [[PROPS.candlestick, 0, 0], [PROPS.map, 1, 0], [PROPS.teapot, 2, 0], [PROPS.openBook, 1, 1], [PROPS.cups, 2, 1]]),
      ...at(PROPS.chairEast, [6, 6]),
      ...at(PROPS.rugPurple, [8, 6]),
      ...at(PROPS.plant, [3, 9], [12, 9]),
      ...at(PROPS.doormat, [7, 10]),
      ...at(PROPS.pot, [11, 10]),
    ],
    figures: [{ person: 'alwin', facing: 'down', column: 8, row: 5 }],
  }),
  // Shed behind the boards: old tools, full of jugs and crates, and hens that nobody has missed.
  shed: house({
    id: 'shed',
    size: [8, 8],
    props: [
      ...at(PROPS.saw, [4, 2]),
      ...at(PROPS.firewood, [4, 3]),
      ...at(PROPS.broom, [6, 3]),
      ...at(PROPS.fishingRods, [9, 3]),
      ...at(PROPS.barrels, [10, 3]),
      ...at(PROPS.nest, [4, 6], [11, 6], [11, 8]),
      ...at(PROPS.sack, [4, 7], [10, 9]),
      ...at(PROPS.crate, [5, 9], [4, 9], [4, 8]),
      ...at(PROPS.pot, [11, 9], [5, 5]),
    ],
    hens: [[6, 6], [9, 7]],
    chests: [{ at: [7, 4], content: { kind: 'container' } }],
  }),
  // Farmhouse: large table with a cake, the harvest in the shelf, two beds.
  farmhouse: house({
    id: 'farmhouse',
    size: [10, 9],
    props: [
      ...at(PROPS.fireplace, [3, 2]),
      ...at(PROPS.window, [5, 2]),
      ...at(PROPS.firewood, [5, 3]),
      ...at(PROPS.shelfFood, [7, 2]),
      ...at(PROPS.hangingHerbs, [10, 2]),
      ...at(PROPS.picture, [12, 2]),
      ...at(PROPS.bedYellow, [11, 4], [12, 4]),
      ...laid(PROPS.laidTable, [4, 6], [[PROPS.cake, 0, 0], [PROPS.jugs, 1, 0], [PROPS.blueFlower, 2, 0], [PROPS.plate, 0, 1], [PROPS.bread, 1, 1], [PROPS.meal, 2, 1]]),
      ...at(PROPS.chairWest, [3, 6]),
      ...at(PROPS.chairEast, [7, 6]),
      ...at(PROPS.barrels, [11, 8]),
      ...at(PROPS.sack, [10, 9], [10, 10]),
      ...at(PROPS.pot, [11, 10], [12, 10]),
      ...at(PROPS.leafPot, [3, 10]),
      ...at(PROPS.appleBasket, [4, 10]),
      ...at(PROPS.doormat, [7, 10]),
    ],
  }),
  // Fishing hut: rods, the best catch on the wall, supplies for the next trip.
  hut: house({
    id: 'hut',
    size: [8, 8],
    props: [
      ...at(PROPS.seaChart, [4, 2]),
      ...at(PROPS.window, [5, 2]),
      ...at(PROPS.fishingRods, [7, 3]),
      ...at(PROPS.fireplace, [8, 2]),
      ...at(PROPS.mountedFish, [10, 2]),
      ...at(PROPS.bedPurple, [4, 4]),
      ...at(PROPS.rugBlue, [5, 5]),
      ...laid(PROPS.table, [9, 5], [[PROPS.candlestick, 1, 0], [PROPS.meal, 0, 1], [PROPS.map, 1, 1], [PROPS.bread, 2, 0]]),
      ...at(PROPS.chairWest, [8, 5]),
      ...at(PROPS.barrels, [4, 8]),
      ...at(PROPS.bucket, [6, 9]),
      ...at(PROPS.doormat, [7, 9]),
      ...at(PROPS.crate, [10, 8], [11, 8], [11, 9]),
    ],
  }),
  // Long ago smugglers brought their goods below the river. Nobody knows about it any more: the ways in lie
  // below a crate on the quay and a bush in the herb garden. Their boat still waits for them.
  'smugglers-tunnel': cave({
    sheet: 'grotto',
    plan: `
      ########################
      ###############wwwwwww##
      ###############wwwwwww##
      ###############.......##
      ####wwwwww#####.......##
      ####wwwwww#####.......##
      ####......wwwww.......##
      ####......wwwww......###
      ####.................###
      ####................####
      ####~~~~~~~~||~~~~~~####
      ####~~~~~~~~||~~~~~~####
      ########.........#######
      #wwwwwww..........######
      #wwwwwww..........######
      #.................######
      #................#######
      #...............########
      ##.............#########
      ###..........###########
      ########################
      ########################`,
    exits: [],
    scenes: [
      {
        id: 'smugglers-tunnel',
        area: { column: 0, row: 0, columns: 24, rows: 22 },
        meadows: [{ center: [16, 8], radiusX: 2.5, radiusY: 1.5 }, { center: [10, 16], radiusX: 3, radiusY: 1.5 }],
        landings: [[19, 4], [18, 3], [19, 3], [3, 17], [3, 15], [4, 15]],
        props: [
          ...at(PROPS.stairsUp, [18, 1], [3, 13]),
          ...at(PROPS.hangingRoots, [15, 1]),
          ...at(PROPS.candle, [5, 4], [8, 4]),
          ...at(PROPS.boat, [5, 10]),
          // What they have left behind, in rows like on the quay
          ...at(PROPS.crate, [8, 18], [9, 18], [10, 18]),
          ...at(PROPS.barrels, [11, 17]),
          ...at(PROPS.pot, [4, 8], [9, 7]),
          ...at(PROPS.glowShrooms, [15, 13]),
          ...at(PROPS.glowShroom, [19, 8], [8, 12]),
        ],
        chests: [{ at: [6, 7], content: { kind: 'coins', amount: 60 } }],
      },
    ],
  }),
  // Cellar of the tailor below her vases, with cloth that she has forgotten. The treasure lies behind the rock.
  'dye-cellar': cave({
    sheet: 'mine',
    plan: `
      ################
      ##wwwwwwwwwwww##
      ##wwwwwwwwwwww##
      ##............##
      ##............##
      ###..........###
      ###..........###
      ###...####...###
      ###...####...###
      ###...wwww...###
      ###...wwww...###
      ####........####
      ####........####
      ################`,
    exits: [],
    scenes: [
      {
        id: 'dye-cellar',
        area: { column: 0, row: 0, columns: 16, rows: 14 },
        landings: [[9, 6], [4, 3], [5, 3]],
        props: [
          ...at(PROPS.stairsUp, [4, 1]),
          ...at(PROPS.candle, [7, 1], [13, 1]),
          ...at(PROPS.clothRolls, [9, 2], [10, 2], [11, 2]),
          ...at(PROPS.dressForm, [12, 2]),
          ...at(PROPS.pot, [3, 9], [3, 10], [12, 9], [12, 10]),
        ],
        chests: [{ at: [8, 11], content: { kind: 'coins', amount: 40 } }],
      },
    ],
  }),
  // Connects mountain lake and waterfall. The boomerang lies on the stage. A lever beyond the water opens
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
          { at: [30, 16], content: { kind: 'gear', gear: 'boomerang' } },
          { at: [8, 3], content: { kind: 'costume', piece: 'wizard-hat' } },
          { at: [10, 3], content: { kind: 'heart' } },
          { at: [15, 5], content: { kind: 'coins', amount: 50 } },
          { at: [29, 26], content: { kind: 'coins', amount: 20 } },
        ],
      },
    ],
  }),
  // Shelter in the frost valley: firewood, skis and two beds for travellers.
  'snow-lodge': house({
    id: 'snow-lodge',
    size: [10, 9],
    props: [
      ...at(PROPS.window, [4, 2], [10, 2]),
      ...at(PROPS.firewood, [4, 3]),
      ...at(PROPS.skis, [6, 3]),
      ...at(PROPS.warmFireplace, [7, 2]),
      ...at(PROPS.broom, [9, 3]),
      ...at(PROPS.bedPurple, [3, 4], [12, 4]),
      ...at(PROPS.rugRed, [6, 5]),
      ...laid(PROPS.table, [10, 7], [[PROPS.teapot, 0, 0], [PROPS.jugs, 1, 0], [PROPS.candlestick, 2, 0], [PROPS.cups, 0, 1], [PROPS.cheese, 1, 1], [PROPS.bread, 2, 1]]),
      ...at(PROPS.chairWest, [9, 7]),
      ...at(PROPS.barrels, [3, 9]),
      ...at(PROPS.sack, [5, 10]),
      ...at(PROPS.doormat, [7, 10]),
    ],
    chests: [{ at: [10, 4], content: { kind: 'gear', gear: 'lantern' } }],
    figures: [{ person: 'nils', facing: 'down', column: 5, row: 6 }],
  }),
  // House of the caravan: goods along the walls, the carpet in the middle.
  'caravan-house': house({
    id: 'caravan-house',
    size: [10, 8],
    props: [
      ...at(PROPS.shelfCaravan, [3, 2]),
      ...at(PROPS.window, [6, 2]),
      ...at(PROPS.seaChart, [8, 2]),
      ...at(PROPS.shelfCloth, [9, 2]),
      ...at(PROPS.clothRolls, [12, 3]),
      ...at(PROPS.rugPurple, [6, 6]),
      ...at(PROPS.sack, [3, 6], [3, 7], [4, 8], [3, 9]),
      ...at(PROPS.barrels, [11, 6]),
      ...at(PROPS.crate, [11, 8], [12, 8], [12, 9]),
      ...at(PROPS.appleBasket, [10, 9]),
      ...at(PROPS.doormat, [7, 9]),
    ],
    chests: [{ at: [7, 4], content: { kind: 'gear', gear: 'hammer' } }],
    figures: [{ person: 'amira', facing: 'down', column: 6, row: 6 }],
  }),
  // Hut in the golden wood: firewood along the walls, the savings of the woodcutter.
  'wood-hut': house({
    id: 'wood-hut',
    size: [8, 8],
    props: [
      ...at(PROPS.fireplace, [4, 2]),
      ...at(PROPS.broom, [6, 3]),
      ...at(PROPS.saw, [7, 2]),
      ...at(PROPS.window, [9, 2]),
      ...at(PROPS.firewood, [9, 3]),
      ...at(PROPS.bedYellow, [11, 4]),
      ...laid(PROPS.table, [4, 6], [[PROPS.jugs, 0, 0], [PROPS.candlestick, 1, 0], [PROPS.cheese, 0, 1], [PROPS.bread, 1, 1], [PROPS.meal, 2, 1]]),
      ...at(PROPS.chairEast, [7, 6]),
      ...at(PROPS.rug, [8, 5]),
      ...at(PROPS.crate, [11, 8], [10, 9], [11, 9]),
      ...at(PROPS.doormat, [7, 9]),
    ],
    chests: [{ at: [7, 4], content: { kind: 'coins', amount: 50 } }],
  }),
  // House of the herbalist: plants, books and the kettle that waits for three ingredients.
  'herb-house': house({
    id: 'herb-house',
    size: [10, 9],
    props: [
      ...at(PROPS.hangingHerbs, [3, 2]),
      ...at(PROPS.bookshelf, [3, 3]),
      ...at(PROPS.window, [6, 2]),
      ...at(PROPS.warmFireplace, [8, 2]),
      ...at(PROPS.hearth, [9, 7]),
      ...at(PROPS.shelfHerbs, [10, 2]),
      ...at(PROPS.leafPot, [3, 5], [12, 5], [12, 7], [11, 10]),
      ...laid(PROPS.table, [4, 6], [[PROPS.jugs, 0, 0], [PROPS.blueFlower, 1, 0], [PROPS.fruitBowl, 2, 0], [PROPS.mortar, 0, 1], [PROPS.openBook, 2, 1]]),
      ...at(PROPS.chairEast, [7, 6]),
      ...at(PROPS.cat, [5, 10]),
      ...at(PROPS.doormat, [7, 10]),
      ...at(PROPS.plant, [3, 9], [12, 9]),
    ],
    figures: [
      { person: 'mila', facing: 'down', column: 8, row: 6, stays: true },
      { person: 'kettle', facing: 'down', column: 10, row: 7, stays: true },
    ],
  }),
} as const satisfies Record<string, Interior>;
