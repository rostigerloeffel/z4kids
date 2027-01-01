// Draws what fills the houses: filled shelves and counters, carpets, things on walls, floors and tables.
//   node scripts/draw-furniture.mjs
// Wood and carpets are pixels of `interior.png`, everything else uses its colors.
import { readFileSync, writeFileSync } from 'node:fs';
import { decodePng, encodePng } from './png.mjs';

const TILE = 16;
const COLUMNS = 16;
const ROWS = 14;

/** Colors of `interior.png`, below them a few stronger ones for food and cloth. */
const INKS = {
  A: '885040', B: 'a87848', C: '603038', M: '302c34',
  E: '4586c8', F: '396fa6', G: 'cdc381', H: 'aaa26b', I: '786860', J: '63564f',
  K: 'c7d1db', L: 'a5adb6', N: 'ebedef', O: 'a3afbc', P: '79584f', Q: '563a3f', R: '94785c', S: 'a89080',
  T: '799979', U: '85a785', V: '2b7d3c', W: '29973b', X: '2eca35',
  1: 'dc6050', 2: 'b04040', 3: '702c38', 4: 'f4d468', 5: 'cc9434', 6: '8c5428', 7: 'e0ac64', 8: 'b87840',
  9: 'b090c8', 0: '7c60a0', f: 'f0a04c', g: 'c06c30', y: 'fcf0b0',
  // Crates of `overworld.png`, from light to dark
  a: 'bc9a78', b: 'a08366', c: '88635a', d: '68464d', e: '492d3b',
  // Flames of `interior.png`, from the edge to the core
  j: 'a97a1e', z: 'f8b838', h: 'f8f880', i: 'ffffff',
};
const SHADOW = [0x20, 0x17, 0x29, 0x51];

const interior = decodePng(readFileSync('src/content/tilesets/armm1998/interior.png'));
const sheet = { width: COLUMNS * TILE, height: ROWS * TILE, data: new Uint8Array(COLUMNS * ROWS * TILE * TILE * 4) };

const hexOf = ({ data, width }, x, y) => [...data.subarray((y * width + x) * 4, (y * width + x) * 4 + 3)].map((value) => value.toString(16).padStart(2, '0')).join('');
function put(x, y, ink) {
  const color = ink === 'D' ? SHADOW : [0, 2, 4].map((from) => parseInt(INKS[ink].slice(from, from + 2), 16)).concat(255);
  sheet.data.set(color, (y * sheet.width + x) * 4);
}
/** Pixels of a picture as text, a dot leaves the ground as it is. */
function stamp(picture, left, top) {
  picture.forEach((line, y) => {
    [...line].forEach((ink, x) => {
      if (ink !== '.') put(left + x, top + y, ink);
    });
  });
}
/** Copies a section of the original, `recolor` replaces colors. */
function copy([column, row], columns, rows, [toColumn, toRow], recolor = {}) {
  for (let y = 0; y < rows * TILE; y++) {
    for (let x = 0; x < columns * TILE; x++) {
      const at = ((row * TILE + y) * interior.width + column * TILE + x) * 4;
      if (!interior.data[at + 3]) continue;
      const ink = recolor[hexOf(interior, column * TILE + x, row * TILE + y)];
      if (ink) put(toColumn * TILE + x, toRow * TILE + y, ink);
      else sheet.data.set(interior.data.subarray(at, at + 4), ((toRow * TILE + y) * sheet.width + toColumn * TILE + x) * 4);
    }
  }
}

