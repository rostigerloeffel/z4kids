import type { GearKind } from '../../core/place';
import { PROPS, soilBed } from '../tilesets/armm1998/props';
import { at } from './assemble';
import { dungeon, type Interior } from './rooms';

const coins = (amount: number) => ({ kind: 'coins', amount }) as const;
const KEY = { kind: 'key' } as const;
const HEART = { kind: 'heart' } as const;
const gear = (kind: GearKind) => ({ kind: 'gear', gear: kind }) as const;

/**
 * Every dungeon introduces one idea and combines it with the earlier ones:
 * mine levers and keys, beach cave block and plate, root cave key and combat,
 * ice temple and sand temple everything together. Mine, ice temple and root cave each hide a staff
 * with a bonus room to try it out, the trial of the sand temple takes all three.
 * Rooms are one screen large in the game.
 */
export const DUNGEONS = {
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
        coins: [[1, 10]],
      },
      // A chasm splits the room. The lever stands beyond the bridge.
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
          #..xxxxx.......#
          #..xxxxx.......#
          #..xxxx.......##
          ##.xxxx......###
          ##.xxxx......###
          ################`,
        below: { room: 'mine-cellar', at: [7, 7] },
        props: [
          ...at(PROPS.candle, [2, 1], [12, 1]),
          ...at(PROPS.goldOre, [4, 1], [11, 2]),
          ...at(PROPS.coal, [12, 3]),
          ...at(PROPS.coalSmall, [11, 4]),
          ...at(PROPS.cavePebbles, [9, 11]),
        ],
        monsters: [{ kind: 'stoneling', tiles: [[10, 5], [11, 9]] }],
        levers: { 'mine-west': [1, 4] },
        coins: [[12, 11], [2, 11]],
      },
      // Below the chasm: a dark hollow with a single ray of light. Only the fall leads here.
      // The lantern shows the way to the island.
      'mine-cellar': {
        cell: [0, 0],
        plan: `
          ################
          ################
          ####wwwwwwww####
          ##wwwwwwwwwwww##
          ##ww........ww##
          ##.xxxx.......##
          ##..xxx.......##
          ##..xxx.......##
          ##.xxxx.......##
          ###xxxx......###
          ####........####
          #####......#####
          #######..#######
          ################`,
        meadows: [
          { center: [10, 9], radiusX: 3, radiusY: 3 },
        ],
        props: [
          ...at(PROPS.lightRay, [8, 5]),
          ...at(PROPS.crystalBlue, [12, 5]),
          ...at(PROPS.crystalBlueSmall, [7, 5], [10, 10], [2, 8]),
          ...at(PROPS.gemOre, [5, 2], [9, 3], [11, 4]),
        ],
        isDark: true,
        footbridges: [{ column: 4, row: 6, columns: 3, rows: 2 }],
        levers: { 'mine-cellar': [12, 9] },
        chests: [
          { at: [9, 4], content: coins(10) },
          { at: [2, 6], content: coins(20) },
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
        coins: [[9, 4], [10, 11]],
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
          ...at(PROPS.timber, [6, 1]),
          ...at(PROPS.candle, [2, 5], [13, 5]),
          ...at(PROPS.pillar, [5, 5], [10, 5], [5, 9], [10, 9]),
          ...at(PROPS.railDown, [7, 3], [7, 4], [7, 5], [7, 6], [7, 7], [7, 8], [7, 9], [7, 10], [7, 11], [7, 12]),
          ...at(PROPS.coal, [1, 9]),
        ],
        monsters: [{ kind: 'stoneling', tiles: [[4, 8], [9, 7], [11, 9]] }],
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
          ...at(PROPS.crate, [1, 3], [2, 3], [3, 3], [4, 3], [1, 10], [2, 10]),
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
          ...at(PROPS.crate, [13, 9], [14, 9]),
          ...at(PROPS.barrel, [1, 9], [2, 9]),
          ...at(PROPS.lightRay, [7, 10]),
        ],
        coins: [[14, 11]],
      },
      // The old forge: the fire staff on a stage, two cold bowls beside it wait for their flame.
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
          ...at(PROPS.coalSmall, [1, 9], [10, 11]),
          ...at(PROPS.barrel, [14, 10]),
          ...at(PROPS.crate, [1, 10]),
        ],
        chests: [{ at: [7, 3], content: gear('fire') }],
        torches: { 'forge-west': [4, 9], 'forge-east': [11, 9] },
      },
      // One comes in from above. Beyond the thickets two embers guard a shield that does not burn.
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
        monsters: [{ kind: 'ember', tiles: [[4, 9], [11, 9]] }],
        coins: [[2, 10], [13, 10]],
        chests: [
          { at: [7, 10], content: gear('metal') },
          { at: [2, 6], content: HEART },
          { at: [13, 6], content: coins(15) },
        ],
      },
    },
    links: [
      { from: 'mine-shaft', to: 'mine-forge' },
      { from: 'mine-forge', to: 'mine-ember', lock: ['forge-west', 'forge-east'] },
      { from: 'mine', to: 'mine-west' },
      { from: 'mine', to: 'mine-east' },
      { from: 'mine-cellar', to: 'mine-west', lock: ['mine-cellar'] },
      { from: 'mine', to: 'mine-hall', lock: ['mine-west', 'mine-east'] },
      { from: 'mine-hall', to: 'mine-store', lock: 'monsters' },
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
        coins: [[10, 11], [13, 5]],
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
        coins: [[6, 3]],
      },
      // Crabs between heaps of sand around a basin.
      'crab-nest': {
        cell: [1, 0],
        plan: `
          ################
          ###wwwwwwwwww###
          ###wwwwwwwwww###
          ###..........###
          #ww..~~~~~~..ww#
          #ww..~~~~~~..ww#
          #....~~~~~~....#
          #..............#
          #..............#
          #..............#
          #..............#
          ##............##
          #####......#####
          ################`,
        meadows: [
          { center: [4, 10], radiusX: 3.5, radiusY: 2 },
          { center: [11, 10], radiusX: 3.5, radiusY: 2 },
        ],
        props: [
          ...at(PROPS.sandRock, [2, 8], [12, 8]),
          ...at(PROPS.candle, [4, 1], [11, 1]),
          ...at(PROPS.caveWaterStone, [7, 5]),
          ...at(PROPS.seaweed, [9, 4], [5, 6]),
          ...at(PROPS.coral, [3, 3], [12, 3]),
          ...at(PROPS.starfish, [6, 8]),
        ],
        monsters: [{ kind: 'crab', tiles: [[4, 7], [9, 8], [6, 10], [10, 10]] }],
        chests: [{ at: [1, 9], content: HEART }],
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
        // The boomerang lies in sight of the key that only it can fetch.
        chests: [{ at: [7, 3], content: { kind: 'gear', gear: 'boomerang' } }],
        goods: [{ kind: 'key', tiles: [[10, 8]] }],
        coins: [[11, 8], [10, 9], [11, 9], [3, 7], [7, 11]],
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
        coins: [[13, 9], [8, 3]],
      },
    },
    links: [
      { from: 'beach-cave', to: 'tide-room', lock: ['lagoon'] },
      { from: 'tide-room', to: 'crab-nest', lock: ['tide'] },
      { from: 'crab-nest', to: 'pearl-room', lock: 'monsters' },
      { from: 'pearl-room', to: 'sand-gate', lock: 'key' },
    ],
    exits: ['beach-cave', 'sand-gate'],
  }),

  // Crack in the glacier. The lantern shows the way through the first room, the hook lies in the second.
  crevasse: dungeon({
    sheet: 'ice',
    rooms: {
      // An abyss from wall to wall in the dark. Whoever brings light sees the footbridge.
      crevasse: {
        cell: [0, 0],
        plan: `
          ################
          #####wwwwww#####
          ###wwwwwwwwww###
          ###..........###
          ###..........###
          ###xxxxxxxxxxw##
          ###xxxxxxxxxxw##
          ###xxxxxxxxx....
          ###xxxxxxxxx....
          ###xxxxxxxxxx###
          ###xxxxxxxxxx###
          ###..........###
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
      // Posts on both sides of the gap: the hook leads over and back again. A second gap hides a heart.
      'crevasse-posts': {
        cell: [1, 0],
        plan: `
          ################
          ##wwwwwwwwwwwww#
          ##wwwwwwwwwwwww#
          ##...xxxxx.....#
          ##...xxxxxx....#
          ##....xxxxxxxxx#
          ##....xxxxxxxxx#
          ......xxxx.....#
          ......xxxx.....#
          ###...xxxx.....#
          ###..xxxxx....##
          ####xxxxxx...###
          ################
          ################`,
        props: [
          ...at(PROPS.crystalBlue, [14, 9]),
          ...at(PROPS.crystalBlueSmall, [5, 6], [10, 10], [14, 4]),
          ...at(PROPS.candle, [4, 1], [12, 1]),
          ...at(PROPS.cavePebbles, [3, 7]),
        ],
        posts: [[11, 8], [4, 9], [12, 3], [12, 10]],
        chests: [
          { at: [2, 3], content: gear('hook') },
          { at: [13, 7], content: coins(25) },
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
        coins: [[1, 9]],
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
        coins: [[13, 9]],
      },
    },
    links: [
      { from: 'frost-tunnel', to: 'frost-exit' },
    ],
    exits: ['frost-tunnel', 'frost-exit'],
  }),

  // Below the lookout rock: fetch the key, open the door, clear the nest.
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
        coins: [[2, 11]],
      },
      // Rock in the way and cracked floor in front of the key.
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
        below: { room: 'root-cellar', at: [7, 6] },
        meadows: [
          { center: [5, 9], radiusX: 5, radiusY: 1.8 },
          { center: [12, 10], radiusX: 2.5, radiusY: 2 },
        ],
        props: [
          ...at(PROPS.candle, [3, 1], [10, 1]),
          ...at(PROPS.hangingRoots, [5, 6], [12, 1]),
          ...at(PROPS.glowShrooms, [1, 10]),
          ...at(PROPS.glowShroom, [9, 3], [9, 11]),
        ],
        monsters: [{ kind: 'slime', tiles: [[3, 9], [9, 8], [11, 10]] }],
        chests: [{ at: [13, 3], content: KEY }],
      },
      // Glowing mushrooms below the cracked floor.
      'root-cellar': {
        cell: [2, 1],
        plan: `
          ################
          ######wwww######
          ####wwwwwwww####
          ####ww....ww####
          ##ww........ww##
          ##ww......xxww##
          ##........xxx.##
          ##........xx..##
          ##........xx..##
          ##........xxx.##
          ###......xxxx###
          ####.....xxx####
          ######....######
          ################`,
        meadows: [
          { center: [5, 7], radiusX: 3, radiusY: 2 },
        ],
        props: [
          ...at(PROPS.lightRay, [7, 4]),
          ...at(PROPS.glowShrooms, [4, 4]),
          ...at(PROPS.glowShroom, [6, 3], [9, 3], [3, 8], [4, 11], [13, 9]),
          ...at(PROPS.hangingRoots, [8, 1]),
        ],
        isDark: true,
        footbridges: [{ column: 10, row: 7, columns: 2, rows: 2 }],
        levers: { 'root-cellar': [2, 6] },
        chests: [
          { at: [8, 12], content: coins(10) },
          { at: [13, 7], content: coins(20) },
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
      // A paved circle of an old people, the roots guard it.
      'root-hoard': {
        cell: [1, 0],
        plan: `
          ################
          #####wwwwww#####
          ###wwwwwwwwww###
          ###ww......ww###
          ###..........###
          ##w..........w##
          ##w..,,,,,,..w##
          ##...,,,,,,...##
          ##...,,,,,,...##
          ###..,,,,,,..###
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
          ...at(PROPS.pillar, [4, 5], [11, 5], [4, 9], [11, 9]),
          ...at(PROPS.glowShroom, [5, 11], [10, 11]),
          ...at(soilBed(4, 2), [5, 6]),
        ],
        chests: [
          { at: [6, 4], content: gear('earth') },
          { at: [9, 4], content: HEART },
        ],
        plates: { 'root-bed': [8, 7] },
      },
      // Their garden still lies there, with a pond and beds below the light.
      'root-garden': {
        cell: [2, 0],
        plan: `
          ################
          ##wwwwwwwwwwww##
          ##wwwwwwwwwwww##
          ##............##
          ##............##
          #w............w#
          #w............w#
          #..............#
          #..............#
          #........~~~~..#
          ##.......~~~~.##
          ##............##
          ####........####
          ################`,
        meadows: [
          { center: [4, 4], radiusX: 2.5, radiusY: 1.6 },
          { center: [5, 11], radiusX: 3, radiusY: 1.6 },
        ],
        props: [
          ...at(PROPS.hangingRoots, [3, 1], [11, 1]),
          ...at(PROPS.candle, [6, 1], [9, 1]),
          ...at(PROPS.lightRay, [7, 6]),
          ...at(soilBed(2, 2), [3, 6], [10, 4]),
          ...at(PROPS.glowShrooms, [2, 3], [12, 11]),
          ...at(PROPS.caveWaterStone, [10, 10]),
        ],
        monsters: [{ kind: 'slime', tiles: [[8, 5], [8, 10], [4, 11]] }],
        chests: [{ at: [7, 3], content: { kind: 'gear', gear: 'longsword' } }],
      },
    },
    links: [
      { from: 'root-cave', to: 'root-den' },
      { from: 'root-hoard', to: 'root-garden', lock: ['root-bed'] },
      { from: 'root-cellar', to: 'root-den', lock: ['root-cellar'] },
      { from: 'root-cave', to: 'root-nest', lock: 'key' },
      { from: 'root-nest', to: 'root-hoard', lock: 'monsters' },
    ],
    exits: ['root-cave'],
  }),

  // Ice temple. One key on the left (block), one on the right (arrow), two blocks for two plates on top.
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
        coins: [[2, 8], [13, 8]],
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
      'ice-cellar': {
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
      // Narrow walks between four chasms.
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
          ...at(PROPS.pillar, [6, 11], [9, 11]),
          ...at(PROPS.iceSpikes, [1, 3], [14, 3]),
        ],
        monsters: [{ kind: 'frostling', tiles: [[6, 5], [9, 6], [7, 9], [8, 10]] }],
        coins: [[1, 11], [14, 11]],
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
        coins: [[6, 8], [8, 9], [10, 8]],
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
          { at: [6, 3], content: gear('ice') },
          { at: [9, 3], content: HEART },
        ],
        coins: [[5, 8], [6, 9], [7, 10], [8, 10], [9, 9], [10, 8]],
      },
      // A paved island in black water. No bridge leads there, only ice.
      'ice-floes': {
        cell: [2, 0],
        plan: `
          ################
          #wwwwwwwwwwwwww#
          #wwwwwwwwwwwwww#
          #..............#
          #....~~~~~~~~..#
          #...~~~~~~~~~~.#
          #...~~~,,,,~~~.#
          #...~~~,,,,~~~.#
          #...~~~,,,,~~~.#
          #...~~~~~~~~~~.#
          #....~~~~~~~~..#
          #..............#
          ##............##
          ################`,
        meadows: [{ center: [2, 11], radiusX: 2, radiusY: 1.6 }],
        props: [
          ...at(PROPS.candle, [3, 1], [12, 1]),
          ...at(PROPS.bannerBlue, [6, 1], [9, 1]),
          ...at(PROPS.crystalBlueSmall, [1, 3], [13, 11]),
          ...at(PROPS.caveWaterStone, [5, 9], [12, 5]),
        ],
        monsters: [{ kind: 'frostling', tiles: [[2, 5], [6, 11]] }],
        chests: [{ at: [8, 7], content: coins(20) }],
      },
    },
    links: [
      { from: 'ice-temple', to: 'ice-blocks' },
      { from: 'ice-seal', to: 'ice-floes' },
      { from: 'ice-blocks', to: 'ice-cellar', lock: ['ice-blocks'] },
      { from: 'ice-temple', to: 'ice-hall', lock: 'key' },
      { from: 'ice-hall', to: 'ice-lake', lock: 'monsters' },
      { from: 'ice-lake', to: 'ice-store', lock: ['ice-lake'] },
      { from: 'ice-hall', to: 'ice-seal', lock: 'key' },
      { from: 'ice-seal', to: 'ice-treasure', lock: ['ice-seal-west', 'ice-seal-east'] },
    ],
    exits: ['ice-temple'],
  }),

  // Sand temple. Combat on the left, bow on the right, both levers open the middle.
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
        coins: [[2, 3], [13, 3]],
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
      // The lever stands on an island in the abyss.
      'west-lever': {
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
        below: { room: 'sand-cellar', at: [7, 7] },
        meadows: [
          { center: [7.5, 11], radiusX: 5, radiusY: 1.8 },
        ],
        props: [
          ...at(PROPS.sandRock, [2, 10], [12, 10]),
          ...at(PROPS.candle, [2, 1], [13, 1]),
          ...at(PROPS.bannerRed, [5, 1], [10, 1]),
          ...at(PROPS.pillar, [4, 5], [11, 5]),
          ...at(PROPS.urn, [1, 9], [14, 9]),
        ],
        levers: { 'sand-west': [6, 4] },
        chests: [{ at: [10, 4], content: HEART }],
      },
      // Forgotten store in the shape of a cross. Only the fall leads here.
      'sand-cellar': {
        cell: [0, 0],
        plan: `
          ################
          ######wwww######
          ######wwww######
          ######....######
          #wwwww....wwwww#
          #wwwww....wwwww#
          #..............#
          #..............#
          #..............#
          #..............#
          ######....######
          ######....######
          ######....######
          ################`,
        meadows: [
          { center: [4, 8], radiusX: 3.5, radiusY: 2 },
          { center: [11, 8], radiusX: 3.5, radiusY: 2 },
        ],
        props: [
          ...at(PROPS.lightRay, [7, 5]),
          ...at(PROPS.relief, [3, 4], [12, 4]),
          ...at(PROPS.urn, [1, 6], [2, 6], [1, 7], [13, 6], [14, 6], [14, 7]),
        ],
        monsters: [{ kind: 'scorpion', tiles: [[4, 8], [11, 7]] }],
        chests: [{ at: [6, 3], content: coins(10) }],
      },
      // A spring below the temple. The mark on the floor shows where to shoot.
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
        coins: [[13, 10]],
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
          ...at(PROPS.caveIdol, [3, 8]),
        ],
        plates: { 'sand-hall': [12, 10] },
        blocks: [[5, 6]],
        // The hook leads to the island with the idol and back again.
        posts: [[2, 11], [8, 11]],
        chests: [{ at: [4, 10], content: coins(25) }],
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
        coins: [[1, 4]],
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
      // The hammer stands on top of the stairs, guarded by fire. It opens the niche in the south.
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
          { at: [7, 3], content: { kind: 'gear', gear: 'hammer' } },
          { at: [6, 12], content: coins(25) },
          { at: [9, 12], content: HEART },
        ],
        obstacles: [6, 7, 8, 9].map((column) => ({ kind: 'peg', at: [column, 11] })),
      },
      // The trial of the three staffs: burn the thicket, plant the bed, freeze the canal, light the bowl.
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
          #~~~~~~~~~~~~~~#
          #~~~~~~~~~~~~~~#
          #..............#
          #..............#
          ################`,
        meadows: [{ center: [3, 5], radiusX: 2.5, radiusY: 2 }],
        props: [
          ...at(PROPS.candle, [2, 1], [13, 1]),
          ...at(PROPS.bannerRed, [4, 1], [11, 1]),
          ...at(PROPS.relief, [7, 5], [8, 5]),
          ...at(PROPS.thicket, [8, 7]),
          ...at(PROPS.thicketWide, [8, 8]),
          ...at(soilBed(3, 2), [10, 3]),
          ...at(PROPS.pillar, [1, 3], [14, 7]),
          ...at(PROPS.urn, [6, 3]),
        ],
        plates: { 'trial-bed': [12, 5] },
        torches: { 'trial-fire': [4, 12] },
      },
      // What the old builders guarded best. Landmark: the golden floor below the light.
      'sand-vault': {
        cell: [3, 1],
        plan: `
          ################
          ######wwww######
          ####wwwwwwww####
          ####ww....ww####
          ##ww........ww##
          ##ww,,,,,,,,ww##
          ##..,,,,,,,,..##
          ##..,,,,,,,,..##
          ##..,,,,,,,,..##
          ##............##
          #######..#######
          #######..#######
          #######..#######
          ################`,
        props: [
          ...at(PROPS.brazier, [4, 4], [11, 4]),
          ...at(PROPS.caveIdol, [2, 7], [13, 7]),
        ],
        // The mirror lies right beside the light. Turned down, it opens the last chamber.
        beams: [{ at: [2, 6], direction: 'right' }],
        crystals: { 'vault-light': [11, 9] },
        gates: [{ tiles: [[7, 10], [8, 10]], lock: ['vault-light'] }],
        chests: [
          { at: [7, 8], content: gear('mirror') },
          { at: [4, 9], content: HEART },
          { at: [7, 12], content: coins(50) },
        ],
        coins: [[5, 7], [6, 6], [9, 6], [10, 7]],
      },
    },
    links: [
      { from: 'sand-temple', to: 'scorpion-room' },
      { from: 'sand-treasure', to: 'sand-trial' },
      { from: 'sand-trial', to: 'sand-vault', lock: ['trial-bed', 'trial-fire'] },
      { from: 'sand-temple', to: 'well-room' },
      { from: 'scorpion-room', to: 'west-lever', lock: 'monsters' },
      { from: 'sand-cellar', to: 'west-lever', lock: 'monsters' },
      { from: 'sand-temple', to: 'sand-hall', lock: ['sand-west', 'sand-east'] },
      { from: 'sand-hall', to: 'key-room', lock: ['sand-hall'] },
      { from: 'sand-hall', to: 'guard-room', lock: 'key' },
      { from: 'guard-room', to: 'sand-treasure', lock: 'monsters' },
    ],
    exits: ['sand-temple'],
  }),
} as const satisfies Record<string, Interior>;
