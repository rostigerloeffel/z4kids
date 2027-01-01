// Draws the hero with every weapon, his costumes as layers over his pictures, their icons and the furniture of the shop.
//   node scripts/draw-costumes.mjs
// A new costume needs a palette per piece, a hat from three sides and a place in `COSTUMES`.
import { readFileSync, writeFileSync } from 'node:fs';
import { decodePng, encodePng } from './png.mjs';
import { CELL, drawSwings } from './swings.mjs';

const TILESETS = 'src/content/tilesets';
/** The order is that of `COSTUME_ROWS` in the tileset. */
const COSTUMES = ['pirate', 'knight', 'ranger', 'wizard'];

const OUTLINE = '171717';
/** Light, middle, dark, outline. */
const TOPS = {
  pirate: ['b83c44', '842c3c', '541c30'],
  knight: ['b8c4d0', '7c8ca0', '48546c'],
  ranger: ['6ca848', '447434', '284828'],
  wizard: ['6c70d8', '4848a0', '2c2c68'],
};
/** Legs light and dark, boots light and dark, belt and buckle. */
const TROUSERS = {
  pirate: { legs: ['4c5c94', '343c68'], boots: ['50444c', '342c34'], belt: 'c43c3c', buckle: 'f4c850' },
  knight: { legs: ['a0b0c0', '6c7c90'], boots: ['8494a8', '505c74'], belt: 'd8a038', buckle: 'fcf0a8' },
  ranger: { legs: ['c89c5c', '946c3c'], boots: ['6c4c30', '48301c'], belt: '503420', buckle: 'f4c850' },
  wizard: { legs: ['a45cc0', '743c90'], boots: ['e87ca8', 'a84c7c'], belt: 'e8b440', buckle: 'fcf0a8' },
};
/** The coat of the pirate is open at the front and reaches down to the boots. `LONG_TOPS` in the tileset. */
const COAT = { trim: 'f4c850', shade: 'b88830', shirt: 'f0e8dc', fold: 'c8bcb0' };
/** His right leg is made of wood. */
const PEG = { light: 'd8a464', dark: '94603c' };
const INKS = {
  pirate: { L: '645c7c', M: '443c58', D: '342c44', o: '1c1824', G: 'f4c850', g: 'b88830', R: 'c43c3c', r: '882e2e', w: 'f8f8f8' },
  knight: { L: 'd8e4ec', M: 'a0b0c0', D: '6c7c90', o: '303a50', G: 'f4c850', g: 'b88830', R: 'e05048', r: '983030', w: 'f8f8f8' },
  ranger: { L: '84c058', M: '5c9440', D: '3c6c34', o: '1c3820', G: 'f4c850', g: 'b88830', R: 'e05048', r: '983030', w: 'f8f8f8' },
  wizard: { L: '8488e8', M: '5c60c4', D: '40409c', o: '20205c', G: 'f4c850', g: 'b88830', R: 'e05048', r: '983030', w: 'fcf0a8' },
};
/** Seen from the front, from the right and from behind. They count from the top left of the first picture of a walk. */
const HATS = {
  pirate: [
    [
      '................',
      '................',
      '.......oo.......',
      '.....ooMMoo.....',
      '...ooLLMMMMoo...',
      'oo.oLLMGGMMMo.oo',
      'oMooLMGGGGMDooDo',
      'oLMMMMMGGMMMMMDo',
      '.oLMMMMMMMMMMDo.',
      '.oGGGGGGGGGGGGo.',
      '..oooooooooooo..',
      '..RRRRRRRRRRRr..',
    ],
    [
      '................',
      '................',
      '................',
      '.....oooo.......',
      '....oLLMMo......',
      'o..oLLMMMMo...o.',
      'oo.oLMMMMMDo.oDo',
      'oMooMMMMMMMDoMDo',
      '.oLMMMMMMMMMMDo.',
      '.oGGGGGGGGGGGGo.',
      '..oooooooooooo..',
      '..RRRRRRRRRr....',
    ],
    [
      '................',
      '.......oo.......',
      '.....ooMMoo.....',
      '...ooLLMMMMoo...',
      'oo.oLLMMMMMMo.oo',
      'oMooLMMMMMMDooDo',
      'oLMMMMMMMMMMMMDo',
      '.oLMMMMMMMMMMDo.',
      '.oGGGGGGGGGGGGo.',
      '.oooooooooooooo.',
      '.RRRRRRRRRRRRRr.',
      '......rRr.......',
    ],
  ],
  knight: [
    [
      '................',
      '.......RRr......',
      '......RRRRr.....',
      '......RRRrr.....',
      '....oooRRooo....',
      '...oLLLRrMMDo...',
      '..oLLMMMMMMMDo..',
      '..oLMMMMMMMMDo..',
      '.oLLMMMMMMMMMDo.',
      '.oLMMMMMMMMMMDDo',
      '.oGGGGGGGGGGGGgo',
      '.oLMoooooooooMDo',
      '.oLM........oMDo',
      '.oLMo.......oMDo',
      '.oLMo......ooDDo',
      '..ooo......oooo.',
    ],
    [
      '................',
      '...RRRRr........',
      '..RRRRRRRr......',
      '.RRRrrrRRRr.....',
      '.RRr.ooooRRo....',
      '.Rr.oLLLMMMDo...',
      '.r.oLLMMMMMMDo..',
      '..oLLMMMMMMMMDo.',
      '..oLMMMMMMMMMDo.',
      '..oLMMMMMMMMMDo.',
      '..oGGGGGGGGGGgo.',
      '..oLMMMMooooooo.',
      '..oLMMMo........',
      '..oLMMDo........',
      '..oLMMDo........',
      '...oMDDo........',
      '....ooo.........',
    ],
    [
      '.......RRr......',
      '......RRRRr.....',
      '......RRRrr.....',
      '....oooRRooo....',
      '...oLLLRrMMDo...',
      '..oLLMMRrMMMDo..',
      '..oLMMMRrMMMDo..',
      '.oLLMMMMMMMMMDo.',
      '.oLMMMMMMMMMMDDo',
      'oGGGGGGGGGGGGGgo',
      'oLMMMMMMMMMMMMDo',
      'oLMMMMMMMMMMMDDo',
      '.oLMMMMMMMMMMDo.',
      '.oLMMMMMMMMMDDo.',
      '..oDDDDDDDDDDo..',
      '...oooooooooo...',
    ],
  ],
  ranger: [
    [
      '................',
      '................',
      '...........rR...',
      '..........rRR...',
      '.....oooo.rRr...',
      '....oLLMMorRo...',
      '...oLLMMMMrRDo..',
      '..oLLMMMMMrMDDo.',
      '..oLMMMMMMMMMDo.',
      '.oDDDDDDDDDDDDDo',
      '.oLLLMMMMMMMMMDo',
      '..ooooooooooooo.',
    ],
    [
      '................',
      '................',
      '.Rr.............',
      '.RRr............',
      '..RRrooooo......',
      '..oRRrLLMMoo....',
      '..oLRrMMMMMMoo..',
      '.oLLMrMMMMMMMMoo',
      '.oLMMMMMMMMMMMMo',
      '.oDDDDDDDDDDDoo.',
      '.oLLMMMMMMMoo...',
      '..oooooooo......',
    ],
    [
      '................',
      '...Rr...........',
      '...RRr..........',
      '...rRr.oooo.....',
      '...oRroLMMMo....',
      '..oLRrMMMMMDo...',
      '.oLLMrMMMMMMDo..',
      '.oLMMMMMMMMMMDo.',
      'oDDDDDDDDDDDDDDo',
      'oLLLMMMMMMMMMMDo',
      '.oooooooooooooo.',
    ],
  ],
  wizard: [
    [
      '..........oo....',
      '........ooLDo...',
      '.......oLLMo....',
      '......oLLMMo....',
      '......oLLwMDo...',
      '.....oLLwwwDo...',
      '.....oLLMwMMDo..',
      '....oLLMMMMMDo..',
      '...oLwMMMMMwMDo.',
      '...oGGGGGGGGGgo.',
      'oooLLMMMMMMMMDoo',
      '.ooooooooooooooo',
    ],
    [
      '..oo............',
      '..oLoo..........',
      '...oLLoo........',
      '....oLLMo.......',
      '....oLLMMo......',
      '...oLLwMMDo.....',
      '...oLwwwMMDo....',
      '..oLLMwMMMMDo...',
      '..oLMMMMMwMMDo..',
      '..oGGGGGGGGGgo..',
      'ooLLMMMMMMMMMDoo',
      '.oooooooooooooo.',
    ],
    [
      '....oDLoo.......',
      '.....oLLMo......',
      '.....oLLMMo.....',
      '....oLwMMMo.....',
      '....oLLMMMDo....',
      '...oLLMMwMDo....',
      '..oLLMMwwwMDo...',
      '..oLMMMMwMMMDo..',
      '.oGGGGGGGGGGGgo.',
      'ooLLMMMMMMMMMDoo',
      '.oooooooooooooo.',
    ],
  ],
};
/** Over his right eye, so only from the front and from the right. Counted like the hats. */
const PATCHES = {
  down: [[12, 7, 'o'], [13, 4, 'ooo'], [14, 4, 'oLo'], [15, 4, 'ooo'], [13, 3, 'o'], [12, 6, 'o']],
  right: [[12, 9, 'oo'], [13, 9, 'ooo'], [14, 9, 'oLo'], [15, 9, 'ooo'], [13, 8, 'o'], [14, 7, 'o']],
};
/** As far down the hair is tucked away below every hat, from the same three sides. */
const TUCKED_ROWS = [10, 10, 9];