/** Small enough for a board: at most six rows, in the lowest compartments four. */
const roll = (light, dark) => [`.${light}${light}.`, `${light}${dark}${light}${dark}`, `${light}${light}${dark}${dark}`, `.${dark}${dark}.`];
const jar = (light, dark) => ['RSSR', `${light}N${light}${dark}`, `${light}${light}${light}${dark}`, `${light}${light}${dark}${dark}`];
const bottle = (light, dark) => ['.R.', `.${light}.`, `${light}N${dark}`, `${light}${light}${dark}`, `${light}${dark}${dark}`];
const pile = (...inks) => inks.map((ink) => ink.repeat(6));
const spool = (light, dark) => ['GGG', `${light}${light}${dark}`, `${light}${light}${dark}`, 'HHH'];
const sack = (light, dark) => [`.${light}${light}${light}.`, `G${light}${dark}${light}H`, 'GGHGH', 'GGGHH'];
const GOODS = {
  jam: jar('1', '2'), honey: jar('4', '5'), pickles: jar('X', 'V'), plums: jar('9', '0'),
  wine: bottle('2', '3'), oil: bottle('4', '5'), water: bottle('E', 'F'), potion: bottle('X', 'V'), juice: bottle('9', '0'),
  bread: ['.777.', '7y778', '88888'],
  loaves: ['..777..', '.7y778.', '7778777', '8888888'],
  cheese: ['...44', '.4454', '44444', '55555'],
  apples: ['..1W.', '.1121', '12112', '22122'],
  plates: ['.NNN.', 'NKOKN', 'NOOOK', 'NKOKK', '.KKK.'],
  bowls: ['NNNNN', '.KKK.', 'NNNNN', 'KNNNK', '.KKK.'],
  cups: ['NNK.NNK', 'NNNKNNN', 'KKK.KKK'],
  jug: ['.RR.', '.PP.', 'RRRP', 'RSRP', 'PPPQ'],
  vase: ['.EE.', '..F.', 'EEEF', 'ENEF', '.FF.'],
  urn: ['111', '.2.', '121', '444', '122'],
  box: ['RSSSR', 'SRRRP', 'SRRRP', 'PPPPQ'],
  red: roll('1', '2'), blue: roll('E', 'F'), green: roll('X', 'V'), yellow: roll('4', '5'), purple: roll('9', '0'), white: roll('N', 'O'),
  linen: pile('N', 'K', 'E', 'F'), wool: pile('1', '2', '4', '5'), silk: pile('9', '0', 'X', 'V'),
  redSpool: spool('1', '2'), blueSpool: spool('E', 'F'), yellowSpool: spool('4', '5'), greenSpool: spool('X', 'V'),
  saffron: sack('4', '5'), pepper: sack('1', '2'), mint: sack('X', 'V'), flour: sack('N', 'K'),
  lamp: ['...5..', '4.44.5', '444455', '.4555.'],
  herbs: ['X.W.X', 'WXWVW', '.WVV.', '..R..', '..P..'],
  flowers: ['1.4.9', 'V1V4V', '.VVV.', '.RRP.', '.RPP.'],
  mushrooms: ['.11.1.', '1N1121', '.GG.G.', '.GH.H.'],
  mortar: ['....R', 'KKKR.', 'KOOOL', '.OOL.', 'KOOOL'],
  book: ['EFGH', 'NLNL', 'EFGH', 'EFGH', 'EFGH'],
  books: ['EF.GH', 'KL.KL', 'EFIGH', 'EFJGH', 'EFJGH'],
};
/** Lower edge and the left and right end of the three compartments of a board. */
const COMPARTMENTS = [[3, 14], [17, 30], [33, 44]];
const SHELF_BOARDS = [23, 31, 37];
const COUNTER_BOARDS = [27];

/** Spreads the things of every compartment over its width. */
function fill([column, row], boards, goods) {
  goods.forEach((compartments, board) => {
    compartments.forEach((names, index) => {
      const [first, last] = COMPARTMENTS[index];
      const things = names.map((name) => GOODS[name]);
      const width = things.reduce((sum, thing) => sum + thing[0].length, 0);
      const room = last - first + 1 - width;
      if (room < 0) throw new Error(`Too much on board ${String(board)}: ${names.join(', ')}`);
      let x = first + Math.ceil(room / (things.length + 1));
      things.forEach((thing) => {
        stamp(thing, column * TILE + x, row * TILE + boards[board] - thing.length + 1);
        x += thing[0].length + Math.floor(room / (things.length + 1));
      });
    });
  });
}

/** Stands on top of a shelf or on the floor. */
const BASKET = [
  '..QPPPPPPQ..',
  '.PRSRSRSRPQ.',
  'QRQMMMMMQRPQ',
  'QPRSRSRSRPQQ',
  '.QRPRPRPRPQ.',
  '.QPRPRPRPQQ.',
  '..QQQQQQQQD.',
  '...DDDDDDD..',
];
const withLid = (inks) => [...inks, ...BASKET.slice(3)];
const APPLE_BASKET = withLid(['...1W..1W...', '.Q11211121Q.', 'Q1N1221N112Q']);
const BREAD_BASKET = withLid(['...77..777..', '.Q7y877y78Q.', 'Q7788777887Q']);
const WOOL_BASKET = withLid(['...11..EE...', '.Q121144EFQ.', 'Q12214554EFQ']);
const CRATE = ['QRRRRRRRRRQ.', 'QSSSSSSSSRQ.', 'QQQQQQQQQQQ.', 'QRPRRPRRPRQ.', 'QRPRRPRRPRQ.', 'QPPPPPPPPPQD', 'QQQQQQQQQQQD', '..DDDDDDDDD.'];
const AMPHORA = ['..QQQQ..', '..QSRQ..', '.Q.RP.Q.', '.QRSRPQ.', 'QRSRRRPQ', 'Q111222Q', 'QRSRRRPQ', '.QRRRPQ.', '..QPPQD.', '..QQQQD.'];
const BLUE_AMPHORA = AMPHORA.map((line) => line.replaceAll('R', 'E').replaceAll('S', 'K').replaceAll('P', 'F').replaceAll('1', 'N').replaceAll('2', 'K'));
const bolt = (light, dark) => ['.QQQQQQQQQQQQ.', `Q${light}${dark}${light.repeat(10)}Q`, `Q${dark}N${light.repeat(9)}${dark}Q`, `Q${light}${dark}${dark.repeat(10)}Q`, '.QQQQQQQQQQQQD'];
const PAN_OF_HERBS = ['...X.W..X...', '..XWXVWXWX..', '.WXVWXWVXWV.', '..VWVVWVVV..', '..QPPPPPPQ..', '..QRRRRRPQ..', '...QPPPPQD..', '....QQQQDD..'];

