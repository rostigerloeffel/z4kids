// Draws the costumes of the hero as layers over his pictures, plus their icons and the furniture of the shop.
//   node scripts/draw-costumes.mjs
// A new costume needs a palette per piece, a hat from three sides and a place in `COSTUMES`.
import { readFileSync, writeFileSync } from 'node:fs';
import { decodePng, encodePng } from './png.mjs';

const TILESETS = 'src/content/tilesets';
/** The order is that of `COSTUME_ROWS` in the tileset. */
const COSTUMES = ['pirate', 'knight', 'ranger', 'wizard'];

const OUTLINE = '171717';
/** Light, middle, dark, outline. */
const TOPS = {
  pirate: ['f0e8dc', 'c8bcb0', '7c6c70'],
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
/** Hangs beside the door of the shop. */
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
const SMALL_SHIRT = ['.oo..oo.', 'oRRooRRo', 'oRRRRRRo', '.oRRRro.', '.oRRRro.', '.oooooo.'];
const WOOD = { o: '43281c', W: 'b47c48', w: '845430', R: 'c43c3c', r: '882e2e', P: 'e8d4b2', p: 'bfa787' };

const load = (name) => decodePng(readFileSync(`${TILESETS}/${name}.png`));
const hero = load('armm1998/character');
const weapons = load('z4kids/weapons');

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
    pictures.push({ source: hero, side, width: 16, from: corner, to: corner, sheet: 'hero' });
  }
}
['down', 'up', 'right', 'left'].forEach((side, group) => {
  for (let step = 0; step < 4; step++) {
    // The hilt of the sword has the red of the shirt.
    const hilt = { down: [undefined, undefined, [21, 99], [21, 99]], up: [], right: [[19, 99], [20, 99]], left: [[0, 12], [0, 9], [0, 9], [0, 10]] }[side][step];
    // With the first swing the head turns away a little.
    const nudge = step === 0 ? ({ right: 1, left: -1 }[side] ?? 0) : 0;
    const corner = [step * 32, 128 + group * 32];
    pictures.push({ source: hero, side, width: 32, from: corner, to: corner, sheet: 'hero', hilt, nudge });
    for (let kind = 0; kind < 6; kind++) {
      const column = group * 4 + step;
      pictures.push({ source: weapons, side, width: 32, from: [column * 64 + 16, kind * 64 + 16], to: [column * 32, kind * 32], sheet: 'swing', hilt: kind < 3 ? hilt : undefined, nudge: kind < 3 ? nudge : 0 });
    }
  }
});

const SHEETS = { hero: [hero.width, hero.height], swing: [512, 192] };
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
  for (let dy = -2; dy <= 4; dy++) {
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
  if (costume === 'pirate') return y % 2 === 0 ? plain : ['c43c3c', '882e2e', '681c1c'][tone];
  if (costume === 'knight' && isMiddle && tone < 2) return side === 'down' && y === 20 ? 'f4c850' : ['5586b9', '3c6090'][tone];
  if (costume === 'ranger' && side !== 'up' && x + (y - 18) === 7 && tone < 2) return '6c4c30';
  if (costume === 'wizard' && side === 'down' && isMiddle && y === 20) return 'f4c850';
  return plain;
}