const SHIRT = [
  '................',
  '................',
  '....ooo..ooo....',
  '..oo111oo111oo..',
  '.o111111111112o.',
  'o11111111111112o',
  'o12o11111112o12o',
  'o12o11111112o12o',
  '.oo.11111112.oo.',
  '...o11111112o...',
  '...o11111122o...',
  '...o11111122o...',
  '...o12222223o...',
  '....oooooooo....',
  '................',
  '................',
];
/** Hangs below the hat. */
const PATCH_ICON = ['...o......o.....', '..oooo..oo......', '..oLMooo........', '..ooooo.........', '...ooo..........'];
/** Open at the front, over a white shirt. */
const COAT_ICON = [
  '...oooooooooo...',
  '..o11gwWWwg12o..',
  '.o111gwWWwg122o.',
  'o1111gWWWwg1222o',
  'o11o1gWWWwg1o22o',
  'o11o11gWwg12o22o',
  'o11o11gWwg12o22o',
  'oggo1ygWwgy2oGGo',
  'oWwo11gWwg12oWwo',
  '.oo1kkkkkkkk2oo.',
  '..o11ygWwgy12o..',
  '..o111gooG122o..',
  '.o1111go.oG122o.',
  '.o1111go.oG222o.',
  '.ogggggo.oGGGGo.',
  '..ooooo...oooo..',
];
/** One boot and one leg of wood. */
const PEG_LEGS = [
  '................',
  '................',
  '...oooooooooo...',
  '...obbbkkbbbo...',
  '...oLLLLLLLDo...',
  '...oLLLLLLDDo...',
  '...oLLLDLLDDo...',
  '...oLLDooLLDo...',
  '...oooooooLDo...',
  '....oWWpoLLDo...',
  '....oWWpoLLDo...',
  '.....oWpoBBBxo..',
  '.....oWpoBBBBxo.',
  '.....oooooooooo.',
  '................',
  '................',
];
const LEGS = [
  '................',
  '................',
  '...oooooooooo...',
  '...obbbkkbbbo...',
  '...oLLLLLLLDo...',
  '...oLLLLLLDDo...',
  '...oLLLDLLDDo...',
  '...oLLDooLLDo...',
  '...oLLDooLLDo...',
  '...oLLDooLLDo...',
  '...oLLDooLLDo...',
  '..oBBBxooBBBxo..',
  '.oBBBBxooBBBBxo.',
  '.ooooooo.oooooo.',
  '................',
  '................',
];
/** A cushion on a turned foot. What is for sale floats above it. */
const STAND = [
  '................',
  '................',
  '..oooooooooooo..',
  '.oRRRRRRRRRRRro.',
  'oRRRRRRRRRRRRrro',
  'orRRRRRRRRRRrrro',
  '.orrrrrrrrrrrro.',
  '..oWWWWWWWWwwo..',
  '...oooWWwwooo...',
  '.....oWWwwo.....',
  '......oWwo......',
  '......oWwo......',
  '.....oWWwwo.....',
  '...ooWWWwwwoo...',
  '..oWWWWWwwwwwo..',
  '..oooooooooooo..',
];
/** Hangs beside the door of whoever offers something, the picture on it tells what. */
const SIGN = [
  'o...............',
  'oooooooooooooooo',
  'oWWWWWWWWWWWWWwo',
  'oooooooooooooooo',
  'o..o........o...',
  '..oooooooooooo..',
  '.oPPPPPPPPPPPpo.',
  '.oPPPPPPPPPPPpo.',
  '.oPPPPPPPPPPPpo.',
  '.oPPPPPPPPPPPpo.',
  '.oPPPPPPPPPPPpo.',
  '.oPPPPPPPPPPPpo.',
  '.oPPPPPPPPPPPpo.',
  '.oPPPPPPPPPPPpo.',
  '.oppppppppppppo.',
  '..oooooooooooo..',
];
/** What hangs at the door of the herbalist. */
const SMALL_HERB = ['....ooooo', '..ooGGGGo', '.oGGGGgGo', '.oGGGgGGo', '.oGGgGGo.', '.oGgGGo..', '.ogooo...', 'oo.......'];
/** And at the one of the shop. */
const SMALL_COIN = ['..oooo..', '.oYYYYo.', 'oYYyyYYo', 'oYyYYyzo', 'oYyYYyzo', 'oYYyyYzo', '.oYYzzo.', '..oooo..'];
/** One more heart in a golden setting, larger than the hearts that only heal. */
const CONTAINER = [
  '................',
  '..oooo....oooo..',
  '.oYYYYo..oYYYYo.',
  'oYYooYYooYYooYzo',
  'oYoHHooYYooRRozo',
  'oYoHRRRooRRRRozo',
  'oYoRRRRRRRRRrozo',
  'oYoRRRRRRRRRrozo',
  '.oYoRRRRRRRrozo.',
  '..oYoRRRRRrozo..',
  '...oYoRRRrozo...',
  '....oYoRrozo....',
  '.....oYoozo.....',
  '......oYzo......',
  '.......oo.......',
  '................',
];
const SMALL_SHIRT = ['.oo..oo.', 'oRRooRRo', 'oRRRRRRo', '.oRRRro.', '.oRRRro.', '.oooooo.'];
const WOOD = { o: '43281c', W: 'b47c48', w: '845430', R: 'c43c3c', r: '882e2e', P: 'e8d4b2', p: 'bfa787', G: '6cac48', g: '3f7a38', Y: 'f4c850', y: 'c88c30', z: 'c88c30', H: 'f0a0a0' };