/** Filled shelf of three boards. `top` lies on it. */
function shelf(column, goods, top) {
  copy([0, 12], 3, 3, [column, 0]);
  fill([column, 0], SHELF_BOARDS, goods);
  top.forEach(([picture, x, y]) => stamp(picture, column * TILE + x, y));
}
shelf(0, [
  [['jam', 'jam'], ['honey', 'honey', 'pickles'], ['water', 'wine', 'oil']],
  [['box', 'book'], ['plates', 'plates'], ['jug', 'bowls']],
  [['apples', 'apples'], ['bread', 'bread'], ['box', 'flour']],
], [[CRATE, 3, 5], [AMPHORA, 19, 3], [APPLE_BASKET, 31, 5]]);
shelf(3, [
  [['bread', 'bread'], ['cheese', 'loaves'], ['jam', 'plums']],
  [['plates', 'bowls'], ['cups', 'jug'], ['oil', 'wine', 'juice']],
  [['flour', 'flour'], ['apples', 'honey'], ['cheese', 'cheese']],
], [[BREAD_BASKET, 4, 5], [AMPHORA, 21, 3], [CRATE, 32, 5]]);
shelf(6, [
  [['red', 'blue'], ['yellow', 'green', 'purple'], ['white', 'red']],
  [['linen'], ['wool', 'silk'], ['linen']],
  [['redSpool', 'blueSpool', 'yellowSpool'], ['greenSpool', 'redSpool', 'yellowSpool'], ['box', 'box']],
], [[bolt('1', '2'), 2, 9], [bolt('E', 'F'), 17, 9], [bolt('4', '5'), 9, 4], [WOOL_BASKET, 33, 5]]);
shelf(9, [
  [['urn', 'vase', 'urn'], ['lamp', 'vase'], ['water', 'oil', 'potion']],
  [['red', 'yellow'], ['saffron', 'pepper'], ['vase', 'jug']],
  [['pepper', 'mint'], ['lamp', 'lamp'], ['saffron', 'flour']],
], [[BLUE_AMPHORA, 4, 3], [bolt('9', '0'), 14, 8], [AMPHORA, 32, 3]]);
shelf(12, [
  [['potion', 'water', 'juice'], ['herbs', 'flowers'], ['pickles', 'honey']],
  [['herbs', 'herbs'], ['mortar', 'books'], ['potion', 'oil', 'wine']],
  [['mint', 'mint'], ['mushrooms', 'mushrooms'], ['saffron', 'box']],
], [[PAN_OF_HERBS, 3, 5], [BASKET, 18, 6], [PAN_OF_HERBS, 32, 5]]);

/** The bookshelf of the tileset with something on its lowest board, too. */
copy([3, 12], 3, 2, [4, 9]);
fill([4, 9], [22], [[['box', 'book'], ['books', 'jug'], ['book', 'box']]]);

/** The front of a counter shows what there is to buy. */
function counter(column, goods) {
  copy([10, 7], 3, 3, [column, 3]);
  fill([column, 3], COUNTER_BOARDS, [goods]);
}
counter(0, [['loaves'], ['apples', 'cheese'], ['bread']]);
counter(3, [['jam', 'honey'], ['plates', 'jug'], ['water', 'wine']]);

/** Carpets in other colors. */
const carpet = (edge, seam, light, ground, dots) => ({ cdc381: edge, aaa26b: seam, a89080: light, '94785c': light, '799979': ground, '85a785': dots });
copy([0, 7], 3, 3, [6, 3], carpet('4', '5', '5', '2', '1'));
copy([0, 7], 3, 3, [9, 3], carpet('G', 'H', 'S', 'F', 'E'));
copy([0, 7], 3, 3, [12, 3], carpet('4', '5', '5', '0', '9'));

/** Single tiles and small groups of them, `column` and `row` in the sheet. */
function thing(column, row, picture) {
  stamp(picture, column * TILE, row * TILE);
}

