import { carpet, PROPS } from '../tilesets/armm1998/props';
import { at } from './assemble';
import { laid } from './interiors';
import { dungeon } from './rooms';

const coins = (amount: number) => ({ kind: 'coins', amount }) as const;

/**
 * The castle is the first place of the game and the last one. At the feast only hall, kitchen and cellar
 * are open. Later one comes back through the gatehouse, wakes the knight, gets the mirror shield and
 * climbs to the witch. The idea of this dungeon: the mirror turns light and throws spells back.
 * People live on the ground floor, so its rooms use the sheet `hall`. Cellar and tower stay dark.
 * The cellar lies right below the great hall, its store below the kitchen, the room of the witch on top of the throne room.
 */
export const CASTLE = dungeon({
  sheet: 'castle',
  rooms: {
    // The great hall with its red carpet, laid for the feast.
    'castle-hall': {
      sheet: 'hall',
      cell: [1, 1],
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
        #..............#
        #..............#
        ##............##
        ####........####
        ################`,
      props: [
        ...at(carpet(4, 9), [6, 4]),
        ...at(PROPS.bannerBlue, [5, 1], [10, 1]),
        ...at(PROPS.candle, [3, 1], [12, 1]),
        ...laid(PROPS.laidTable, [2, 4], [[PROPS.meal, 0, 1], [PROPS.jugs, 1, 0], [PROPS.plate, 2, 1]]),
        ...laid(PROPS.laidTable, [10, 4], [[PROPS.plate, 0, 1], [PROPS.blueFlower, 1, 0], [PROPS.meal, 2, 1]]),
        ...at(PROPS.pot, [5, 3], [10, 3]),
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
    // Long stove wall, in front of it everything for the feast. Stairs lead down to the store.
    'castle-kitchen': {
      sheet: 'hall',
      cell: [0, 1],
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
        ...at(PROPS.hangingPans, [4, 1]),
        ...at(PROPS.window, [10, 4]),
        ...at(PROPS.shelfFood, [12, 4]),
        ...laid(PROPS.table, [3, 6], [[PROPS.cake, 0, 0], [PROPS.bread, 1, 0], [PROPS.plate, 2, 0], [PROPS.cheese, 0, 1], [PROPS.jugs, 1, 1], [PROPS.fruitBowl, 2, 1]]),
        ...at(PROPS.barrels, [1, 10]),
        ...at(PROPS.sack, [4, 11], [1, 5]),
        ...at(PROPS.pot, [1, 3], [14, 9], [13, 9]),
      ],
      figures: [{ person: 'pelle', facing: 'down', column: 7, row: 5 }],
    },
    // The store right below the kitchen. At its end an old passage leads outside.
    'castle-store': {
      cell: [0, 1],
      storey: -1,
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
        ...at(PROPS.crate, [3, 7], [1, 8], [2, 8], [1, 9], [12, 8]),
        ...at(PROPS.sack, [13, 9], [12, 9]),
        ...at(PROPS.pot, [14, 9], [3, 9]),
      ],
      gates: [{ tiles: [[7, 10], [8, 10]], lock: { deed: 'funkel', until: 'mila' } }],
    },
    // Right below the tables of the feast: thick pillars carry the hall. Between the barrels is the best hiding place.
    'castle-cellar': {
      cell: [1, 1],
      storey: -1,
      plan: `
        ################
        ##wwwwwwwwwwww##
        ##wwwwwwwwwwww##
        ##............##
        ##............##
        #w..##....##..w#
        #w..##....##..w#
        #...ww....ww...#
        #...ww....ww...#
        #..............#
        #..............#
        ##..##....##..##
        ##..##....##..##
        ################`,
      props: [
        ...at(PROPS.candle, [5, 7], [10, 7]),
        ...at(PROPS.barrels, [6, 3], [8, 3], [12, 3]),
        ...at(PROPS.crate, [2, 3], [3, 3], [2, 4], [13, 9], [13, 10], [12, 10]),
        ...at(PROPS.sack, [4, 3], [9, 12]),
        ...at(PROPS.pot, [6, 12], [13, 12]),
      ],
      chests: [{ at: [2, 12], content: coins(5) }],
    },
    // Two guardrooms beside the way in.
    'castle-gatehouse': {
      sheet: 'hall',
      cell: [1, 2],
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
        ...at(PROPS.crate, [1, 3], [1, 4]),
        ...at(PROPS.barrels, [13, 3]),
        ...at(PROPS.pot, [1, 9], [14, 9], [2, 9]),
      ],
      chests: [{ at: [3, 3], content: { kind: 'heart' } }],
    },
    // The mirror shield on show on a stage.
    'castle-armory': {
      sheet: 'hall',
      cell: [2, 1],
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
        ...at(PROPS.crate, [13, 3], [14, 3], [14, 4]),
        ...at(PROPS.barrels, [13, 8]),
        ...at(PROPS.pot, [1, 11], [1, 10]),
      ],
      chests: [{ at: [7, 3], content: { kind: 'gear', gear: 'mirror' } }],
    },
    // Nobody sits here any more. Two stone kings watch the way to the tower, below them walk the stones of the witch.
    'castle-throne': {
      sheet: 'hall',
      cell: [1, 0],
      plan: `
        ################
        #wwwwwwwwwwwwww#
        #wwwwwwwwwwwwww#
        #...^^^..^^^...#
        #...^^^..^^^...#
        #...mmm..mmm...#
        #...mmm..mmm...#
        #..............#
        #..............#
        #..............#
        #..............#
        ##............##
        ####........####
        ################`,
      props: [
        ...at(carpet(2, 10), [7, 3]),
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
      sheet: 'hall',
      cell: [2, 0],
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
    // The round room on top of the throne room, night all around. Here the witch waits, far from the stairs.
    'castle-tower': {
      cell: [1, 0],
      storey: 1,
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
      // Her statue stands in the middle, so the heart lies in front of it.
      monsters: [{ kind: 'witch', tiles: [[7.5, 8]], deed: 'witch', spoils: { heart: [7.5, 10.5], portal: [11, 9.5] } }],
      figures: [{ person: 'statue', facing: 'up', column: 7, row: 8, stays: true }],
    },
  },
  links: [
    { from: 'castle-gatehouse', to: 'castle-hall', lock: { deed: 'mila' } },
    { from: 'castle-hall', to: 'castle-kitchen' },
    { from: 'castle-kitchen', to: 'castle-store', stairs: [8, 2], lock: { deed: 'hide' } },
    { from: 'castle-store', to: 'castle-cellar' },
    { from: 'castle-hall', to: 'castle-armory', lock: { deed: 'knight' } },
    { from: 'castle-hall', to: 'castle-throne', lock: ['hall-light'] },
    { from: 'castle-throne', to: 'castle-treasury', lock: ['throne-light'] },
    { from: 'castle-throne', to: 'castle-tower', stairs: [7, 2], lock: 'monsters' },
  ],
  exits: ['castle-gatehouse', 'castle-store'],
});