const load = (name) => decodePng(readFileSync(`${TILESETS}/${name}.png`));
const hero = load('armm1998/character');

const KNOWN = new Map(
  Object.entries({ '171717': '#', '432e27': 'h', '6a4834': 'H', e8d4b2: 's', bfa787: 'S', c43c3c: 'R', '882e2e': 'r', '681c1c': 'q', '65659b': 'b', '5586b9': 'B', f8f8f8: 'w', '2a2b35': ',' }),
);
function charAt({ data, width }, x, y) {
  const at = (y * width + x) * 4;
  if (data[at + 3] === 0) return '.';
  const hex = [...data.subarray(at, at + 3)].map((value) => value.toString(16).padStart(2, '0')).join('');
  return KNOWN.get(hex) ?? '?';
}

const blank = (width, height) => ({ width, height, data: new Uint8Array(width * height * 4) });
function put({ data, width }, x, y, hex) {
  data.set([0, 2, 4].map((from) => parseInt(hex.slice(from, from + 2), 16)).concat(255), (y * width + x) * 4);
}

/** Every picture the game uses. `from` is its corner in the source, `to` the one in the layer. */
const SIDES = { down: 0, right: 1, up: 2, left: 3 };
const pictures = [];
for (const [side, row] of Object.entries(SIDES)) {
  for (const column of [0, 1, 2, 3, 9, 10, 11, 12]) {
    const corner = [column * 16, row * 32];
    pictures.push({ source: hero, side, width: 16, from: corner, to: corner, sheet: 'hero', stride: column % 9 });
  }
}
/** The fright lies between two columns, `HERO_FRIGHT_CORNER` in the tileset. */
pictures.push({ source: hero, side: 'down', width: 16, from: [216, 0], to: [216, 0], sheet: 'hero' });
const swings = drawSwings();
/** Free space around the hero with a weapon, for hats while he jumps. `SWING_MARGIN` in `outfit.ts` fits to it. */
const ROOM = 8;
const SWING_CELL = 32 + 2 * ROOM;
for (const { side, column, row, body, nudge, isCovered } of swings.pictures) {
  pictures.push({ source: body, side, width: 32, from: [0, 0], to: [column * SWING_CELL + ROOM, row * SWING_CELL + ROOM], sheet: 'swing', room: ROOM, nudge, isCovered });
}