/** On tables. */
thing(0, 6, [
  '', '', '', '',
  '....8777777.....',
  '...877y77y778...',
  '..87777777777 8.'.replace(' ', ''),
  '..877777777788..',
  '..888888888888..',
  '.PRSSSSSSSSSRRP.',
  '.QPPPPPPPPPPPPQ.',
  '..DDDDDDDDDDDDD.',
]);
thing(1, 6, [
  '', '', '', '',
  '.......444......',
  '.....4444y45....',
  '...444y444445...',
  '..44444444445...',
  '..55455545555...',
  '..54555555455...',
  '.PRSSSSSSSSSRRP.',
  '.QPPPPPPPPPPPPQ.',
  '..DDDDDDDDDDDDD.',
]);
thing(2, 6, [
  '', '', '',
  '.....1W.X.......',
  '....1121XX4.....',
  '...1N12XNX445...',
  '..N112211X4455N.',
  '..KNNNNNNNNNNNK.',
  '...KKKOOOOKKKO..',
  '....KKKKKKKOO...',
  '.....OKKKKO.....',
  '....OOOOOOOOD...',
  '.....DDDDDDDD...',
]);
thing(3, 6, [
  '', '', '',
  '..GGGGGGGGGGGG..',
  '..GyGEEyyyy2yG..',
  '..GyEEEGyy2y2G..',
  '..GGEEyWWyy2yG..',
  '..GyyEyWVWyyyG..',
  '..Gyy2yyWyyGyG..',
  '..GyyyyyyyyyyG..',
  '..HHHHHHHHHHHH..',
  '...DDDDDDDDDDDD.',
]);
thing(4, 6, [
  '', '', '',
  '..11111111......',
  '..111111111.....',
  '..121111112.L..L',
  '..11111111..KL.K',
  '..1211111112.KKL',
  '..1111111111.LK.',
  '..22222222222E.E',
  '............EFEF',
  '............EF.E',
]);
thing(5, 6, [
  '', '',
  '.........RR.....',
  '........RPP.....',
  '.......RP.......',
  '...NKKKKKKKKO...',
  '...NKOMMMMOKO...',
  '....NKKKKKKO....',
  '....KKKKKKOO....',
  '.....KKKKOO.....',
  '......KOO.......',
  '.....KKKOOOD....',
  '......DDDDDD....',
]);
thing(6, 6, [
  '', '',
  '......NKK.......',
  '.......N........',
  '.....NNKKK......',
  '...NNNNNKKKK.K..',
  '.K.NEENEEKEKK.K.',
  '.KKNNNNNKKKK.K..',
  '..KNNNNNKKKKK...',
  '....NNNKKKK.....',
  '.....OOOOODD....',
  '......DDDDDD....',
]);
thing(7, 6, [
  '', '', '',
  '.......1........',
  '.....4N1N4......',
  '...NNNNNNNNNN...',
  '..NNN1NNN1NNNK..',
  '..1NNNNNNNNNK2..',
  '..121K2N12K221..',
  '..777777777788..',
  '..1112222222 22.'.replace(' ', ''),
  '..777777777788..',
  '.KNNNNNNNNNNNNK.',
  '..DDDDDDDDDDDDD.',
]);

/** On the floor. */
const CAT = [
  '', '', '', '',
  '....g...g.......',
  '...gfg.gfg......',
  '...gffgffggggg..',
  '...fffffffffffg.',
  '...fMfffMffffffg',
  '...ffN1Nffffgffg',
  '..gffNNNfffffgfg',
  '..gffffffffffgfg',
  '..gNNffffffffgfg',
  '...ggffffffggfgD',
  '....ggggggggggDD',
  '.....DDDDDDDDD..',
];
thing(8, 6, CAT);
// Breathing in, the back rises by a pixel.
thing(9, 6, ['', '', '', '', CAT[4], '...gfg.gfggggg..', '...gffgfffffffg.', ...CAT.slice(7)]);
thing(10, 6, ['', '', '', '', '', ...APPLE_BASKET.map((line) => `..${line}`)]);
thing(11, 6, ['', '', '', '', '', ...WOOL_BASKET.map((line) => `..${line}`)]);
thing(12, 6, ['', '', '', '', '', ...BREAD_BASKET.map((line) => `..${line}`)]);
thing(13, 6, [
  '', '', '',
  '...LKKKKKKKKL...',
  '..L.........OL..',
  '.LKKKKKKKKKKKOL.',
  '.LKEENEEEEEEFOL.',
  '.QLKKKKKKKKKOLQ.',
  '.QRSRRPRRRPRPPQ.',
  '..LLLLLLLLLLLL..',
  '..QRSRPRRRPRPQ..',
  '..QRSRPRRRPRPQ..',
  '..LLLLLLLLLLLL..',
  '...QPPPPPPPPQD..',
  '....DDDDDDDDDD..',
]);
thing(14, 6, [
  '', '', '', '',
  '..CCCCCCCCCCCC..',
  '.CBBBBBBBBBBBBC.',
  '.CBBAABBBBBBBBC.',
  '.CBBBBBBBAABBBC.',
  '.CAAAAAAAAAAAAC.',
  '..CCCCCCCCCCCC..',
  '..CAC......CACD.',
  '..CAC.DDDDDCACD.',
  '..CACDDDDDDCACD.',
  '..CCCDDDDDDCCCD.',
  '....DDDDDDDDDD..',
]);

