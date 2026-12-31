import { PROPS } from '../tilesets/armm1998/props';
import { at } from './assemble';
import { dungeon, type Interior } from './rooms';

const coins = (amount: number) => ({ kind: 'coins', amount }) as const;
const KEY = { kind: 'key' } as const;
const HEART = { kind: 'heart' } as const;

/**
 * Every dungeon introduces one idea and combines it with the earlier ones:
 * mine levers and keys, beach cave block and plate, root cave key and combat,
 * ice temple and sand temple everything together. Rooms are one screen large in the game.
 */
export const DUNGEONS = {
  // The way to the autumn heights. Two levers left and right open the gate in the middle.
  mine: dungeon({
    rooms: {
      mine: {
        cell: [1, 1],
        props: [
          ...at(PROPS.candle, [5, 1], [10, 1]),
          ...at(PROPS.coal, [2, 3]),
          ...at(PROPS.coalSmall, [4, 4], [13, 11]),
          ...at(PROPS.barrels, [12, 3]),
          ...at(PROPS.cavePebbles, [4, 10]),
        ],
        figures: [{ person: 'emil', facing: 'down', column: 10, row: 10 }],
        coins: [[2, 11]],
      },
      'mine-west': {
        cell: [0, 1],
        props: [
          ...at(PROPS.candle, [3, 1]),
          ...at(PROPS.coal, [12, 3], [2, 10]),
          ...at(PROPS.coalSmall, [11, 4], [4, 11]),
          ...at(PROPS.cavePebbles, [9, 10]),
        ],
        monsters: [{ kind: 'stoneling', tiles: [[5, 6], [7, 9]] }],
        levers: { 'mine-west': [3, 4] },
        coins: [[12, 11], [11, 11]],
      },
      'mine-east': {
        cell: [2, 1],
        rock: [{ column: 7, row: 3, columns: 2, rows: 3 }],
        props: [
          ...at(PROPS.candle, [12, 1]),
          ...at(PROPS.crates, [2, 10]),
          ...at(PROPS.caveRocks, [12, 10]),
          ...at(PROPS.caveStone, [11, 11]),
        ],
        monsters: [{ kind: 'bat', tiles: [[4, 4], [10, 9], [7, 10]] }],
        levers: { 'mine-east': [12, 4] },
        coins: [[2, 4]],
      },
      // Clear it first, then the way continues.
      'mine-hall': {
        cell: [1, 0],
        props: [
          ...at(PROPS.candle, [3, 1], [12, 1]),
          ...at(PROPS.coal, [2, 10]),
          ...at(PROPS.caveRocks, [12, 3]),
          ...at(PROPS.caveStone, [11, 4]),
        ],
        monsters: [{ kind: 'stoneling', tiles: [[5, 5], [9, 4], [11, 8]] }],
        chests: [{ at: [3, 4], content: HEART }],
      },
      'mine-store': {
        cell: [2, 0],
        props: [
          ...at(PROPS.candle, [7, 1]),
          ...at(PROPS.crates, [2, 3], [12, 10]),
          ...at(PROPS.barrels, [4, 3]),
          ...at(PROPS.sack, [11, 11]),
        ],
        monsters: [{ kind: 'bat', tiles: [[8, 5], [10, 9]] }],
        chests: [
          { at: [12, 4], content: KEY },
          { at: [3, 11], content: coins(5) },
        ],
      },
      'mine-shaft': {
        cell: [3, 0],
        props: [
          ...at(PROPS.candle, [4, 1], [11, 1]),
          ...at(PROPS.coal, [12, 3]),
          ...at(PROPS.cavePebbles, [4, 9]),
        ],
        coins: [[6, 5], [8, 5], [10, 5]],
      },
      'mine-gate': {
        cell: [3, 1],
        props: [
          ...at(PROPS.candle, [5, 1], [10, 1]),
          ...at(PROPS.barrels, [2, 3]),
          ...at(PROPS.crates, [12, 10]),
        ],
        coins: [[13, 4]],
      },
    },
    links: [
      { from: 'mine', to: 'mine-west' },
      { from: 'mine', to: 'mine-east' },
      { from: 'mine', to: 'mine-hall', lock: ['mine-west', 'mine-east'] },
      { from: 'mine-hall', to: 'mine-store', lock: 'monsters' },
      { from: 'mine-store', to: 'mine-shaft', lock: 'key' },
      { from: 'mine-shaft', to: 'mine-gate' },
    ],
    exits: ['mine', 'mine-gate'],
  }),

  // The way to the desert. A block holds the plate down while one walks through the gate.
  'beach-cave': dungeon({
    rooms: {
      'beach-cave': {
        cell: [0, 1],
        water: [{ column: 2, row: 5, columns: 4, rows: 4 }],
        props: [
          ...at(PROPS.candle, [4, 1], [11, 1]),
          ...at(PROPS.caveWaterStone, [3, 6]),
          ...at(PROPS.caveRocks, [12, 10]),
          ...at(PROPS.cavePebbles, [9, 5]),
        ],
        monsters: [{ kind: 'crab', tiles: [[9, 6], [11, 5]] }],
        coins: [[3, 11], [13, 4]],
      },
      'tide-room': {
        cell: [1, 1],
        props: [
          ...at(PROPS.candle, [5, 1], [10, 1]),
          ...at(PROPS.caveStone, [2, 11], [13, 11]),
          ...at(PROPS.cavePebbles, [12, 9]),
        ],
        plates: { tide: [11, 5] },
        blocks: [[9, 9]],
        coins: [[2, 4]],
      },
      'crab-nest': {
        cell: [1, 0],
        water: [{ column: 9, row: 4, columns: 4, rows: 3 }],
        props: [
          ...at(PROPS.candle, [3, 1]),
          ...at(PROPS.caveWaterStone, [11, 5]),
          ...at(PROPS.caveRocks, [2, 10]),
        ],
        monsters: [{ kind: 'crab', tiles: [[4, 5], [6, 4], [11, 10]] }],
        chests: [{ at: [13, 11], content: HEART }],
      },
      'pearl-room': {
        cell: [2, 0],
        props: [
          ...at(PROPS.candle, [5, 1], [10, 1]),
          ...at(PROPS.pot, [5, 4], [10, 4]),
          ...at(PROPS.cavePebbles, [3, 10]),
        ],
        chests: [{ at: [7, 4], content: coins(10) }],
        coins: [[12, 10], [13, 9], [13, 11]],
      },
      'sand-gate': {
        cell: [2, 1],
        props: [
          ...at(PROPS.candle, [5, 1], [10, 1]),
          ...at(PROPS.caveRocks, [2, 3]),
          ...at(PROPS.caveStone, [13, 5]),
        ],
        coins: [[13, 11]],
      },
    },
    links: [
      { from: 'beach-cave', to: 'tide-room' },
      { from: 'tide-room', to: 'crab-nest', lock: ['tide'] },
      { from: 'crab-nest', to: 'pearl-room', lock: 'monsters' },
      { from: 'pearl-room', to: 'sand-gate' },
    ],
    exits: ['beach-cave', 'sand-gate'],
  }),

  // Short way through the mountains to the frost valley, without puzzles.
  'frost-tunnel': dungeon({
    rooms: {
      'frost-tunnel': {
        cell: [0, 0],
        props: [
          ...at(PROPS.candle, [4, 1], [11, 1]),
          ...at(PROPS.caveRocks, [2, 3]),
          ...at(PROPS.cavePebbles, [11, 10]),
        ],
        monsters: [{ kind: 'bat', tiles: [[5, 6], [10, 5]] }],
        coins: [[2, 11]],
      },
      'frost-exit': {
        cell: [1, 0],
        water: [{ column: 9, row: 4, columns: 4, rows: 4 }],
        props: [
          ...at(PROPS.candle, [4, 1], [11, 1]),
          ...at(PROPS.caveWaterStone, [10, 5]),
          ...at(PROPS.caveStone, [2, 4]),
        ],
        monsters: [{ kind: 'frostling', tiles: [[4, 6], [11, 10]] }],
        coins: [[13, 11]],
      },
    },
    links: [{ from: 'frost-tunnel', to: 'frost-exit' }],
    exits: ['frost-tunnel', 'frost-exit'],
  }),

  // Below the lookout rock: fetch the key, open the door, clear the nest.
  'root-cave': dungeon({
    rooms: {
      'root-cave': {
        cell: [0, 1],
        props: [
          ...at(PROPS.candle, [4, 1], [11, 1]),
          ...at(PROPS.pot, [2, 3], [13, 3]),
          ...at(PROPS.cavePebbles, [4, 10]),
        ],
        monsters: [{ kind: 'bat', tiles: [[4, 5], [11, 5]] }],
        coins: [[2, 11]],
      },
      'root-den': {
        cell: [1, 1],
        rock: [{ column: 6, row: 3, columns: 4, rows: 2 }],
        props: [
          ...at(PROPS.candle, [3, 1]),
          ...at(PROPS.caveRocks, [2, 10]),
          ...at(PROPS.caveStone, [4, 11]),
        ],
        monsters: [{ kind: 'slime', tiles: [[5, 10], [10, 8], [12, 6]] }],
        chests: [{ at: [13, 4], content: KEY }],
      },
      'root-nest': {
        cell: [0, 0],
        props: [...at(PROPS.candle, [5, 1], [10, 1]), ...at(PROPS.caveRocks, [2, 10])],
        monsters: [{ kind: 'slime', tiles: [[4, 5], [6, 8], [10, 5], [11, 9]] }],
      },
      'root-hoard': {
        cell: [1, 0],
        props: [
          ...at(PROPS.candle, [5, 1], [10, 1]),
          ...at(PROPS.pot, [6, 4], [11, 4]),
        ],
        chests: [
          { at: [7, 4], content: coins(15) },
          { at: [10, 4], content: HEART },
        ],
        coins: [[7, 8], [9, 8], [11, 8]],
      },
    },
    links: [
      { from: 'root-cave', to: 'root-den' },
      { from: 'root-cave', to: 'root-nest', lock: 'key' },
      { from: 'root-nest', to: 'root-hoard', lock: 'monsters' },
    ],
    exits: ['root-cave'],
  }),

  // Ice temple. One key on the left (block), one on the right (arrow), two blocks for two plates on top.
  'ice-temple': dungeon({
    rooms: {
      'ice-temple': {
        cell: [1, 2],
        props: [
          ...at(PROPS.candle, [3, 1], [12, 1]),
          ...at(PROPS.caveIdol, [5, 3], [10, 3]),
          ...at(PROPS.cavePebbles, [3, 10]),
        ],
        coins: [[2, 4], [13, 4]],
      },
      'ice-blocks': {
        cell: [0, 2],
        props: [...at(PROPS.candle, [5, 1], [10, 1]), ...at(PROPS.caveStone, [13, 11], [2, 3])],
        plates: { 'ice-blocks': [4, 9] },
        blocks: [[9, 6]],
        monsters: [{ kind: 'frostling', tiles: [[4, 5], [6, 11]] }],
      },
      'ice-cellar': {
        cell: [0, 1],
        water: [{ column: 9, row: 4, columns: 4, rows: 4 }],
        props: [...at(PROPS.candle, [5, 1]), ...at(PROPS.caveWaterStone, [11, 6])],
        monsters: [{ kind: 'frostling', tiles: [[4, 8], [10, 10]] }],
        chests: [{ at: [3, 4], content: KEY }],
      },
      'ice-hall': {
        cell: [1, 1],
        rock: [
          { column: 3, row: 5, columns: 2, rows: 2 },
          { column: 11, row: 5, columns: 2, rows: 2 },
        ],
        props: [...at(PROPS.candle, [5, 1], [10, 1])],
        monsters: [{ kind: 'frostling', tiles: [[6, 6], [9, 6], [7, 9], [4, 10]] }],
        coins: [[2, 11], [13, 11]],
      },
      // The lever stands behind the meltwater.
      'ice-lake': {
        cell: [2, 1],
        water: [{ column: 10, row: 3, columns: 2, rows: 10 }],
        props: [
          ...at(PROPS.candle, [4, 1], [13, 1]),
          ...at(PROPS.caveIdol, [6, 3]),
          ...at(PROPS.cavePebbles, [3, 11]),
        ],
        levers: { 'ice-lake': [13, 7] },
        monsters: [{ kind: 'bat', tiles: [[4, 5], [6, 10]] }],
      },
      'ice-store': {
        cell: [2, 2],
        props: [
          ...at(PROPS.candle, [5, 1], [10, 1]),
          ...at(PROPS.pot, [2, 3], [13, 3], [13, 4]),
        ],
        chests: [
          { at: [4, 6], content: KEY },
          { at: [11, 6], content: HEART },
        ],
        coins: [[6, 10], [8, 10], [10, 10]],
      },
      'ice-seal': {
        cell: [1, 0],
        props: [...at(PROPS.candle, [3, 1], [12, 1]), ...at(PROPS.caveIdol, [7, 3], [8, 3])],
        plates: { 'ice-seal-west': [4, 6], 'ice-seal-east': [11, 6] },
        blocks: [[5, 9], [10, 9]],
      },
      'ice-treasure': {
        cell: [0, 0],
        props: [
          ...at(PROPS.candle, [4, 1], [7, 1], [10, 1]),
          ...at(PROPS.pot, [5, 4], [10, 4]),
        ],
        chests: [
          { at: [6, 4], content: coins(20) },
          { at: [9, 4], content: HEART },
        ],
        coins: [[5, 8], [6, 9], [7, 10], [8, 10], [9, 9], [10, 8]],
      },
    },
    links: [
      { from: 'ice-temple', to: 'ice-blocks' },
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
    rooms: {
      'sand-temple': {
        cell: [1, 2],
        props: [
          ...at(PROPS.candle, [3, 1], [12, 1]),
          ...at(PROPS.caveIdol, [5, 3], [10, 3]),
          ...at(PROPS.pot, [2, 11], [13, 11]),
        ],
        coins: [[3, 11], [12, 11]],
      },
      'scorpion-room': {
        cell: [0, 2],
        props: [...at(PROPS.candle, [5, 1], [10, 1]), ...at(PROPS.caveRocks, [2, 10])],
        monsters: [{ kind: 'scorpion', tiles: [[4, 5], [6, 9], [11, 5]] }],
      },
      'west-lever': {
        cell: [0, 1],
        props: [
          ...at(PROPS.candle, [5, 1], [10, 1]),
          ...at(PROPS.pot, [2, 3], [13, 3]),
        ],
        levers: { 'sand-west': [7, 5] },
        chests: [{ at: [12, 6], content: HEART }],
      },
      'well-room': {
        cell: [2, 2],
        water: [{ column: 1, row: 5, columns: 14, rows: 2 }],
        props: [...at(PROPS.candle, [5, 1], [10, 1]), ...at(PROPS.caveStone, [13, 11])],
        levers: { 'sand-east': [10, 3] },
        monsters: [{ kind: 'bat', tiles: [[5, 10], [12, 10]] }],
        coins: [[13, 10]],
      },
      'sand-hall': {
        cell: [1, 1],
        props: [
          ...at(PROPS.candle, [5, 1], [10, 1]),
          ...at(PROPS.caveIdol, [2, 3], [13, 3]),
        ],
        plates: { 'sand-hall': [12, 10] },
        blocks: [[5, 6]],
        monsters: [{ kind: 'scorpion', tiles: [[4, 10], [7, 10]] }],
      },
      'key-room': {
        cell: [2, 1],
        rock: [{ column: 6, row: 3, columns: 4, rows: 2 }],
        props: [...at(PROPS.candle, [3, 1], [12, 1]), ...at(PROPS.caveRocks, [2, 10])],
        monsters: [{ kind: 'stoneling', tiles: [[6, 9], [11, 7], [10, 11]] }],
        chests: [{ at: [13, 4], content: KEY }],
        coins: [[2, 4]],
      },
      'guard-room': {
        cell: [1, 0],
        props: [...at(PROPS.candle, [3, 1], [6, 1], [9, 1], [12, 1])],
        monsters: [
          { kind: 'scorpion', tiles: [[4, 5], [11, 5]] },
          { kind: 'stoneling', tiles: [[6, 4], [9, 4], [8, 6]] },
        ],
      },
      'sand-treasure': {
        cell: [2, 0],
        props: [
          ...at(PROPS.candle, [5, 1], [10, 1]),
          ...at(PROPS.caveIdol, [4, 3], [11, 3]),
        ],
        chests: [
          { at: [6, 4], content: coins(25) },
          { at: [9, 4], content: HEART },
        ],
        coins: [[5, 9], [6, 10], [7, 9], [8, 10], [9, 9], [10, 10]],
      },
    },
    links: [
      { from: 'sand-temple', to: 'scorpion-room' },
      { from: 'sand-temple', to: 'well-room' },
      { from: 'scorpion-room', to: 'west-lever', lock: 'monsters' },
      { from: 'sand-temple', to: 'sand-hall', lock: ['sand-west', 'sand-east'] },
      { from: 'sand-hall', to: 'key-room', lock: ['sand-hall'] },
      { from: 'sand-hall', to: 'guard-room', lock: 'key' },
      { from: 'guard-room', to: 'sand-treasure', lock: 'monsters' },
    ],
    exits: ['sand-temple'],
  }),
} as const satisfies Record<string, Interior>;