const SHEETS = { hero: [hero.width, hero.height], swing: [swings.sheet.width, swings.sheet.height].map((length) => (length / CELL) * SWING_CELL) };
const layersOf = (rows) => Object.fromEntries(Object.entries(SHEETS).map(([name, [width, height]]) => [name, blank(width, height * rows)]));
const layers = { hats: layersOf(COSTUMES.length + 1), tops: layersOf(COSTUMES.length), trousers: layersOf(COSTUMES.length) };

/** Finds the head by comparing with the first picture of the walk in the same direction. */
function headOf(pixel, side, width) {
  const head = [];
  for (let y = 5; y < 17; y++) {
    for (let x = 0; x < 16; x++) {
      const char = charAt(hero, x, SIDES[side] * 32 + y);
      if ('hHsS'.includes(char)) head.push([x, y, char]);
    }
  }
  let best = { score: -1, dx: 0, dy: 0 };
  for (let dy = -5; dy <= 4; dy++) {
    for (let dx = -2; dx <= width - 14; dx++) {
      const score = head.filter(([x, y, char]) => pixel(x + dx, y + dy) === char).length;
      if (score > best.score) best = { score, dx, dy };
    }
  }
  return best;
}

function topColor(costume, tone, x, y, side) {
  const [light, middle, dark] = TOPS[costume];
  const plain = [light, middle, dark][tone];
  const isMiddle = (side === 'down' || side === 'up') && (x === 7 || x === 8);
  if (costume === 'knight' && isMiddle && tone < 2) return side === 'down' && y === 20 ? 'f4c850' : ['5586b9', '3c6090'][tone];
  if (costume === 'ranger' && side !== 'up' && x + (y - 18) === 7 && tone < 2) return '6c4c30';
  if (costume === 'wizard' && side === 'down' && isMiddle && y === 20) return 'f4c850';
  return plain;
}