/** Ends of logs, stacked against the wall. */
function logs(column, row) {
  const LOG = ['.QQQQ.', 'QRGGRQ', 'QGSRGQ', 'QGRSHQ', 'QRHHRQ', '.QQQQ.'];
  const [left, top] = [column * TILE, row * TILE];
  for (let x = 3; x < 31; x++) for (let y = 27; y < 31; y++) put(left + x, top + y, 'D');
  [[1, 22], [7, 22], [13, 22], [19, 22], [25, 22], [4, 17], [10, 17], [16, 17], [22, 17], [7, 12], [13, 12], [19, 12]].forEach(([x, y]) => stamp(LOG, left + x, top + y));
}
logs(0, 7);
/** Chest of drawers, two tiles wide. */
thing(2, 7, [
  '', '', '', '',
  '.CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC.',
  '.CBBBBBBBBBBBBBBBBBBBBBBBBBBBBC.',
  '.CBBBBAABBBBBBBBBBBBBBBBBAAABBC.',
  '.CBBBBBBBBBBBBBAABBBBBBBBBBBBBC.',
  '.CBBBBBBBBBBBBBBBBBBBBBBBBBBBBC.',
  '.CAAAAAAAAAAAAAAAAAAAAAAAAAAAAC.',
  '..CCCCCCCCCCCCCCCCCCCCCCCCCCCC..',
  '..CAAAAAAAAAAAACCAAAAAAAAAAAAC..',
  '..CABBBBBBBBBBACCABBBBBBBBBBACD.',
  '..CABBBBG5BBBBACCABBBBG5BBBBACD.',
  '..CAAAAAAAAAAAACCAAAAAAAAAAAACDD',
  '..CCCCCCCCCCCCCCCCCCCCCCCCCCCCDD',
  '..CAAAAAAAAAAAACCAAAAAAAAAAAACDD',
  '..CABBBBBBBBBBACCABBBBBBBBBBACDD',
  '..CABBBBG5BBBBACCABBBBG5BBBBACDD',
  '..CAAAAAAAAAAAACCAAAAAAAAAAAACDD',
  '..CCCCCCCCCCCCCCCCCCCCCCCCCCCCDD',
  '..CACDDDDDDDDDDDDDDDDDDDDDDCACDD',
  '..CCCDDDDDDDDDDDDDDDDDDDDDDCCCDD',
  '...DDDDDDDDDDDDDDDDDDDDDDDDDDDD.',
  '.....DDDDDDDDDDDDDDDDDDDDDDDDD..',
]);
/** Dress form, one tile wide and two high. */
thing(4, 7, [
  '',
  '......QQQQ......',
  '......QRPQ......',
  '.....QQSRQQ.....',
  '...QQEENKEEQQ...',
  '..QEEEENKEEFFQ..',
  '..QEKEENKEEFFQ..',
  '..QEEEENKEFFFQ..',
  '...QEEENKEFFQ...',
  '...QQEENKFFQQ...',
  '....Q444455Q....',
  '...QEEENKEFFQ...',
  '..QEEEENKEEFFQ..',
  '..QEEEENKEEFFQ..',
  '.QEEEEENKEEFFFQ.',
  '.QEEFEENKEFEFFQ.',
  '.QEEFEENKEFEFFQ.',
  '.QQQQQQQQQQQQQQ.',
  '......QRPQ......',
  '......QRPQ......',
  '......QRPQ......',
  '......QRPQD.....',
  '....QQQRPQQQD...',
  '...QRRQQQQRPQD..',
  '...QQQDDDDQQQD..',
  '....DDDDDDDDD...',
]);
/** Bolts of cloth standing in a basket. */
thing(5, 7, [
  '', '', '',
  '.....QQQ.QQQ....',
  '....Q1N2Q4N5Q...',
  '.QQQQ121Q454Q...',
  'QENFQ112Q445QQQ.',
  'QEFEQ112Q445Q9NQ',
  'QEEFQ112Q445Q90Q',
  'QEEFQ112Q445Q90Q',
  'QEEFQ112Q445Q90Q',
  'QEEFQ112Q445Q90Q',
  'QEEFQ112Q445Q90Q',
  'QEEFQ112Q445Q90Q',
  'QQQQQQQQQQQQQQQQ',
  'QRSRSRSRSRSRSRPQ',
  'QPRPRPRPRPRPRPQQ',
  '.QRSRSRSRSRSRPQ.',
  '.QPRPRPRPRPRPQQ.',
  '.QRSRSRSRSRSRPQD',
  '..QPRPRPRPRPQQDD',
  '..QQQQQQQQQQQQD.',
  '...DDDDDDDDDDD..',
]);
/** Grandfather clock. */
thing(6, 7, [
  '.....CCCCCC.....',
  '...CCBBBBBBCC...',
  '..CBBAAAAAABBC..',
  '..CBAyyNyyyABC..',
  '..CByyyMyyyyBC..',
  '..CBNyyMMMyNBC..',
  '..CByyyyyyyyBC..',
  '..CBAyyNyyyABC..',
  '..CBBAAAAAABBC..',
  '..CCCCCCCCCCCC..',
  '...CBAAAAAABC...',
  '...CBCCCCCCBC...',
  '...CBCC5CCCBC...',
  '...CBCC5CCCBC...',
  '...CBCC5CCCBC...',
  '...CBCC5CCCBCD..',
  '...CBC4455CBCD..',
  '...CBC4555CBCD..',
  '...CBCCCCCCBCD..',
  '...CBAAAAAABCD..',
  '..CCCCCCCCCCCCD.',
  '..CBBBBBBBBBBCD.',
  '..CAAAAAAAAAACD.',
  '..CCCCCCCCCCCCD.',
  '...DDDDDDDDDDDD.',
]);
/** Fishing rods and a landing net lean against the wall. */
thing(7, 7, [
  '..........Q.....',
  '..Q......QLKKL..',
  '..RL.....L.L.LL.',
  '..R.L...L.L.L.LL',
  '..R..L..LL.L.L.L',
  '..RQ..L.L.L.L.LL',
  '...R..L.LL.L.LL.',
  '...R...L.LLLLL..',
  '...R...L..QRQ...',
  '...RQ...L.QRQ...',
  '....R...LQRQ....',
  '....R...EQRQ....',
  '....R...2QRQ....',
  '....RQ..QRQ.....',
  '.....R..QRQ.....',
  '.....R..QRQ.....',
  '.....R.QRQ......',
  '.....RQQRQ......',
  '......RQRQ......',
  '......PRQ.......',
  '......PRQD......',
  '......QQDDD.....',
  '.......DDD......',
]);
/** Broom. */
thing(8, 7, [
  '', '',
  '..........QQ....',
  '.........QRPQ...',
  '.........QRPQ...',
  '.........QRQ....',
  '........QRPQ....',
  '........QRPQ....',
  '........QRQ.....',
  '.......QRPQ.....',
  '.......QRPQ.....',
  '.......QRQ......',
  '......QRPQ......',
  '......QRPQ......',
  '.....QQRQQ......',
  '.....Q222Q......',
  '....QGGHGHQ.....',
  '....QGHGGHQ.....',
  '...QGGHGHGHQ....',
  '...QGHGGHGHQ....',
  '..QGGHGHGGHHQ...',
  '..QGHGGHGHGHQD..',
  '..Q.Q.Q.Q.QQDD..',
  '...DDDDDDDDDD...',
]);
/** Skis and poles for the snow. */
thing(9, 7, [
  '', '',
  '...QQ....QQ.....',
  '..Q1Q...Q1Q.....',
  '..Q12Q..Q12Q....',
  '...Q12Q..Q12Q...',
  '...Q12Q..Q12Q...',
  '...QN2Q..QN2Q...',
  '...Q12Q..Q12Q.Q.',
  '.Q.Q12Q..Q12Q.R.',
  '.R.Q12Q..Q12Q.R.',
  '.R.Q12Q..Q12Q.R.',
  '.R.QMMQ..QMMQ.R.',
  '.R.QMMQ..QMMQ.R.',
  '.R.Q12Q..Q12Q.R.',
  '.R.Q12Q..Q12Q.R.',
  '.R.QN2Q..QN2Q.R.',
  '.R.Q12Q..Q12Q.R.',
  'LLLQ12Q..Q12QLLL',
  '.R.Q12Q..Q12QDR.',
  '.Q.QQQQDDQQQQDQ.',
  '...DDDDDDDDDDD..',
]);