for (const { source, side, width, from, to, sheet, hilt, nudge = 0 } of pictures) {
  const pixel = (x, y) => (x < 0 || y < 0 || x >= width || y >= 32 ? '.' : charAt(source, from[0] + x, from[1] + y));
  const head = headOf(pixel, side, width);
  const [dx, dy] = [head.dx + nudge, head.dy];
  const height = SHEETS[sheet][1];
  const draw = (layer, row, x, y, hex) => {
    if (x < 0 || y < 0 || x >= width || y >= 32) return;
    put(layer[sheet], to[0] + x, to[1] + y + row * height, hex);
  };
  // From behind everything sits one row higher.
  const rise = side === 'up' ? 1 : 0;
  const waist = dy + 19 - rise;
  const isHilt = (x, y) => hilt !== undefined && x >= hilt[0] && x <= hilt[1] && y >= (hilt[2] ?? 0) && 'Rrq'.includes(pixel(x, y));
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
        if (tone >= 0 && !isHilt(x, y)) {
          draw(layers.tops, row, x, y, topColor(costume, tone, x - dx, y - dy + rise, side));
          if (y > beltRow) draw(layers.trousers, row, x, y, legs[Math.min(tone, 1)]);
        } else if ('bB'.includes(char)) draw(layers.trousers, row, x, y, legs[char === 'B' ? 0 : 1]);
        else if (isBrown(x, y)) {
          const isBelt = y <= beltRow + (y < waist + 3 ? 0 : -1);
          draw(layers.trousers, row, x, y, isBelt ? belt : boots[char === 'H' ? 0 : 1]);
        } else if (char === 'w' && y >= waist && y <= waist + 3 && isBuckle(x, y)) {
          draw(layers.trousers, row, x, y, buckle);
        }
      }
    }

    const view = side === 'down' ? 0 : side === 'up' ? 2 : 1;
    HATS[costume][view].forEach((line, hatRow) => {
      [...(side === 'left' ? [...line].reverse() : line)].forEach((ink, column) => {
        const [x, y] = [column + dx, hatRow + dy];
        // A weapon in front of the head stays visible.
        if (ink === '.' || '?w'.includes(pixel(x, y))) return;
        draw(layers.hats, row, x, y, INKS[costume][ink]);
      });
    });
    if (row > 0) return;
    for (let y = 0; y <= TUCKED_ROWS[view] + dy; y++) {
      for (let x = 0; x < width; x++) if ('hH#'.includes(pixel(x, y))) draw(layers.hats, COSTUMES.length, x, y, OUTLINE);
    }
  });
}

/** Rows: hats, tops, trousers. Columns: costumes. The fourth row holds the stand and the sign. */
const icons = blank(COSTUMES.length * 16, 4 * 16);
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
  stamp(hat.slice(first), left, Math.ceil((16 - (hat.length - first)) / 2), (ink) => INKS[costume][ink]);
  stamp(SHIRT, left, 16, (ink, x, y) => {
    if (ink === 'o') return OUTLINE;
    const tone = Number(ink) - 1;
    if (costume === 'pirate') return Math.floor(y / 2) % 2 === 0 ? TOPS.pirate[Math.min(tone, 1)] : ['c43c3c', '882e2e'][Math.min(tone, 1)];
    const isMiddle = x === 7 || x === 8;
    if (costume === 'knight' && y > 5 && y < 13 && x > 5 && x < 10) return y === 8 || isMiddle ? 'f4c850' : '5586b9';
    if (costume === 'ranger' && y > 3 && y < 12 && x - 4 === y - 4) return '6c4c30';
    if (costume === 'wizard' && ((isMiddle && y > 5 && y < 10) || (x > 5 && x < 10 && (y === 7 || y === 8)))) return 'f4c850';
    if (costume === 'wizard' && y === 11) return 'e8b440';
    return TOPS[costume][Math.min(tone, 1)];
  });
  const { legs, boots, belt, buckle } = TROUSERS[costume];
  const inks = { o: OUTLINE, L: legs[0], D: legs[1], B: boots[0], x: boots[1], b: belt, k: buckle };
  stamp(LEGS, left, 32, (ink) => inks[ink]);
});
stamp(STAND, 0, 48, (ink) => WOOD[ink]);
stamp(SIGN, 16, 48, (ink) => WOOD[ink]);
stamp(SMALL_SHIRT, 20, 55, (ink) => WOOD[ink]);

const save = (name, image) => {
  writeFileSync(`${TILESETS}/z4kids/${name}.png`, encodePng(image));
};
for (const [slot, { hero: body, swing }] of Object.entries(layers)) {
  save(`costume-${slot}`, body);
  save(`costume-${slot}-swing`, swing);
}
save('costumes', icons);