/** Which pixels of the legs belong to the right one. While walking the legs of the side views take turns. */
function isRightLeg(side, x, stride) {
  if (side === 'down') return x < 8;
  if (side === 'up') return x >= 8;
  const isFront = side === 'right' ? x >= 9 : x < 8;
  // Standing, the near leg hides the other one.
  if (stride === 0 || stride === 2) return side === 'right';
  return (stride === 3) === (side === 'left') ? isFront : !isFront;
}

/** What the coat adds to the sleeves and the back. `y` counts from the belt. */
function coatAt(side, x, y) {
  const [light, middle, dark] = TOPS.pirate;
  const isLeft = side === 'left';
  const column = isLeft ? 15 - x : x;
  if (side === 'down') {
    if (y < 0) return { 5: middle, 6: COAT.trim, 7: COAT.shirt, 8: COAT.fold, 9: COAT.trim, 10: middle }[x];
    if (y === 0) return { 5: light, 10: middle }[x];
    if (y <= 2) return { 3: OUTLINE, 4: light, 11: middle, 12: OUTLINE }[x];
    return y === 3 ? { 3: OUTLINE, 4: middle, 11: dark, 12: OUTLINE }[x] : undefined;
  }
  if (side === 'up') {
    if (y === 0) return x >= 5 && x <= 10 ? (x === 6 || x === 9 ? COAT.trim : dark) : undefined;
    if (y < 0 || y > 2 || x < 3 || x > 12) return undefined;
    if (x === 3 || x === 12) return OUTLINE;
    if (y === 2) return x === 7 || x === 8 ? undefined : x < 8 ? middle : dark;
    return x === 8 ? dark : x < 8 ? light : middle;
  }
  // The back is on the left.
  if (y === 0) return { 8: middle, 9: COAT.trim }[column];
  if (y === 1) return { 5: OUTLINE, 6: middle, 7: light, 8: light, 9: COAT.trim }[column];
  if (y === 2) return { 4: OUTLINE, 5: middle, 6: light, 7: light, 8: COAT.trim }[column];
  return y === 3 ? { 4: OUTLINE, 5: dark, 6: middle, 7: OUTLINE }[column] : undefined;
}