/** On walls, two tiles wide and one high. */
thing(10, 7, [
  '.QQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ.',
  '.PRRRRRRRRRRRRRRRRRRRRRRRRRRRRP.',
  '.QQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ.',
  '....Q......Q.......Q......Q.....',
  '....P......P.......P......P.....',
  '...WVW....1V1.....HGH....WXW....',
  '..WXVWW..1V2V1...GHGHG..WXWVW...',
  '..XWVXW..V2V1V...HGHGH..XWXVW...',
  '..WXVWV..21V12...GHGHG..WXWVV...',
  '..WWVXW..1V2V1...HGHGH..XWXVW...',
  '...XVW....1V2.....GHG....WXW....',
  '...WV......1......HG......WV....',
  '....V..............H......V.....',
]);
thing(12, 7, [
  '.QQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ.',
  '.PRRRRRRRRRRRRRRRRRRRRRRRRRRRRP.',
  '.QQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ.',
  '....L........L........L.........',
  '....M........M........L...L.....',
  '....M........M........L...L.....',
  '....M........M........L...L.....',
  '...MMMM.....5665......L..LKL....',
  '..MIIIJM...577775....LKL.LKL....',
  '.MIJJJJJM.57755886..LKKOLLKO....',
  '.MIJJJJJM.57555886..LKOO.LOO....',
  '.MJJJJJJM..558866....LOL........',
  '..MJJJJM....6666.....LL.........',
  '...MMMM.........................',
]);
thing(14, 7, [
  '.QQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ.',
  '.PRRRRRRRRRRRRRRRRRRRRRRRRRRRRP.',
  '.QQQQQQQQQQQQQQQQQQQQQQQQQQQQQQ.',
  '.....55........55......55.......',
  '....3223......QGGQ.....E5.......',
  '...321223....QGGHHQ...QEFQ......',
  '...321223...QGGGHHHQ..EKEF......',
  '..32112223..QQQQQQQQ..EFEF......',
  '..32122223.............EKEF.....',
  '..32122233............EFEFF.....',
  '..32122223............EKEKF.....',
  '..32112233............EF.EF.....',
  '..32122223............NK.NK.....',
  '..3212223.......................',
  '..3333333.......................',
]);
/** Shelf for a few pots, hangs on the wall. */
thing(10, 8, [
  '', '', '',
  '...111.....NNNN......RR....X....',
  '...RRRR....NKKO.....RPPR..XWX...',
  '...1N12...KNKKO.....RSRP.XWVWX..',
  '...1112...KNKKO....RSRRPP.WVW...',
  '...1122....NKOO....RRRPPP.RRP...',
  '...1222....KOO......PPPP..RPP...',
  '.CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC.',
  '.CBBBBBBBBBBBBBBBBBBBBBBBBBBBBC.',
  '.CAAAAAAAAAAAAAAAAAAAAAAAAAAAAC.',
  '.CCCCCCCCCCCCCCCCCCCCCCCCCCCCCC.',
  '....CAC..................CAC....',
  '....CC....................CC....',
]);
/** A proud catch. */
thing(12, 8, [
  '', '',
  '...CCCCCCCCCCCCCCCCCCCCCCCCCC...',
  '..CBBBBBBBBBBBBBBBBBBBBBBBBBBC..',
  '..CBBBBBBBBBFFFBBBBBBBBBBBBBBC..',
  '..CBBBBFFFFFEEEFFFFBBBBBBFFBBC..',
  '..CBBFEEEEEEEEEEEEEFFBBFEEFBBC..',
  '..CBFEMEEFEEKEEKEEEEEFFEEFBBBC..',
  '..CBFEEEEFEEEKEEKEEEEEEEFBBBBC..',
  '..CBFNNEEFNEEEEEEEENFFFEEFBBBC..',
  '..CBBFNNNNNNNNNNNFFBBBBFEEFBBC..',
  '..CBBBFFFFFNNFFFFBBBBBBBFFBBBC..',
  '..CABBBBBBBFFBBBBBBBBBBBBBBBAC..',
  '..CAAAAAAAAAAAAAAAAAAAAAAAAAAC..',
  '...CCCCCCCCCCCCCCCCCCCCCCCCCC...',
]);
/** Saw for two. */
thing(14, 8, [
  '', '', '',
  '..QQ........................QQ..',
  '.QRPQ......................QRPQ.',
  '.QRPQLLLLLLLLLLLLLLLLLLLLLLQRPQ.',
  '.QRPQKKNKKKKKKNNKKKKKKKNKKKQRPQ.',
  '.QRPQKKKKKKKKKKKKKKKKKKKKKKQRPQ.',
  '..QQ.KKKKKKKKKKKKKKKKKKKKKK.QQ..',
  '.....OKKOKKKOKKKOKKKOKKKOKK.....',
  '......OO.OO.OO.OO.OO.OO.OO......',
]);
/** Doormat, two tiles wide, with a red seam. */
for (let y = 3; y < 15; y++) {
  for (let x = 1; x < 31; x++) {
    const isFringe = x === 1 || x === 30 || y === 3 || y === 14;
    if (isFringe && (x + y) % 2 === 0) continue;
    const isSeam = (x === 5 || x === 26) && y > 5 && y < 12 || (y === 6 || y === 11) && x > 4 && x < 27;
    const isDot = (x + y) % 4 === 0 && (x - y) % 4 === 0;
    put(x, 9 * TILE + y, isSeam ? '2' : isFringe || isDot || y === 4 || y === 13 ? 'H' : 'G');
  }
}
/** Spinning wheel, two tiles wide and high. */
thing(2, 9, [
  '', '',
  '............QQQQQQQ.............',
  '..........QQBBBBBBBQQ...........',
  '.........QBBAAQAAABBBQ..........',
  '...1....QBBQ..QA...QBBQ.........',
  '..121...QBQ...QA....QBQ.........',
  '..112..QBAQ...QA....QABQ........',
  '..212..QBA....QA......BQ........',
  '..121NNQBQQQQQQAQQQQQQBQ........',
  '..112..QBAAAAAGGAAAAAABQ........',
  '..QRQ..QBQQQQQGGQQQQQQBQ........',
  '...R...QBA....QA......BQ........',
  '...R...QBAQ...QA....QABQ........',
  '...R....QBQ...QA....QBQ.........',
  '...RQ...QBBQ..QA...QBBQ.........',
  '...PRQ...QBBAAQAAABBBQ..........',
  '....PRQ...QQBBBBBBBQQ...........',
  '.CCCCCCCCCCCQQQQQQQCCCCCCCCCC...',
  '.CBBBBBBBBBBBBBBBBBBBBBBBBBBC...',
  '.CAAAAAAAAAAAAAAAAAAAAAAAAAACD..',
  '..CCCCCCCCCCCCCCCCCCCCCCCCCCDD..',
  '...CAC................CAC.DDD...',
  '..CACDDDDDDDDDDDDDDDDDDCACDDD...',
  '..CACDDDDDDDDDDDDDDDDDDCACDD....',
  '..CCDDDDDDDDDDDDDDDDDDDDCCD.....',
]);

