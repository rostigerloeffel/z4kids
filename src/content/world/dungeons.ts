import type { GearKind } from '../../core/place';
import { PROPS, soilBed } from '../tilesets/armm1998/props';
import { at } from './assemble';
import { CASTLE } from './castle';
import { dungeon, type Interior } from './rooms';

const coins = (amount: number) => ({ kind: 'coins', amount }) as const;
const KEY = { kind: 'key' } as const;
const HEART = { kind: 'heart' } as const;
const gear = (kind: GearKind) => ({ kind: 'gear', gear: kind }) as const;

/**
 * Every dungeon introduces one idea and combines it with the earlier ones:
 * root cave key and combat, beach cave block and plate, mine levers and keys,
 * ice temple and sand temple everything together. Root cave, sand temple and ice temple each hold
 * the gear for the next land, a place to try it out and a boss with an ingredient.
 * Root cave, mine, sand temple and ice temple have a storey below: one falls through its holes and climbs back
 * up the stairs. The root cave shows it, the others ask from which side to jump.
 * Rooms are one screen large in the game.
 */
export const DUNGEONS = {
  castle: CASTLE,

  // The way to the autumn heights. Two levers left and right open the gate in the middle.
  mine: dungeon({
    sheet: 'mine',
    rooms: {
      // The full cart on its rails: everything was brought to this place.
      mine: {
        cell: [1, 1],
        plan: `
          ################
          ###wwwwwwwwww###
          #wwwwwwwwwwwwww#
          #ww..........ww#
          #..............#
          #..............#
          #..............#
          #..............#
          #..............#
          #..............#
          #..............#
          ###..........###
          ####........####
          ################`,
        meadows: [
          { center: [4, 10], radiusX: 4, radiusY: 2.5 },
          { center: [12, 5], radiusX: 3, radiusY: 2 },
        ],
        props: [
          ...at(PROPS.timber, [6, 1]),
          ...at(PROPS.candle, [4, 1], [11, 1]),
          ...at(PROPS.rail, [1, 6], [2, 6], [3, 6], [4, 6], [5, 6], [6, 6], [7, 6], [8, 6], [9, 6], [10, 6], [11, 6], [12, 6], [13, 6], [14, 6]),
          ...at(PROPS.cart, [4, 5]),
          ...at(PROPS.coal, [3, 9]),
          ...at(PROPS.coalSmall, [5, 10], [12, 4]),
          ...at(PROPS.barrel, [12, 9], [13, 9]),
        ],
      },
      // A chasm splits the room, a bridge splits the chasm. The lever stands beyond it. What lies below
      // depends on the side of the bridge from which one falls.
      'mine-west': {
        cell: [0, 1],
        plan: `
          ################
          #wwwwwwwwwwwwww#
          #wwwwwwwwwwwwww#
          #..xxxx........#
          #..xxxx........#
          #..xxxx........#
          #..====........#
          #..====........#
          #..xxxx........#
          #..xxxx........#
          #..xxxx.......##
          ##.xxxx......###
          ##.xxxx......###
          ################`,
        props: [
          ...at(PROPS.candle, [2, 1], [13, 1]),
          ...at(PROPS.goldOre, [4, 1], [12, 2]),
          ...at(PROPS.coal, [12, 3]),
          ...at(PROPS.coalSmall, [12, 5]),
          ...at(PROPS.cavePebbles, [9, 11]),
        ],
        monsters: [{ kind: 'stoneling', tiles: [[10, 7], [11, 9]] }],
        levers: { 'mine-west': [1, 4] },
      },
      // Right below the chasm a second one in the dark, from west to east below the bridge. In the south one
      // sees the treasure, only whoever falls north of the bridge gets there. The lantern shows the way to the island.
      'mine-cellar': {
        cell: [0, 1],
        storey: -1,
        plan: `
          ################
          #wwwwwwwwww#####
          #wwwwwwwwww#####
          #..........#####
          #..........wwww#
          #......##..wwww#
          #xxxxxx##..xx..#
          #xxxxxxww..xx..#
          #......ww..xx..#
          #..........xx..#
          #..........#####
          ##......########
          ##......########
          ################`,
        props: [
          ...at(PROPS.lightRay, [4, 3], [4, 9]),
          ...at(PROPS.crystalBlueSmall, [1, 3], [1, 10], [10, 10], [14, 9]),
          ...at(PROPS.gemOre, [2, 1], [5, 2], [12, 5]),
          ...at(PROPS.cavePebbles, [7, 10]),
        ],
        isDark: true,
        footbridges: [{ column: 11, row: 7, columns: 2, rows: 2 }],
        // The chest covers the lever, no arrow from the south hits it.
        levers: { 'mine-cellar': [1, 4] },
        gates: [{ tiles: [[7, 3], [7, 4]], lock: ['mine-cellar'] }],
        chests: [
          { at: [1, 5], content: coins(30) },
          { at: [7, 12], content: coins(10) },
          { at: [14, 7], content: coins(20) },
        ],
      },
      // The gallery: up the stairs to the lever.
      'mine-east': {
        cell: [2, 1],
        plan: `
          ################
          #wwwwwwwwwwwwww#
          #wwwwwwwwwwwwww#
          #....^^^^^^^^^^#
          #....^^^^^^^^^^#
          #....^^^^^^^^^^#
          #....mmmmmmSSmm#
          #....mmmmmmSSmm#
          #..............#
          #..............#
          #..............#
          ####........####
          #####......#####
          ################`,
        meadows: [
          { center: [3, 9], radiusX: 3, radiusY: 2.5 },
        ],
        props: [
          ...at(PROPS.candle, [3, 1], [9, 1]),
          ...at(PROPS.goldOre, [6, 2], [12, 1]),
          ...at(PROPS.crate, [13, 3], [14, 3]),
          ...at(PROPS.barrel, [1, 3], [2, 3]),
          ...at(PROPS.caveStone, [14, 10]),
          ...at(PROPS.caveStone, [6, 8]),
        ],
        monsters: [{ kind: 'bat', tiles: [[4, 9], [8, 10], [11, 9]] }],
        levers: { 'mine-east': [7, 3] },
      },
      // Crossing below the great beams. Clear it first, then the way continues.
      'mine-hall': {
        cell: [1, 0],
        plan: `
          ################
          ####wwwwwwww####
          ####wwwwwwww####
          ####........####
          ####........####
          #www........www#
          #www........www#
          #..............#
          #..............#
          #..............#
          #..............#
          ####........####
          ####........####
          ################`,
        meadows: [
          { center: [12, 9], radiusX: 3, radiusY: 2 },
        ],
        props: [
          ...at(PROPS.tunnelDark, [1, 5], [6, 1], [12, 5]),
          ...at(PROPS.tunnel, [1, 5], [6, 1], [12, 5]),
          ...at(PROPS.candle, [5, 1], [10, 1]),
          ...at(PROPS.pillar, [11, 11]),
          ...at(PROPS.railDown, [2, 7], [2, 8], [7, 3], [7, 4], [7, 5], [7, 6], [7, 7], [7, 8], [13, 7], [13, 8]),
          ...at(PROPS.railTopRightJoin, [2, 9]),
          ...at(PROPS.railJunction, [7, 9]),
          ...at(PROPS.railTopLeftJoin, [13, 9]),
          ...at(PROPS.rail, [3, 9], [4, 9], [5, 9], [6, 9], [8, 9], [9, 9], [10, 9], [11, 9], [12, 9]),
          ...at(PROPS.coal, [4, 11]),
        ],
        monsters: [{ kind: 'engine', tiles: [[7, 8.5]], deed: 'engine', spoils: { heart: [7, 8.5], portal: [9.5, 4.5] } }],
        chests: [{ at: [4, 3], content: HEART }],
      },
      // Store around a pillar of rock.
      'mine-store': {
        cell: [2, 0],
        plan: `
          ################
          #wwwwwwwwwwwwww#
          #wwwwwwwwwwwwww#
          #..............#
          #..............#
          #.....####.....#
          #.....####.....#
          #.....wwww.....#
          #.....wwww.....#
          #..............#
          #..............#
          #.......########
          #......#########
          ################`,
        meadows: [
          { center: [3, 10], radiusX: 3, radiusY: 2.5 },
          { center: [12, 4], radiusX: 2.5, radiusY: 2 },
        ],
        props: [
          ...at(PROPS.candle, [4, 1], [11, 1], [7, 7]),
          ...at(PROPS.crate, [1, 3], [2, 3], [3, 3], [1, 4], [1, 10], [2, 10], [1, 11]),
          ...at(PROPS.barrel, [13, 9], [14, 9]),
          ...at(PROPS.sack, [4, 12], [3, 5]),
          ...at(PROPS.goldOre, [8, 8]),
        ],
        monsters: [{ kind: 'bat', tiles: [[8, 4], [10, 10]] }],
        chests: [
          { at: [12, 3], content: KEY },
          { at: [6, 12], content: coins(5) },
        ],
      },
      // The old shaft: a long bridge above the dark.
      'mine-shaft': {
        cell: [3, 0],
        plan: `
          ################
          #wwwwwwwwwwwwww#
          #wwwwwwwwwwwwww#
          #..............#
          #..............#
          #..xxxxxxxxxx..#
          #..xxxxxxxxxx..#
          #..==========..#
          #..==========..#
          #..xxxxxxxxxx..#
          #..xxxxxxxxxx..#
          #..............#
          #..............#
          ################`,
        props: [
          ...at(PROPS.timber, [2, 1], [10, 1]),
          ...at(PROPS.candle, [8, 1]),
          ...at(PROPS.brokenPillar, [1, 11], [14, 4]),
          ...at(PROPS.coalSmall, [1, 4]),
        ],
        coins: [[5, 7], [8, 8], [11, 7]],
      },
      // The mountain opens up towards the light.
      'mine-gate': {
        cell: [3, 1],
        plan: `
          ################
          #####wwwwww#####
          #####wwwwww#####
          #####......#####
          ###ww......ww###
          ###ww......ww###
          ###..........###
          #ww..........ww#
          #ww..........ww#
          #..............#
          #..............#
          #..............#
          ####........####
          ################`,
        meadows: [
          { center: [8, 10], radiusX: 5, radiusY: 2.5 },
        ],
        props: [
          ...at(PROPS.candle, [5, 1], [10, 1]),
          ...at(PROPS.railDown, [5, 3], [5, 4], [5, 5], [5, 6], [5, 7], [5, 8]),
          ...at(PROPS.cart, [4, 8]),
          ...at(PROPS.crate, [13, 9], [14, 9], [14, 10]),
          ...at(PROPS.barrel, [1, 9], [2, 9]),
          ...at(PROPS.lightRay, [7, 10]),
        ],
      },
      // The old forge: the staff of the earth on a stage, below it a bed with a plate waits for something to grow.
      'mine-forge': {
        cell: [4, 0],
        plan: `
          ################
          ####wwwwwwww####
          ####wwwwwwww####
          ####^^^^^^^^####
          ####^^^^^^^^####
          #wwwmmmSSmmmwww#
          #wwwmmmSSmmmwww#
          #..............#
          #..............#
          #..............#
          #..............#
          ####........####
          #####......#####
          ################`,
        meadows: [{ center: [11, 9], radiusX: 3, radiusY: 1.8 }],
        props: [
          ...at(PROPS.candle, [5, 1], [10, 1]),
          ...at(PROPS.goldOre, [7, 1], [8, 2]),
          ...at(PROPS.coal, [12, 7]),
          ...at(soilBed(3, 2), [2, 8]),
          ...at(PROPS.coalSmall, [10, 11]),
          ...at(PROPS.barrel, [14, 10]),
          ...at(PROPS.crate, [1, 10]),
        ],
        chests: [{ at: [7, 3], content: gear('earth') }],
        plates: { 'forge-bed': [3, 9] },
      },
      // One comes in from the north. Beyond the thickets two embers guard a shield that does not burn and a
      // helmet. With the top from the castle moat it makes the knight complete before the finale.
      'mine-ember': {
        cell: [4, 1],
        plan: `
          ################
          #####wwwwww#####
          #####wwwwww#####
          #####......#####
          #ww##......##ww#
          #ww##......##ww#
          #..##......##..#
          #..ww......ww..#
          #..ww......ww..#
          #..............#
          #..............#
          ###..........###
          ####........####
          ################`,
        meadows: [{ center: [7.5, 10], radiusX: 4, radiusY: 1.8 }],
        props: [
          ...at(PROPS.candle, [5, 1], [10, 1], [3, 7], [12, 7]),
          ...at(PROPS.thicket, [5, 6], [7, 6], [8, 6], [10, 6], [1, 8], [14, 8]),
          ...at(PROPS.thicketWide, [6, 6], [9, 6], [2, 8], [13, 8]),
          ...at(PROPS.coalSmall, [4, 12]),
        ],
        monsters: [{ kind: 'ember', tiles: [[3, 9], [12, 9]] }],
        chests: [
          { at: [7, 10], content: gear('metal') },
          { at: [2, 6], content: HEART },
          { at: [13, 6], content: { kind: 'costume', piece: 'knight-hat' } },
        ],
      },
    },
    links: [
      { from: 'mine-shaft', to: 'mine-forge' },
      { from: 'mine-forge', to: 'mine-ember', lock: ['forge-bed'] },
      { from: 'mine', to: 'mine-west' },
      { from: 'mine', to: 'mine-east' },
      { from: 'mine-west', to: 'mine-cellar', stairs: [9, 2] },
      { from: 'mine', to: 'mine-hall', lock: ['mine-west', 'mine-east'] },
      { from: 'mine-hall', to: 'mine-store', lock: { deed: 'engine' } },
      { from: 'mine-store', to: 'mine-shaft', lock: 'key' },
      { from: 'mine-shaft', to: 'mine-gate' },
    ],
    exits: ['mine', 'mine-gate'],
  }),

  // The way to the desert, for whoever has the bow. A block holds the plate down while one walks through the gate.
  'beach-cave': dungeon({
    sheet: 'grotto',
    rooms: {
      // A lagoon from wall to shore. The lever stands beyond it, only an arrow gets there.
      // Nobody disturbs the first shots.
      'beach-cave': {
        cell: [0, 1],
        plan: `
          ################
          #####wwwwww#####
          ###wwwwwwwwww###
          #wwwwwwwwwwwwww#
          #ww..~~~~....ww#
          #....~~~~......#
          #....~~~~......#
          #....~~~~~.....#
          #...~~~~~~.....#
          #~~~~~~~~......#
          #~~~~~~~.......#
          ##~~~.........##
          ####........####
          ################`,
        meadows: [
          { center: [12, 8], radiusX: 2.5, radiusY: 4 },
        ],
        props: [
          ...at(PROPS.candle, [5, 1], [10, 1]),
          ...at(PROPS.caveWaterStone, [6, 9]),
          ...at(PROPS.seaweed, [6, 5], [8, 8], [3, 10]),
          ...at(PROPS.coral, [3, 4], [13, 10]),
          ...at(PROPS.starfish, [1, 7], [9, 11]),
          ...at(PROPS.tile, [11, 6]),
          ...at(PROPS.caveStone, [12, 4]),
        ],
        levers: { lagoon: [3, 6] },
      },
      // The tide has reached the corners. A picture on the wall marks the plate.
      'tide-room': {
        cell: [1, 1],
        plan: `
          ################
          #####wwwwwwwwww#
          #####wwwwwwwwww#
          #####..........#
          #####.....,,,..#
          #wwww.....,,,..#
          #wwww.....,,,..#
          #..............#
          #..............#
          #..............#
          #..............#
          #~~~~~.....~~~~#
          #~~~~~~...~~~~~#
          ################`,
        meadows: [
          { center: [5, 8], radiusX: 5, radiusY: 2 },
        ],
        props: [
          ...at(PROPS.candle, [6, 1], [13, 1]),
          ...at(PROPS.relief, [11, 1]),
          ...at(PROPS.gemOre, [2, 5]),
          ...at(PROPS.coral, [2, 10], [14, 10]),
          ...at(PROPS.starfish, [4, 8]),
          ...at(PROPS.seaweed, [3, 11], [13, 12]),
          ...at(PROPS.caveStone, [5, 4]),
        ],
        plates: { tide: [11, 5] },
        blocks: [[9, 9]],
      },
      // A round bed of sand, pots along the walls. A crab has moved into the treasure chest and won't let anybody pass.
      'crab-nest': {
        cell: [1, 0],
        plan: `
          ################
          ###wwwwwwwwww###
          ###wwwwwwwwww###
          ###..........###
          #ww..........ww#
          #ww..........ww#
          #..............#
          #..............#
          #..............#
          #..............#
          #..............#
          ##............##
          #####......#####
          ################`,
        meadows: [{ center: [7.5, 7.5], radiusX: 5, radiusY: 3.5 }],
        props: [
          ...at(PROPS.pot, [3, 4], [12, 4], [1, 6], [14, 6], [1, 10], [14, 10], [4, 11], [11, 11]),
          ...at(PROPS.candle, [4, 1], [11, 1]),
          ...at(PROPS.coral, [3, 3], [12, 3]),
          ...at(PROPS.starfish, [5, 5], [10, 10]),
        ],
        monsters: [{ kind: 'hermit', tiles: [[7.5, 8]], deed: 'hermit', spoils: { heart: [7.5, 8], portal: [4, 7.5] } }],
      },
      // The treasure of the sea lies on a stage.
      'pearl-room': {
        cell: [2, 0],
        plan: `
          ################
          ####wwwwwwww####
          ##wwwwwwwwwwww##
          ##ww^^^^^^^^ww##
          ##..^^^^^^^^..##
          ##..mmmSSmmm..##
          ##..mmmSSmmm..##
          ##.......~~~~~##
          ##.......~..~~##
          ##.......~..~~##
          ##..~~...~~~~~##
          ####........####
          ######....######
          ################`,
        meadows: [
          { center: [5.5, 8], radiusX: 3, radiusY: 1.6 },
        ],
        props: [
          ...at(PROPS.candle, [4, 1], [11, 1]),
          ...at(PROPS.gemOre, [6, 1], [9, 1], [7, 2]),
          ...at(PROPS.coral, [5, 3], [10, 3]),
          ...at(PROPS.starfish, [3, 8]),
          ...at(PROPS.urn, [2, 4], [13, 4]),
          ...at(PROPS.lightRay, [7, 7]),
        ],
        // The coins on the island wait for something that fetches them.
        chests: [{ at: [7, 3], content: KEY }],
        coins: [[10, 8], [11, 8], [10, 9], [11, 9]],
      },
      // The desert blows in: sand instead of shells.
      'sand-gate': {
        cell: [2, 1],
        plan: `
          ################
          #wwwwwwwww######
          #wwwwwwwww######
          #.........######
          #.........wwwww#
          #.........wwwww#
          #..............#
          #..............#
          #####..........#
          #####..........#
          #####..........#
          ######........##
          ######....######
          ################`,
        meadows: [
          { center: [4, 6], radiusX: 4, radiusY: 2.5 },
          { center: [11, 9], radiusX: 4, radiusY: 3.5 },
        ],
        props: [
          ...at(PROPS.sandRock, [1, 6]),
          ...at(PROPS.candle, [3, 1], [12, 4]),
          ...at(PROPS.starfish, [3, 4]),
          ...at(PROPS.brokenPillar, [1, 3]),
          ...at(PROPS.lightRay, [7, 10]),
        ],
      },
    },
    links: [
      { from: 'beach-cave', to: 'tide-room', lock: ['lagoon'] },
      { from: 'tide-room', to: 'crab-nest', lock: ['tide'] },
      { from: 'crab-nest', to: 'pearl-room', lock: { deed: 'hermit' } },
      { from: 'pearl-room', to: 'sand-gate', lock: 'key' },
    ],
    exits: ['beach-cave', 'sand-gate'],
  }),

  // Crack in the glacier. The lantern shows the way through the first room, the staff of ice lies in the second.
  crevasse: dungeon({
    sheet: 'ice',
    rooms: {
      // An abyss from wall to wall in the dark. Whoever brings light sees the footbridge.
      crevasse: {
        cell: [0, 0],
        plan: `
          ################
          #####wwwwww#####
          ###wwwwwwwww####
          ###.........####
          ###.........####
          ###xxxxxxxxxww##
          ###xxxxxxxxxww##
          ###xxxxxxxxx....
          ###xxxxxxxxx....
          ###xxxxxxxxx####
          ###xxxxxxxxx####
          ###.........####
          #####......#####
          ################`,
        props: [
          ...at(PROPS.crystalBlue, [3, 3]),
          ...at(PROPS.crystalBlueSmall, [11, 4], [4, 11]),
          ...at(PROPS.cavePebbles, [10, 11]),
        ],
        isDark: true,
        footbridges: [
          { column: 6, row: 5, columns: 2, rows: 6 },
          { column: 8, row: 7, columns: 4, rows: 2 },
        ],
        chests: [{ at: [9, 3], content: coins(20) }],
      },
      // Posts on both sides of the gap: the hook leads over and back again. The post in the east also
      // leads back from a ledge behind a second gap, where a heart waits.
      'crevasse-posts': {
        cell: [1, 0],
        plan: `
          ################
          ##wwwwwwwwwwwww#
          ##wwwwwwwwwwwww#
          ##...xxxxx.....#
          ##...xxxxx.....#
          ##....xxxx.....#
          ##....xxxxxxxxx#
          ......xxxxxxxxx#
          .......xxx.....#
          ###....xxx.....#
          ###....xxx.....#
          ###...xxxx.....#
          ####xxxxxx...###
          ################`,
        props: [
          ...at(PROPS.crystalBlue, [14, 11]),
          ...at(PROPS.crystalBlueSmall, [5, 6], [10, 12], [10, 3]),
          ...at(PROPS.candle, [4, 1], [12, 1]),
          ...at(PROPS.cavePebbles, [3, 7]),
        ],
        posts: [[12, 10], [4, 10], [12, 3]],
        chests: [
          { at: [2, 3], content: coins(25) },
          { at: [13, 9], content: gear('ice') },
          { at: [14, 3], content: HEART },
        ],
      },
    },
    links: [{ from: 'crevasse', to: 'crevasse-posts' }],
    exits: ['crevasse'],
  }),

  // Short way through the mountains to the frost valley, without puzzles.
  'frost-tunnel': dungeon({
    sheet: 'ice',
    rooms: {
      // A ravine crosses the tunnel, a bridge leads over it.
      'frost-tunnel': {
        cell: [0, 0],
        plan: `
          ################
          ###wwwwwwwwwwww#
          ###wwwwwwwwwwww#
          ###............#
          ###............#
          #ww............#
          #ww............#
          #..............#
          #..............#
          #..............#
          #xxxxxxHHxxxxxx#
          #xxxxxxHHxxxxxx#
          ####........####
          ################`,
        meadows: [
          { center: [10, 5], radiusX: 4.5, radiusY: 2.5 },
        ],
        props: [
          ...at(PROPS.snowRock, [13, 3]),
          ...at(PROPS.candle, [4, 1], [12, 1]),
          ...at(PROPS.iceSpikes, [4, 3], [13, 6], [11, 12]),
          ...at(PROPS.caveStone, [1, 7]),
        ],
        monsters: [{ kind: 'bat', tiles: [[5, 5], [10, 4]] }],
      },
      // Frozen pond below the first snow.
      'frost-exit': {
        cell: [1, 0],
        plan: `
          ################
          #wwwwwwwwww#####
          #wwwwwwwwww#####
          #..........#####
          #..........wwww#
          #..........wwww#
          #......~~~~....#
          #.....~~~~~~...#
          #.....~~~~~~...#
          #......~~~~....#
          ##............##
          ###..........###
          #####......#####
          ################`,
        meadows: [
          { center: [3, 6], radiusX: 3.5, radiusY: 4 },
          { center: [8, 11], radiusX: 5, radiusY: 1.5 },
        ],
        props: [
          ...at(PROPS.snowRock, [1, 3]),
          ...at(PROPS.candle, [4, 1], [13, 4]),
          ...at(PROPS.caveWaterStone, [8, 8]),
          ...at(PROPS.iceSpikes, [3, 10], [13, 6]),
        ],
        monsters: [{ kind: 'frostling', tiles: [[4, 5], [11, 10]] }],
      },
    },
    links: [
      { from: 'frost-tunnel', to: 'frost-exit' },
    ],
    exits: ['frost-tunnel', 'frost-exit'],
  }),

  // Below the hill in the deep forest: fetch the key, clear the nest, find the bow, meet the boss.
  'root-cave': dungeon({
    sheet: 'roots',
    rooms: {
      // Roots as thick as trees hang from the ceiling.
      'root-cave': {
        cell: [0, 1],
        plan: `
          ################
          ####wwwwwwww####
          ##wwwwwwwwwwww##
          ##ww........ww##
          ##............##
          #w............w#
          #w............w#
          #..............#
          #..............#
          #..............#
          ##............##
          ##............##
          #####......#####
          ################`,
        meadows: [
          { center: [5, 8], radiusX: 4, radiusY: 3 },
          { center: [12, 9], radiusX: 3, radiusY: 3 },
        ],
        props: [
          ...at(PROPS.hangingRoots, [4, 1], [10, 1]),
          ...at(PROPS.candle, [2, 2], [13, 2]),
          ...at(PROPS.glowShrooms, [2, 9]),
          ...at(PROPS.glowShroom, [12, 4], [11, 11]),
        ],
        monsters: [{ kind: 'bat', tiles: [[5, 7], [11, 6]] }],
      },
      // Rock in the way and cracked floor in front of the key. Stairs lead down to what lies below the cracks.
      'root-den': {
        cell: [1, 1],
        plan: `
          ################
          #wwwwwwwwwwwwww#
          #wwwwwwwwwwwwww#
          #..............#
          #...####.......#
          #...####....%%.#
          #...wwww...%%%.#
          #...wwww....%%.#
          #..............#
          #..............#
          #....####......#
          #....####......#
          #....####......#
          ################`,
        meadows: [
          { center: [5, 9], radiusX: 5, radiusY: 1.8 },
          { center: [12, 10], radiusX: 2.5, radiusY: 2 },
        ],
        props: [
          ...at(PROPS.candle, [3, 1], [10, 1]),
          ...at(PROPS.hangingRoots, [5, 6], [12, 1]),
          ...at(PROPS.glowShrooms, [1, 10]),
          ...at(PROPS.glowShroom, [1, 3], [9, 11]),
        ],
        monsters: [{ kind: 'slime', tiles: [[3, 9], [9, 8], [11, 10]] }],
        chests: [{ at: [13, 3], content: KEY }],
      },
      // Glowing mushrooms right below the cracked floor. Here one learns that a fall leads to the room below.
      'root-cellar': {
        cell: [1, 1],
        storey: -1,
        plan: `
          ################
          ######wwww######
          ####wwwwwwww####
          ####ww....wwww##
          ##ww........ww##
          ##wwxx........##
          ##..xx........##
          ##..xx........##
          ##..xx........##
          ##..xx........##
          ###xxxx......###
          ####xxx.....####
          ######....######
          ################`,
        meadows: [
          { center: [10.5, 7], radiusX: 3, radiusY: 2 },
        ],
        props: [
          ...at(PROPS.lightRay, [12, 5]),
          ...at(PROPS.glowShrooms, [10, 4]),
          ...at(PROPS.glowShroom, [6, 3], [12, 9], [11, 11], [2, 9]),
          ...at(PROPS.hangingRoots, [6, 1]),
        ],
        isDark: true,
        footbridges: [{ column: 4, row: 7, columns: 2, rows: 2 }],
        levers: { 'root-cellar': [13, 8] },
        chests: [
          { at: [7, 12], content: coins(10) },
          { at: [2, 7], content: coins(20) },
        ],
      },
      // A chamber in the shape of a heart.
      'root-nest': {
        cell: [0, 0],
        plan: `
          ################
          ##wwww####wwww##
          ##wwww####wwww##
          ##....####....##
          ##....wwww....##
          #w....wwww....w#
          #w............w#
          #..............#
          #..............#
          ##............##
          ###..........###
          ####........####
          ######....######
          ################`,
        meadows: [
          { center: [5, 8], radiusX: 4, radiusY: 3 },
          { center: [11, 8], radiusX: 3.5, radiusY: 3 },
        ],
        props: [
          ...at(PROPS.candle, [3, 1], [12, 1]),
          ...at(PROPS.hangingRoots, [6, 4], [8, 4]),
          ...at(PROPS.glowShroom, [2, 3], [13, 3]),
          ...at(PROPS.glowShrooms, [3, 8], [11, 8]),
        ],
        monsters: [{ kind: 'slime', tiles: [[4, 5], [6, 8], [10, 5], [9, 7]] }],
      },
      // A paved circle of an old people, the roots guard it. The lever in the pool waits for the first arrow.
      'root-hoard': {
        cell: [1, 0],
        plan: `
          ################
          #####wwwwww#####
          ###wwwwwwwwww###
          ###ww......ww###
          ###..........###
          ##w..........w##
          ##w..,~~~~,..w##
          ##...,~,,~,...##
          ##...,~,,~,...##
          ###..,~~~~,..###
          ###..........###
          #####......#####
          ######....######
          ################`,
        meadows: [
          { center: [4, 8], radiusX: 1.6, radiusY: 4 },
          { center: [11, 8], radiusX: 1.6, radiusY: 4 },
        ],
        props: [
          ...at(PROPS.candle, [5, 1], [10, 1]),
          ...at(PROPS.hangingRoots, [7, 1]),
          ...at(PROPS.urn, [5, 3], [10, 3]),
          ...at(PROPS.glowShroom, [5, 11], [10, 11]),
          ...at(PROPS.glowShrooms, [3, 9], [11, 9]),
        ],
        chests: [
          { at: [6, 4], content: gear('bow') },
          { at: [9, 4], content: HEART },
        ],
        levers: { 'root-pool': [7, 8] },
      },
      // Their garden below the light. What grows in the niche is guarded by the oldest tree.
      'root-garden': {
        cell: [2, 0],
        plan: `
          ################
          ##www##ww##www##
          ##www##ww##www##
          ##...##..##...##
          ##...##..##...##
          #w...ww..ww...w#
          #w...ww..ww...w#
          #..............#
          #..............#
          #..............#
          ##............##
          ##............##
          ####........####
          ################`,
        meadows: [
          { center: [7.5, 9.5], radiusX: 5, radiusY: 2.2 },
        ],
        props: [
          ...at(PROPS.hangingRoots, [3, 1], [11, 1]),
          ...at(PROPS.lightRay, [7, 2]),
          ...at(soilBed(2, 2), [3, 4], [11, 4]),
          ...at(PROPS.glowShrooms, [2, 10], [12, 10]),
          ...at(PROPS.glowShroom, [5, 12], [10, 12]),
        ],
        monsters: [{ kind: 'treant', tiles: [[7.5, 9]], deed: 'treant', spoils: { heart: [7.5, 9], portal: [7.5, 11.5] } }],
        gates: [{ tiles: [[7, 6], [8, 6]], lock: { deed: 'treant' } }],
        goods: [{ kind: 'heartleaf', tiles: [[8, 4]] }],
      },
    },
    links: [
      { from: 'root-cave', to: 'root-den' },
      { from: 'root-hoard', to: 'root-garden', lock: ['root-pool'] },
      { from: 'root-cellar', to: 'root-den', stairs: [8, 2], lock: ['root-cellar'] },
      { from: 'root-cave', to: 'root-nest', lock: 'key' },
      { from: 'root-nest', to: 'root-hoard', lock: 'monsters' },
    ],
    exits: ['root-cave'],
  }),

  // Ice temple. One key on the left (block), one on the right (arrow), two blocks for two plates on top.
  // They open the way to the hook, and the hook leads over the black water and down to the boss.
  'ice-temple': dungeon({
    sheet: 'icetemple',
    rooms: {
      // A paved road between banners leads to the locked door.
      'ice-temple': {
        cell: [1, 2],
        plan: `
          ################
          ###wwwwwwwwww###
          ###wwwwwwwwww###
          ###...,,,,...###
          ###...,,,,...###
          #ww...,,,,...ww#
          #ww...,,,,...ww#
          #.....,,,,.....#
          #.....,,,,.....#
          #.....,,,,.....#
          #.....,,,,.....#
          ####..,,,,..####
          ####..,,,,..####
          ################`,
        meadows: [
          { center: [2, 9], radiusX: 2.5, radiusY: 3 },
          { center: [13, 9], radiusX: 2.5, radiusY: 3 },
        ],
        props: [
          ...at(PROPS.snowRock, [1, 9], [13, 9]),
          ...at(PROPS.bannerBlue, [5, 1], [10, 1]),
          ...at(PROPS.candle, [3, 1], [12, 1]),
          ...at(PROPS.pillar, [4, 3], [11, 3], [4, 9], [11, 9]),
        ],
      },
      // The picture on the wall hangs above the plate.
      'ice-blocks': {
        cell: [0, 2],
        plan: `
          ################
          #wwwwwwwwwwwwww#
          #wwwwwwwwwwwwww#
          #..............#
          #..............#
          #..............#
          #..............#
          #..............#
          #..,,,.........#
          #..,,,.......###
          #..,,,......####
          #..........#####
          #.........######
          ################`,
        meadows: [
          { center: [10, 5], radiusX: 4, radiusY: 2 },
        ],
        props: [
          ...at(PROPS.snowRock, [12, 3]),
          ...at(PROPS.relief, [4, 1]),
          ...at(PROPS.candle, [2, 1], [12, 1]),
          ...at(PROPS.iceSpikes, [1, 3], [1, 12], [8, 12]),
          ...at(PROPS.brokenPillar, [12, 9]),
        ],
        plates: { 'ice-blocks': [4, 9] },
        blocks: [[9, 6]],
        monsters: [{ kind: 'frostling', tiles: [[4, 5], [6, 11]] }],
      },
      // Beyond the black water the key lies at the end of the pier.
      'ice-pier': {
        cell: [0, 1],
        plan: `
          ################
          ##wwwwwwwwwwww##
          ##wwwwwwwwwwww##
          ##............##
          #w............w#
          #w~~~~~||~~~~~w#
          #~~~~~~||~~~~~~#
          #~~~~~~||~~~~~~#
          #..............#
          #..............#
          #..............#
          ##............##
          ####........####
          ################`,
        props: [
          ...at(PROPS.candle, [6, 1], [9, 1]),
          ...at(PROPS.iceSpikes, [3, 3], [12, 3], [5, 3]),
          ...at(PROPS.caveWaterStone, [4, 6], [12, 5]),
        ],
        monsters: [{ kind: 'frostling', tiles: [[4, 9], [10, 10]] }],
        chests: [{ at: [7, 3], content: KEY }],
      },
      // Narrow walks between four shafts. Only one of them leads to the treasure below.
      'ice-hall': {
        cell: [1, 1],
        plan: `
          ################
          #wwwwwwwwwwwwww#
          #wwwwwwwwwwwwww#
          #..............#
          #.xxxx....xxxx.#
          #.xxxx....xxxx.#
          #.xxxx....xxxx.#
          #..............#
          #..............#
          #.xxxx....xxxx.#
          #.xxxx....xxxx.#
          #..............#
          #..............#
          ################`,
        props: [
          ...at(PROPS.bannerBlue, [4, 1], [11, 1]),
          ...at(PROPS.candle, [6, 1], [9, 1]),
          ...at(PROPS.brokenPillar, [6, 12], [9, 12]),
          ...at(PROPS.iceSpikes, [1, 12], [14, 12]),
        ],
        monsters: [{ kind: 'frostling', tiles: [[6, 5], [9, 6], [7, 9], [8, 10]] }],
      },
      // Right below the shafts: where walks cross above, a cross of rock and black water divides the vault.
      // Three parts lead to the stairs, from there one sees the treasure in the fourth.
      'ice-vault': {
        cell: [1, 1],
        storey: -1,
        plan: `
          ################
          #wwwwwwwwwwwwww#
          #wwwwwwwwwwwwww#
          #..............#
          #..............#
          #.....####.....#
          #.....####.....#
          #~~~~~####~||~~#
          #~~~~~####~||~~#
          #.....wwww.....#
          #.....wwww.....#
          ##............##
          ####........####
          ################`,
        props: [
          ...at(PROPS.lightRay, [3, 4], [11, 4], [3, 9], [11, 9]),
          ...at(PROPS.candle, [3, 1], [7, 9], [8, 9]),
          ...at(PROPS.bannerBlue, [5, 1], [10, 1]),
          ...at(PROPS.iceSpikes, [14, 3], [2, 11], [13, 11]),
          ...at(PROPS.caveWaterStone, [3, 7]),
        ],
        // The chests cover the lever, no arrow from the south hits it.
        levers: { 'ice-vault': [1, 4] },
        gates: [{ tiles: [[6, 3], [6, 4]], lock: ['ice-vault'] }],
        chests: [
          { at: [1, 5], content: coins(40) },
          { at: [1, 6], content: HEART },
        ],
      },
      // Meltwater winds through the room. The lever stands beyond it.
      'ice-lake': {
        cell: [2, 1],
        plan: `
          ################
          #wwwwwwwwwwwwww#
          #wwwwwwwwwwwwww#
          #........~~~...#
          #........~~~...#
          #.........~~~..#
          #.........~~~..#
          #.........~~~..#
          #........~~~...#
          #.......~~~....#
          #.......~~~....#
          #........~~~...#
          #........~~~...#
          ################`,
        meadows: [
          { center: [4, 8], radiusX: 4, radiusY: 4 },
        ],
        props: [
          ...at(PROPS.snowRock, [1, 3], [13, 11]),
          ...at(PROPS.candle, [3, 1], [13, 1]),
          ...at(PROPS.caveIdol, [8, 3]),
          ...at(PROPS.tile, [7, 7]),
          ...at(PROPS.iceSpikes, [2, 11], [13, 4], [12, 9]),
          ...at(PROPS.caveWaterStone, [9, 10]),
        ],
        levers: { 'ice-lake': [13, 7] },
        monsters: [{ kind: 'bat', tiles: [[4, 5], [6, 10]] }],
      },
      // Three aisles between walls of rock.
      'ice-store': {
        cell: [2, 2],
        plan: `
          ################
          #www###ww###www#
          #www###ww###www#
          #...###..###...#
          #...###..###...#
          #...www..www...#
          #...www..www...#
          #..............#
          #..............#
          #..............#
          ##............##
          ####........####
          ######....######
          ################`,
        meadows: [
          { center: [4, 9], radiusX: 3.5, radiusY: 2 },
          { center: [11, 9], radiusX: 3.5, radiusY: 2 },
        ],
        props: [
          ...at(PROPS.candle, [4, 5], [11, 5]),
          ...at(PROPS.pot, [1, 3], [1, 4], [14, 3], [14, 4]),
          ...at(PROPS.crystalBlueSmall, [3, 6], [12, 6]),
        ],
        chests: [
          { at: [2, 3], content: KEY },
          { at: [13, 3], content: HEART },
        ],
      },
      // Eight corners, two seals, two blocks.
      'ice-seal': {
        cell: [1, 0],
        plan: `
          ################
          ####wwwwwwww####
          ##wwwwwwwwwwww##
          ##ww........ww##
          ##............##
          ##.,,,....,,,.##
          ##.,,,....,,,.##
          ##.,,,....,,,.##
          ##............##
          ##............##
          ##............##
          ###..........###
          #####......#####
          ################`,
        meadows: [
          { center: [7.5, 10], radiusX: 4, radiusY: 1.8 },
        ],
        props: [
          ...at(PROPS.bannerBlue, [4, 1], [11, 1]),
          ...at(PROPS.candle, [6, 1], [9, 1]),
          ...at(PROPS.caveIdol, [7, 3], [8, 3]),
          ...at(PROPS.iceSpikes, [5, 12], [10, 12]),
        ],
        plates: { 'ice-seal-west': [4, 6], 'ice-seal-east': [11, 6] },
        blocks: [[5, 9], [10, 9]],
      },
      // Wide stairs lead up to the treasure between the crystals.
      'ice-treasure': {
        cell: [0, 0],
        plan: `
          ################
          ###wwwwwwwwww###
          ###wwwwwwwwww###
          ###^^^^^^^^^^###
          ###^^^^^^^^^^###
          #wwmmmSSSSmmmww#
          #wwmmmSSSSmmmww#
          #..............#
          #..............#
          #..,,,,,,,,,,..#
          ##............##
          ####........####
          ######....######
          ################`,
        meadows: [
          { center: [3, 7], radiusX: 3, radiusY: 1.6 },
          { center: [12, 7], radiusX: 3, radiusY: 1.6 },
        ],
        props: [
          ...at(PROPS.bannerBlue, [5, 1], [10, 1]),
          ...at(PROPS.candle, [7, 1], [8, 1]),
          ...at(PROPS.crystalBlue, [3, 3], [11, 3]),
          ...at(PROPS.crystalBlueSmall, [2, 10], [13, 10]),
          ...at(PROPS.pillar, [3, 7], [12, 7]),
        ],
        chests: [
          { at: [6, 3], content: gear('hook') },
          { at: [9, 3], content: HEART },
        ],
        coins: [[5, 8], [6, 9], [7, 10], [8, 10], [9, 9], [10, 8]],
      },
      // Black water from wall to wall. Posts on both sides: the hook leads over and back. Beyond it stairs go down.
      'ice-floes': {
        cell: [2, 0],
        plan: `
          ################
          #wwwwwwwwwwwwww#
          #wwwwwwwwwwwwww#
          #...~~~~.......#
          #...~~~~.......#
          #...~~~~.......#
          #...~~~~.......#
          #.....~~.......#
          #.....~~.......#
          #...~~~~~......#
          #..~~~~~.......#
          #...~~~~.......#
          ##..~~~~......##
          ################`,
        meadows: [{ center: [12, 7], radiusX: 2.5, radiusY: 4 }],
        props: [
          ...at(PROPS.candle, [2, 1], [11, 1], [14, 1]),
          ...at(PROPS.bannerBlue, [5, 1]),
          ...at(PROPS.crystalBlueSmall, [1, 3], [13, 12], [2, 11]),
          ...at(PROPS.caveWaterStone, [5, 4], [6, 10]),
        ],
        posts: [[10, 8], [3, 7]],
        chests: [{ at: [14, 10], content: HEART }],
      },
      // A wide paved ring right below, dark enough for a white snowman. He guards what grows in the niche.
      'ice-arena': {
        cell: [2, 0],
        storey: -1,
        plan: `
          ################
          ##ww##wwwwwwwww#
          ##ww##wwwwwwwww#
          ##..##.........#
          ##..##.........#
          #w..ww.........#
          #w..ww.........#
          #....,,,,,,....#
          #...,,,,,,,,...#
          #...,,,,,,,,...#
          #...,,,,,,,,...#
          ##...,,,,,,...##
          ####........####
          ################`,
        meadows: [{ center: [12, 4], radiusX: 2.5, radiusY: 1.6 }],
        props: [
          ...at(PROPS.candle, [5, 5], [11, 1], [14, 1]),
          ...at(PROPS.bannerBlue, [8, 1]),
          ...at(PROPS.crystalBlueSmall, [1, 7], [14, 10], [4, 12], [11, 12]),
        ],
        monsters: [{ kind: 'yeti', tiles: [[7.5, 9]], deed: 'yeti', spoils: { heart: [7.5, 9], portal: [11.5, 9.5] } }],
        gates: [{ tiles: [[2, 6], [3, 6]], lock: { deed: 'yeti' } }],
        goods: [{ kind: 'springdrop', tiles: [[2, 4]] }],
      },
    },
    links: [
      { from: 'ice-temple', to: 'ice-blocks' },
      { from: 'ice-seal', to: 'ice-floes' },
      { from: 'ice-floes', to: 'ice-arena', stairs: [12, 2] },
      { from: 'ice-blocks', to: 'ice-pier', lock: ['ice-blocks'] },
      { from: 'ice-temple', to: 'ice-hall', lock: 'key' },
      { from: 'ice-hall', to: 'ice-vault', stairs: [12, 2] },
      { from: 'ice-hall', to: 'ice-lake', lock: 'monsters' },
      { from: 'ice-lake', to: 'ice-store', lock: ['ice-lake'] },
      { from: 'ice-hall', to: 'ice-seal', lock: 'key' },
      { from: 'ice-seal', to: 'ice-treasure', lock: ['ice-seal-west', 'ice-seal-east'] },
    ],
    exits: ['ice-temple'],
  }),

  // Sand temple. Combat and a jump on the left, bow on the right, both levers open the middle.
  // The fire staff on top lights the way to the boss.
  'sand-temple': dungeon({
    sheet: 'sandstone',
    rooms: {
      // Two terraces with guardians tower over the paved road to the gate.
      'sand-temple': {
        cell: [1, 2],
        plan: `
          ################
          #wwwwwwwwwwwwww#
          #wwwwwwwwwwwwww#
          #^^^^^.,,.^^^^^#
          #^^^^^.,,.^^^^^#
          #mSSmm.,,.mmSSm#
          #mSSmm.,,.mmSSm#
          #,,,,,,,,,,,,,,#
          #,,,,,,,,,,,,,,#
          ###....,,....###
          ###....,,....###
          #####..,,..#####
          #####..,,..#####
          ################`,
        meadows: [
          { center: [4, 10], radiusX: 2, radiusY: 1.8 },
          { center: [11, 10], radiusX: 2, radiusY: 1.8 },
        ],
        props: [
          ...at(PROPS.bannerRed, [5, 1], [10, 1]),
          ...at(PROPS.candle, [2, 1], [13, 1]),
          ...at(PROPS.caveIdol, [4, 2], [11, 2]),
          ...at(PROPS.pillar, [5, 9], [10, 9]),
        ],
      },
      // Drifted sand, a good place for scorpions.
      'scorpion-room': {
        cell: [0, 2],
        plan: `
          ################
          #######wwwwwwww#
          #######wwwwwwww#
          #######........#
          #wwwwww........#
          #wwwwww........#
          #..............#
          #..............#
          #..............#
          #.........######
          #.........######
          #.........######
          ##.......#######
          ################`,
        meadows: [
          { center: [4, 9], radiusX: 4, radiusY: 3 },
          { center: [11, 5], radiusX: 3.5, radiusY: 2.5 },
        ],
        props: [
          ...at(PROPS.sandRock, [1, 10], [12, 3]),
          ...at(PROPS.candle, [2, 4], [12, 1]),
          ...at(PROPS.relief, [4, 4]),
          ...at(PROPS.brokenPillar, [13, 6], [3, 6]),
        ],
        monsters: [{ kind: 'scorpion', tiles: [[4, 8], [5, 10], [11, 5]] }],
      },
      // An island in the abyss. Its stairs show what lies below: the lever, but beyond a wall. The coins lead to
      // the edge from which one falls on the right side of it.
      'sand-chasm': {
        cell: [0, 1],
        plan: `
          ################
          #wwwwwwwwwwwwww#
          #wwwwwwwwwwwwww#
          #xxx,,,,,,,,xxx#
          #xxx,,,,,,,,xxx#
          #xxx,,,,,,,,xxx#
          #xxx,,,,,,,,xxx#
          #xxxxxxHHxxxxxx#
          #xxxxxxHHxxxxxx#
          #..............#
          #..............#
          ##............##
          ####........####
          ################`,
        meadows: [
          { center: [7.5, 11], radiusX: 5, radiusY: 1.8 },
        ],
        props: [
          ...at(PROPS.sandRock, [2, 10], [12, 10]),
          ...at(PROPS.candle, [2, 1], [13, 1]),
          ...at(PROPS.bannerRed, [4, 1], [11, 1]),
          ...at(PROPS.pillar, [4, 5], [11, 3]),
          ...at(PROPS.urn, [1, 10], [14, 10]),
        ],
        coins: [[9, 6], [10, 6], [11, 6]],
        chests: [{ at: [9, 3], content: HEART }],
      },
      // Forgotten store right below the abyss, split by a wall. On the left the stairs and scorpions, on the
      // right the lever. It also opens the way out.
      'sand-cellar': {
        cell: [0, 1],
        storey: -1,
        plan: `
          ################
          #wwwwww##wwwwww#
          #wwwwww##wwwwww#
          #......##......#
          #......##......#
          #......##,,,...#
          #......##,,,...#
          #......##......#
          #......##......#
          #......ww......#
          #......ww......#
          ##............##
          ####........####
          ################`,
        meadows: [
          { center: [4, 9], radiusX: 2.5, radiusY: 2.5 },
          { center: [11.5, 9], radiusX: 2.5, radiusY: 2 },
        ],
        props: [
          ...at(PROPS.lightRay, [2, 4], [12, 4]),
          ...at(PROPS.relief, [10, 1], [7, 9]),
          ...at(PROPS.candle, [3, 1], [13, 1]),
          ...at(PROPS.urn, [1, 10], [1, 9], [2, 11], [14, 10], [13, 11]),
          ...at(PROPS.brokenPillar, [4, 3]),
        ],
        levers: { 'sand-west': [10, 4] },
        gates: [{ tiles: [[8, 11], [8, 12]], lock: ['sand-west'] }],
        monsters: [{ kind: 'scorpion', tiles: [[3, 10], [5, 9]] }],
        chests: [{ at: [9, 3], content: coins(10) }],
      },
      // A spring inside the temple. The mark on the floor shows where to shoot.
      'well-room': {
        cell: [2, 2],
        plan: `
          ################
          ##wwwwwwwwwwww##
          ##wwwwwwwwwwww##
          ##............##
          #w~~~~~~~~~~~~w#
          #w~~~~~~~~~~~~w#
          #~~~~~~~~~~~~~~#
          #..............#
          #..............#
          #..............#
          #..............#
          ##............##
          ####........####
          ################`,
        meadows: [
          { center: [5, 10], radiusX: 4, radiusY: 2 },
        ],
        props: [
          ...at(PROPS.candle, [4, 1], [12, 1]),
          ...at(PROPS.relief, [10, 1]),
          ...at(PROPS.tile, [10, 8]),
          ...at(PROPS.caveIdol, [8, 8]),
          ...at(PROPS.urn, [2, 3], [13, 3]),
          ...at(PROPS.caveWaterStone, [4, 5]),
          ...at(PROPS.seaweed, [6, 4], [13, 6]),
        ],
        levers: { 'sand-east': [10, 3] },
        monsters: [{ kind: 'bat', tiles: [[5, 10], [12, 10]] }],
      },
      // The west of the hall has fallen into the abyss. Only a statue still stands there on its rock.
      'sand-hall': {
        cell: [1, 1],
        plan: `
          ################
          #wwwwwwwwww#####
          #wwwwwwwwww#####
          #xx........wwww#
          #xx........wwww#
          #xx............#
          #xx............#
          #xx............#
          #xxxxx.........#
          #x,,,x.....,,,.#
          #x,,,x.....,,,.#
          #x,,,x.....,,,.#
          #xxxxx......####
          ################`,
        meadows: [
          { center: [9, 5], radiusX: 5, radiusY: 2.5 },
        ],
        props: [
          ...at(PROPS.candle, [5, 1], [10, 1]),
          ...at(PROPS.relief, [12, 3]),
          ...at(PROPS.bannerRed, [3, 1]),
          ...at(PROPS.caveIdol, [3, 7]),
        ],
        plates: { 'sand-hall': [12, 10] },
        blocks: [[5, 6]],
        // The hook leads to the island with the idol and back again.
        posts: [[2, 11], [8, 11]],
        chests: [{ at: [4, 9], content: coins(25) }],
        monsters: [{ kind: 'scorpion', tiles: [[9, 4], [12, 6]] }],
      },
      // The room winds like a snail. The key lies at its heart.
      'key-room': {
        cell: [2, 1],
        plan: `
          ################
          #wwwwwwwwwwwwww#
          #wwwwwwwwwwwwww#
          #..............#
          #..............#
          #..#########...#
          #..#########...#
          #..#########...#
          #..#########...#
          #####wwwwwww...#
          #####wwwwwww...#
          #####..........#
          #####..........#
          ################`,
        meadows: [
          { center: [6, 4], radiusX: 5, radiusY: 1.6 },
          { center: [12, 10], radiusX: 3, radiusY: 3 },
        ],
        props: [
          ...at(PROPS.candle, [3, 1], [9, 1], [8, 9]),
          ...at(PROPS.bannerRed, [6, 1]),
          ...at(PROPS.relief, [6, 9]),
          ...at(PROPS.urn, [14, 3], [14, 12]),
        ],
        monsters: [{ kind: 'stoneling', tiles: [[8, 4], [12, 6], [13, 9]] }],
        chests: [{ at: [5, 11], content: KEY }],
      },
      // Arena with four fires.
      'guard-room': {
        cell: [1, 0],
        plan: `
          ################
          #wwwww####wwwww#
          #wwwww####wwwww#
          #.....####.....#
          #.....wwww.....#
          #.....wwww.....#
          #....,,,,,,....#
          #....,,,,,,....#
          #....,,,,,,....#
          #....,,,,,,....#
          #..............#
          ####........####
          ####........####
          ################`,
        props: [
          ...at(PROPS.bannerRed, [6, 4], [9, 4]),
          ...at(PROPS.brazier, [2, 4], [13, 4], [2, 9], [13, 9]),
          ...at(PROPS.candle, [3, 1], [12, 1]),
        ],
        monsters: [
          { kind: 'scorpion', tiles: [[4, 5], [11, 5]] },
          { kind: 'rattler', tiles: [[6, 7], [9, 7]] },
        ],
      },
      // The fire staff stands on top of the stairs between two flames. Pegs close the niche in the south.
      'sand-treasure': {
        cell: [2, 0],
        plan: `
          ################
          #wwwwwwwwwwwwww#
          #wwwwwwwwwwwwww#
          #....^^^^^^....#
          #....^^^^^^....#
          #....mmSSmm....#
          #....mmSSmm....#
          #..............#
          #..,,,,,,,,,,..#
          #..,,,,,,,,,,..#
          #..............#
          ######....######
          ######....######
          ################`,
        meadows: [
          { center: [2, 8], radiusX: 2.5, radiusY: 5 },
          { center: [13, 8], radiusX: 2.5, radiusY: 5 },
        ],
        props: [
          ...at(PROPS.sandRock, [1, 9], [13, 9]),
          ...at(PROPS.bannerRed, [6, 1], [9, 1]),
          ...at(PROPS.candle, [2, 1], [13, 1]),
          ...at(PROPS.caveIdol, [3, 3], [12, 3]),
          ...at(PROPS.brazier, [4, 7], [11, 7]),
          ...at(PROPS.urn, [1, 3], [14, 3]),
        ],
        chests: [
          { at: [7, 3], content: gear('fire') },
          { at: [6, 12], content: coins(25) },
          { at: [9, 12], content: HEART },
        ],
        obstacles: [6, 7, 8, 9].map((column) => ({ kind: 'peg', at: [column, 11] })),
      },
      // The trial of the fire: burn the thicket, cross the abyss, light both bowls.
      'sand-trial': {
        cell: [3, 0],
        plan: `
          ################
          #wwwwwwwwwwwwww#
          #wwwwwwwwwwwwww#
          #......##......#
          #......##......#
          #......ww......#
          #......ww......#
          #..............#
          #..............#
          #xxxxxxHHxxxxxx#
          #xxxxxxHHxxxxxx#
          #..............#
          #..............#
          ################`,
        meadows: [{ center: [3, 5], radiusX: 2.5, radiusY: 2 }],
        props: [
          ...at(PROPS.candle, [2, 1], [13, 1]),
          ...at(PROPS.bannerRed, [4, 1], [11, 1]),
          ...at(PROPS.relief, [7, 5], [8, 5]),
          ...at(PROPS.thicket, [6, 7], [9, 8]),
          ...at(PROPS.thicketWide, [6, 8], [9, 7]),
          ...at(PROPS.pillar, [1, 3], [14, 3]),
          ...at(PROPS.urn, [6, 3], [9, 3]),
        ],
        chests: [{ at: [12, 4], content: coins(15) }],
        torches: { 'trial-west': [3, 12], 'trial-east': [12, 12] },
      },
      // The golden hall of the boss. Behind the bars blooms what the old builders valued most.
      'sand-vault': {
        cell: [3, 1],
        plan: `
          ################
          ######wwww######
          ####wwwwwwww####
          ####ww....ww####
          ##ww........ww##
          ##ww........ww##
          ##............##
          ##............##
          ##............##
          ##............##
          #######..#######
          #######..#######
          #######..#######
          ################`,
        props: [
          ...at(PROPS.brazier, [4, 4], [11, 4]),
          ...at(PROPS.caveIdol, [2, 7], [13, 7]),
        ],
        meadows: [{ center: [7.5, 7], radiusX: 4.6, radiusY: 2.3 }],
        monsters: [{ kind: 'golem', tiles: [[7.5, 7]], deed: 'golem', spoils: { heart: [7.5, 7], portal: [11, 8] } }],
        gates: [{ tiles: [[7, 10], [8, 10]], lock: { deed: 'golem' } }],
        goods: [{ kind: 'fireflower', tiles: [[8, 12]] }],
        chests: [{ at: [4, 9], content: HEART }],
      },
    },
    links: [
      { from: 'sand-temple', to: 'scorpion-room' },
      { from: 'sand-treasure', to: 'sand-trial' },
      { from: 'sand-trial', to: 'sand-vault', lock: ['trial-west', 'trial-east'] },
      { from: 'sand-temple', to: 'well-room' },
      { from: 'scorpion-room', to: 'sand-chasm', lock: 'monsters' },
      { from: 'sand-chasm', to: 'sand-cellar', stairs: [5, 2] },
      { from: 'sand-temple', to: 'sand-hall', lock: ['sand-west', 'sand-east'] },
      { from: 'sand-hall', to: 'key-room', lock: ['sand-hall'] },
      { from: 'sand-hall', to: 'guard-room', lock: 'key' },
      { from: 'guard-room', to: 'sand-treasure', lock: 'monsters' },
    ],
    exits: ['sand-temple'],
  }),
} as const satisfies Record<string, Interior>;