for (const { source, side, width, from, to, sheet, room = 0, stride = 1, nudge = 0, isCovered = () => false } of pictures) {
  const pixel = (x, y) => (x < 0 || y < 0 || x >= width || y >= 32 ? '.' : charAt(source, from[0] + x, from[1] + y));
  const head = headOf(pixel, side, width);
  const [dx, dy] = [head.dx + nudge, head.dy];
  const height = SHEETS[sheet][1];
  const draw = (layer, row, x, y, hex) => {
    // A weapon in front of the hero stays visible.
    if (x < -room || y < -room || x >= width + room || y >= 32 + room || isCovered(x, y)) return;
    put(layer[sheet], to[0] + x, to[1] + y + row * height, hex);
  };
  // From behind everything sits one row higher.
  const rise = side === 'up' ? 1 : 0;
  const waist = dy + 19 - rise;
  /** Brown below the shirt is the belt or the boots, never hair. */
  const isBrown = (x, y) => y >= waist && 'hH'.includes(pixel(x, y));
  /** Two white pixels between other things. The blade is longer or ends in the air. */
  const isBuckle = (x, y) => {
    const end = (way) => (pixel(x + way, y) === 'w' ? pixel(x + 2 * way, y) : pixel(x + way, y));
    return [-1, 1].every((way) => '#hH'.includes(end(way)));
  };
  /** Row of the belt in the nearest column that shows it. */
  const beltAt = (x) => {
    for (let distance = 0; distance < 8; distance++) {
      for (const column of [x - distance, x + distance]) {
        for (let y = waist; y < waist + 4; y++) if (isBrown(column, y)) return y;
      }
    }
    return waist + 2;
  };

  COSTUMES.forEach((costume, row) => {
    const { legs, boots, belt, buckle } = TROUSERS[costume];
    for (let y = 10; y < 30; y++) {
      for (let x = 0; x < width; x++) {
        const char = pixel(x, y);
        const beltRow = beltAt(x);
        const tone = 'Rrq'.indexOf(char);
        if (tone >= 0) {
          if (costume !== 'pirate' || y <= beltRow) draw(layers.tops, row, x, y, topColor(costume, tone, x - dx, y - dy + rise, side));
          // Seen from the front the legs are so short that the wood has to begin right below the belt.
          const isPeg = costume === 'pirate' && side === 'down' && x - dx >= 5 && x - dx <= 6;
          if (y > beltRow) draw(layers.trousers, row, x, y, isPeg ? (x - dx === 5 ? PEG.light : PEG.dark) : legs[Math.min(tone, 1)]);
        } else if (costume === 'pirate' && y > beltRow + 1 && 'bBhH'.includes(char) && isRightLeg(side, x - head.dx, stride)) {
          // Light from the left, so that it looks round.
          draw(layers.trousers, row, x, y, 'bBhH'.includes(pixel(x - 1, y)) ? PEG.dark : PEG.light);
        } else if ('bB'.includes(char)) draw(layers.trousers, row, x, y, legs[char === 'B' ? 0 : 1]);
        else if (isBrown(x, y)) {
          const isBelt = y <= beltRow + (y < waist + 3 ? 0 : -1);
          draw(layers.trousers, row, x, y, isBelt ? belt : boots[char === 'H' ? 0 : 1]);
        } else if (char === 'w' && y >= waist && y <= waist + 3 && isBuckle(x, y)) {
          draw(layers.trousers, row, x, y, buckle);
        }
      }
    }

    if (costume === 'pirate') {
      const belt = beltAt(dx + 8);
      for (let y = dy + 18; y < belt + 4; y++) {
        for (let x = 0; x < width; x++) {
          const hex = coatAt(side, x - dx, y - belt);
          const char = pixel(x, y);
          // Hands and sleeves are in front of it, the outline of the legs is not.
          if (!hex || 'sS?'.includes(char) || (y < belt && !'Rrq'.includes(char)) || (y === belt && char === '#')) continue;
          if (hex === OUTLINE && !'.,'.includes(char)) continue;
          draw(layers.tops, row, x, y, hex);
        }
      }
    }

    const view = side === 'down' ? 0 : side === 'up' ? 2 : 1;
    HATS[costume][view].forEach((line, hatRow) => {
      [...(side === 'left' ? [...line].reverse() : line)].forEach((ink, column) => {
        const [x, y] = [column + dx, hatRow + dy];
        // So does a staff.
        if (ink === '.' || '?w'.includes(pixel(x, y))) return;
        draw(layers.hats, row, x, y, INKS[costume][ink]);
      });
    });
    if (costume === 'pirate') {
      for (const [patchRow, start, inks] of PATCHES[side] ?? []) {
        [...inks].forEach((ink, index) => {
          const [x, y] = [start + index + dx, patchRow + dy];
          if ('hHsS#'.includes(pixel(x, y))) draw(layers.hats, row, x, y, INKS.pirate[ink]);
        });
      }
    }
    if (row > 0) return;
    for (let y = 0; y <= TUCKED_ROWS[view] + dy; y++) {
      for (let x = 0; x < width; x++) if ('hH#'.includes(pixel(x, y))) draw(layers.hats, COSTUMES.length, x, y, OUTLINE);
    }
  });
}

