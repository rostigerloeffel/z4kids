import { PROPS } from '../tilesets/armm1998/props';
import { at } from './assemble';
import { laid } from './interiors';
import { dungeon } from './rooms';

const coins = (amount: number) => ({ kind: 'coins', amount }) as const;

/**
 * The castle is the first place of the game and the last one. At the feast only hall, kitchen and cellar
 * are open. Later one comes back through the gatehouse, wakes the knight, gets the mirror shield and
 * climbs to the witch. The idea of this dungeon: the mirror turns light and throws spells back.
 */
export const CASTLE = dungeon({
  sheet: 'castle',
  rooms: {
    // The great hall with its blue carpet, laid for the feast.
    'castle-hall': {
      cell: [1, 2],
      plan: `
        ################
        ##wwwwwwwwwwww##
        ##wwwwwwwwwwww##
        ##............##
        ##....,,,,....##
        #w....,,,,....w#
        #w....,,,,....w#
        #.....,,,,.....#
        #.....,,,,.....#
        #.....,,,,.....#
        #.....,,,,.....#
        ##....,,,,....##
        ####..,,,,..####
        ################`,
      props: [
        ...at(PROPS.bannerBlue, [5, 1], [10, 1]),
        ...at(PROPS.candle, [3, 1], [12, 1]),
        ...laid(PROPS.laidTable, [2, 4], [[PROPS.meal, 0, 1], [PROPS.jugs, 1, 0], [PROPS.plate, 2, 1]]),
        ...laid(PROPS.laidTable, [10, 4], [[PROPS.plate, 0, 1], [PROPS.blueFlower, 1, 0], [PROPS.meal, 2, 1]]),
        ...at(PROPS.flowerPot, [5, 3], [10, 3]),
      ],
      figures: [
        { person: 'lina', facing: 'right', column: 6, row: 7, stays: true },
        { person: 'theo', facing: 'down', column: 8, row: 4, stays: true },
        { person: 'runa', facing: 'down', column: 12, row: 7, stays: true },
        { person: 'mina', facing: 'right', column: 4, row: 9 },
        { person: 'witch', facing: 'left', column: 10, row: 7, stays: true },
      ],
      // The light crosses the hall. Turned up at its end, it opens the way to the throne.
      beams: [{ at: [2, 10], direction: 'right' }],
      crystals: { 'hall-light': [13, 3] },
    },
    // Long stove wall, in front of it everything for the feast.
    'castle-kitchen': {
      cell: [0, 2],
      plan: `
        ################
        #wwwwwwwww######
        #wwwwwwwww######
        #.........######
        #.........wwwww#
        #.........wwwww#
        #..............#
        #..............#
        #..............#
        #..............#
        #.........######
        #.........######
        ######....######
        ################`,
      props: [
        ...at(PROPS.warmFireplace, [2, 1], [6, 1]),
        ...at(PROPS.cupboard, [12, 4]),
        ...laid(PROPS.table, [3, 6], [[PROPS.meal, 0, 0], [PROPS.jugs, 1, 1], [PROPS.plate, 2, 0]]),
        ...at(PROPS.barrels, [1, 10]),
        ...at(PROPS.sack, [4, 11], [1, 5]),
        ...at(PROPS.pot, [9, 3], [14, 9], [13, 9]),
      ],
      figures: [{ person: 'pelle', facing: 'down', column: 8, row: 5 }],
    },
    // The cellar between barrels: the best hiding place. At its end an old passage leads outside.
    'castle-cellar': {
      cell: [0, 3],
      plan: `
        ################
        #####wwwwww#####
        #####wwwwww#####
        #####......#####
        #wwww......wwww#
        #wwww......wwww#
        #..............#
        #..............#
        #..............#
        #..............#
        #######..#######
        #######..#######
        #######..#######
        ################`,
      props: [
        ...at(PROPS.candle, [5, 1], [10, 1]),
        ...at(PROPS.barrels, [1, 6], [12, 6]),
        ...at(PROPS.crates, [3, 6], [1, 8]),
        ...at(PROPS.sack, [13, 9], [12, 9]),
        ...at(PROPS.pot, [14, 9], [3, 9]),
      ],
      gates: [{ tiles: [[7, 10], [8, 10]], lock: { deed: 'funkel', until: 'mila' } }],
    },
    // Two guardrooms beside the way in.
    'castle-gatehouse': {
      cell: [1, 3],
      plan: `
        ################
        #wwww##ww##wwww#
        #wwww##ww##wwww#
        #....##..##....#
        #....##..##....#
        #....ww..ww....#
        #....ww..ww....#
        #....,,,,,,....#
        #....,,,,,,....#
        #....,,,,,,....#
        ####..,,,,..####
        ####..,,,,..####
        ####..,,,,..####
        ################`,
      props: [
        ...at(PROPS.bannerBlue, [5, 5], [10, 5]),
        ...at(PROPS.candle, [2, 1], [13, 1]),
        ...at(PROPS.crates, [1, 3]),
        ...at(PROPS.barrels, [13, 3]),
        ...at(PROPS.pot, [1, 9], [14, 9], [2, 9]),
      ],
      chests: [{ at: [3, 3], content: { kind: 'heart' } }],
    },
    // The mirror shield on show, high above the guardroom.
    'castle-armory': {
      cell: [2, 2],
      plan: `
        ################
        ###wwwwwwwwwwww#
        ###wwwwwwwwwwww#
        ###.^^^^^^^^...#
        #ww.^^^^^^^^...#
        #ww.mmmSSmmm...#
        #...mmmSSmmm...#
        #..............#
        #..............#
        #..............#
        #......#########
        #......#########
        ####...#########
        ################`,
      props: [
        ...at(PROPS.bannerRed, [6, 1], [9, 1]),
        ...at(PROPS.candle, [4, 1], [11, 1]),
        ...at(PROPS.crates, [13, 3]),
        ...at(PROPS.barrels, [13, 8]),
        ...at(PROPS.pot, [1, 11], [1, 10]),
      ],
      chests: [{ at: [7, 3], content: { kind: 'gear', gear: 'mirror' } }],
    },
    // Nobody sits here any more. Two stone kings watch the way to the tower, below them walk the stones of the witch.
    'castle-throne': {
      cell: [1, 1],
      plan: `
        ################
        #wwwwwwwwwwwwww#
        #wwwwwwwwwwwwww#
        #...^^^,,^^^...#
        #...^^^,,^^^...#
        #...mmm,,mmm...#
        #...mmm,,mmm...#
        #......,,......#
        #......,,......#
        #......,,......#
        #......,,......#
        ##.....,,.....##
        ####...,,...####
        ################`,
      props: [
        ...at(PROPS.bannerRed, [5, 1], [10, 1]),
        ...at(PROPS.candle, [2, 1], [13, 1]),
        ...at(PROPS.caveIdol, [5, 3], [10, 3]),
      ],
      monsters: [{ kind: 'stoneling', tiles: [[5, 8], [10, 8], [7, 11]] }],
      beams: [{ at: [1, 10], direction: 'right' }],
      crystals: { 'throne-light': [3, 3] },
    },
    // Round chamber with the treasure of the king.
    'castle-treasury': {
      cell: [2, 1],
      plan: `
        ################
        ######wwww######
        ######wwww######
        ######....######
        ####ww....ww####
        #wwwww....ww####
        #www........####
        #...,,,,,,..####
        #...,,,,,,..####
        ####........####
        ####........####
        ######....######
        ################
        ################`,
      props: [
        ...at(PROPS.candle, [6, 1], [9, 1]),
        ...at(PROPS.pillar, [4, 6], [11, 9]),
        ...at(PROPS.urn, [6, 11], [9, 11]),
      ],
      chests: [
        { at: [7, 3], content: coins(50) },
        { at: [8, 3], content: coins(50) },
      ],
    },
    // The round room on top of the tower, night all around. Here the witch waits.
    'castle-tower': {
      cell: [1, 0],
      plan: `
        ################
        #####wwwwww#####
        #####wwwwww#####
        ###ww......ww###
        ###ww......ww###
        ##w...,,,,...w##
        ##w...,,,,...w##
        ##....,,,,....##
        ##....,,,,....##
        ##............##
        ###..........###
        ####........####
        #####......#####
        ################`,
      props: [
        ...at(PROPS.candle, [6, 1], [9, 1]),
        ...at(PROPS.crystalPinkSmall, [3, 5], [12, 5], [2, 7], [2, 8], [2, 9], [13, 7], [13, 8], [13, 9]),
      ],
      monsters: [{ kind: 'witch', tiles: [[7, 5]], deed: 'witch' }],
      figures: [{ person: 'statue', facing: 'down', column: 7, row: 5, stays: true }],
    },
  },
  links: [
    { from: 'castle-gatehouse', to: 'castle-hall', lock: { deed: 'mila' } },
    { from: 'castle-hall', to: 'castle-kitchen' },
    { from: 'castle-kitchen', to: 'castle-cellar', lock: { deed: 'hide' } },
    { from: 'castle-hall', to: 'castle-armory', lock: { deed: 'knight' } },
    { from: 'castle-hall', to: 'castle-throne', lock: ['hall-light'] },
    { from: 'castle-throne', to: 'castle-treasury', lock: ['throne-light'] },
    { from: 'castle-throne', to: 'castle-tower', lock: 'monsters' },
  ],
  exits: ['castle-gatehouse', 'castle-cellar'],
});