/** A calm fire, only its tips move. */
const FLAMES = [
  [
    '.......j........',
    '....j..z...j....',
    '....z.jhz..z....',
    '...jhz.zhzjhj...',
    '..jzhhzhihzhzj..',
    '..zhihzhiihihz..',
    '.jzhiihihihihzj.',
    '.zzhhzhhzhhzhzz.',
  ],
  [
    '................',
    '......j....j....',
    '...j..zj..jz....',
    '..jz.jhz..zhj...',
    '..zhzzhhzjhhzj..',
    '.jzhihhihzhihz..',
    '.zhiihiihhiihzj.',
    '.zzhzhhzhhzhhzz.',
  ],
  [
    '....j...........',
    '....zj...j..j...',
    '...jhz...z.jz...',
    '...zhzj.jhzzhj..',
    '..jhihzzhhzhhz..',
    '..zhiihhihhihzj.',
    '.jzhihiiihihihz.',
    '.zzhhzhhzhhzhzz.',
  ],
  [
    '.........j......',
    '.....j...zj.....',
    '....jz..jhz.j...',
    '..j.zhjzhhzjz...',
    '..zjhhzhihzhhj..',
    '.jzhihhiihhihz..',
    '.zhihiihihiihzj.',
    '.zzhzhhzhhzhhzz.',
  ],
];
const LOGS = ['.PRRPRRRPPRRRPP.', '.QPPQPPPQQPPPQQ.'];
// The cold fireplace with a fire on its floor. Its light reddens the wall behind.
FLAMES.forEach((flames, index) => {
  const column = 2 * index;
  copy([12, 10], 2, 2, [column, 11]);
  copy([12, 12], 2, 1, [column, 13], { '302c34': 'C' });
  stamp([...flames, ...LOGS], column * TILE + 8, 13 * TILE + 2);
});