/** Rows: hats, tops, trousers. Columns: costumes. The fourth row holds the stand and the sign. */
const icons = blank(COSTUMES.length * 16, 5 * 16);
function stamp(lines, left, top, inkOf) {
  lines.forEach((line, y) => {
    [...line].forEach((ink, x) => {
      const hex = ink === '.' ? undefined : inkOf(ink, x, y);
      if (hex) put(icons, left + x, top + y, hex);
    });
  });
}
COSTUMES.forEach((costume, index) => {
  const left = index * 16;
  // Hats are not equally high, in the picture they sit in the middle.
  const hat = HATS[costume][0];
  const first = hat.findIndex((line) => /[^.]/.test(line));
  const hatTop = costume === 'pirate' ? 1 : Math.ceil((16 - (hat.length - first)) / 2);
  stamp(hat.slice(first), left, hatTop, (ink) => INKS[costume][ink]);
  if (costume === 'pirate') {
    stamp(PATCH_ICON, left, hatTop + hat.length - first, (ink) => INKS.pirate[ink]);
    const [light, middle] = TOPS.pirate;
    const coat = { o: OUTLINE, 1: light, 2: middle, g: COAT.trim, G: COAT.shade, y: COAT.trim, W: COAT.shirt, w: COAT.fold, k: '443c58' };
    stamp(COAT_ICON, left, 16, (ink) => coat[ink]);
  } else stamp(SHIRT, left, 16, (ink, x, y) => {
    if (ink === 'o') return OUTLINE;
    const tone = Number(ink) - 1;
    const isMiddle = x === 7 || x === 8;
    if (costume === 'knight' && y > 5 && y < 13 && x > 5 && x < 10) return y === 8 || isMiddle ? 'f4c850' : '5586b9';
    if (costume === 'ranger' && y > 3 && y < 12 && x - 4 === y - 4) return '6c4c30';
    if (costume === 'wizard' && ((isMiddle && y > 5 && y < 10) || (x > 5 && x < 10 && (y === 7 || y === 8)))) return 'f4c850';
    if (costume === 'wizard' && y === 11) return 'e8b440';
    return TOPS[costume][Math.min(tone, 1)];
  });
  const { legs, boots, belt, buckle } = TROUSERS[costume];
  const inks = { o: OUTLINE, L: legs[0], D: legs[1], B: boots[0], x: boots[1], b: belt, k: buckle, W: PEG.light, p: PEG.dark };
  stamp(costume === 'pirate' ? PEG_LEGS : LEGS, left, 32, (ink) => inks[ink]);
});
stamp(STAND, 0, 48, (ink) => WOOD[ink]);
stamp(SIGN, 16, 48, (ink) => WOOD[ink]);
stamp(SMALL_SHIRT, 20, 55, (ink) => WOOD[ink]);
stamp(SIGN, 32, 48, (ink) => WOOD[ink]);
stamp(SMALL_HERB, 35, 54, (ink) => WOOD[ink]);
stamp(SIGN, 48, 48, (ink) => WOOD[ink]);
stamp(SMALL_COIN, 52, 54, (ink) => WOOD[ink]);
stamp(CONTAINER, 0, 64, (ink) => WOOD[ink]);

const save = (name, image) => {
  writeFileSync(`${TILESETS}/z4kids/${name}.png`, encodePng(image));
};
save('weapons', swings.sheet);
for (const [slot, { hero: body, swing }] of Object.entries(layers)) {
  save(`costume-${slot}`, body);
  save(`costume-${slot}-swing`, swing);
}
save('costumes', icons);