/** Slabs on the wooden floor below an open fire, black in the middle. */
const HEARTH = [
  '..QQQQQQQQQQQQQQQQQQQQQQQQQQ..',
  '.QSSSSSSSSJSSSSSSSSSSJSSSSSSQ.',
  'QSIIIIIIIIJSIIIIIIIIIJSIIIIISQ',
  'QSIIIIIIIIJSIIIIIIIIIJSIIIIIIQ',
  'QSIIIIIIIIJSIIIJJJIIIJSIIIIIIQ',
  'QSIIIIIIIJJJJJJJJJJJJJJIIIIIIQ',
  'QJJJJJJJJJMMMMMMMMMMMJJJJJJJJQ',
  'QSSSSJSJJMMMMMMMMMMMMMMJJSSSSQ',
  'QSIIIJJJMMMMMMMMMMMMMMMMJJIIIQ',
  'QSIIIJJJMMMMMMMMMMMMMMMMJJIIIQ',
  'QSIIIJSJJMMMMMMMMMMMMMMJJSIIIQ',
  'QJJJJJJJJJJMMMMMMMMMMJJJJJJJJQ',
  'QSSSSSSSSSJJJJMMMMJJJJSSSSSSSQ',
  'QSIIIIIIIJSSJJJJJJJSJSIIIIIIIQ',
  'QSIIIIIIIJSIIIIIIIIIJSIIIIIIIQ',
  '.QIIIIIIIJIIIIIIIIIIJIIIIIIIQ.',
  '..QQQQQQQQQQQQQQQQQQQQQQQQQQ..',
];
stamp(HEARTH, 8 * TILE + 9, 11 * TILE + 8);

/** A crate as small as a tile, otherwise it could not be smashed tile by tile. */
const BOX = [
  '.dddddddddddddd.',
  '.dabbabbbbabbae.',
  '.dacccccccccbae.',
  '.dabbbbabbbbbae.',
  '.dacccccccccbae.',
  '.dabbabbbbabbae.',
  '.daaaaaaaaaaaae.',
  '.eeeeeeeeeeeeee.',
  '.ebbbbbbbbbbbce.',
  '.ebaaddddddaace.',
  '.ebddaaddaaddce.',
  '.ebddddaaddddce.',
  '.ebddaaddaaddce.',
  '.ecccccccccccce.',
  '.eeeeeeeeeeeeeeD',
  '..DDDDDDDDDDDDD.',
];
stamp(BOX, 11 * TILE, 11 * TILE);

writeFileSync('src/content/tilesets/z4kids/furniture.png', encodePng(sheet));
