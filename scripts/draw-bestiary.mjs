// Draws the sheet of the monster book: portraits with their outlines, the book itself, a star and the symbols of the places.
//   node scripts/draw-bestiary.mjs
// A new monster needs an entry in `PORTRAITS`, in the order of `PORTRAIT_COLUMNS` in the tileset.
import { readFileSync, writeFileSync } from 'node:fs';
import { createImage, crop, getPixel, paste, setPixel } from './art/shade.mjs';
import { decodePng, encodePng } from './png.mjs';

const TILESETS = 'src/content/tilesets';
const CELL = 24;
const read = (name) => decodePng(readFileSync(`${TILESETS}/${name}.png`));
const monsters = read('z4kids/monsters');
const bosses = read('z4kids/bosses');
const log = read('armm1998/log');
const insects = read('z4kids/insects');

const small = (row) => crop(monsters, 0, row * CELL, CELL, CELL);
const large = (row) => halve(crop(bosses, 0, row * 48, 48, 48));

const PORTRAITS = [
  small(0), crop(log, 4, 5, CELL, CELL), small(1), small(2), small(3), small(4), small(5), small(6), small(7),
  large(0), large(4), large(1), large(2), large(5), large(3),
];

/** Of every four pixels the one that stands out most stays, so eyes and outlines survive. */
function halve(picture) {
  const half = createImage(picture.width / 2, picture.height / 2);
  for (let y = 0; y < half.height; y++) {
    for (let x = 0; x < half.width; x++) {
      const four = [[0, 0], [1, 0], [0, 1], [1, 1]].map(([dx, dy]) => getPixel(picture, 2 * x + dx, 2 * y + dy));
      const solid = four.filter(([, , , alpha]) => alpha === 255);
      if (solid.length < 2) continue;
      const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
      const total = (color) => solid.reduce((sum, other) => sum + distance(color, other), 0);
      setPixel(half, x, y, solid.reduce((best, color) => (total(color) < total(best) ? color : best)));
    }
  }
  return half;
}

/** Only the shape, a bit darker at its edge, as in `catches`. */
function outlineOf(picture) {
  const outline = createImage(picture.width, picture.height);
  const isSolid = (x, y) => getPixel(picture, x, y)[3] === 255;
  for (let y = 0; y < picture.height; y++) {
    for (let x = 0; x < picture.width; x++) {
      if (!isSolid(x, y)) continue;
      const isInner = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => isSolid(x + dx, y + dy));
      setPixel(outline, x, y, isInner ? [92, 82, 104, 255] : [64, 54, 78, 255]);
    }
  }
  return outline;
}

const INKS = {
  o: '201729', r: 'c43c3c', R: 'e8685c', d: '842838', p: 'f4ecd8', P: 'c8b49c', w: 'ffffff', y: 'f4c850', Y: 'fcf0a8', b: 'b88830',
  s: 'a8d8f0', S: 'd8f0f8', g: '8c8ca4', G: '5c5c78', k: '3c3850', n: '946c3c', N: '6c4c30', t: 'e8c078', T: 'b88848',
  i: '78b8e8', I: '4880c0', f: '2c6848', F: '489868', v: '645c7c', q: '282038',
};

const BOOK = [
  '..ooooooooooo...',
  '.oRrrrrrrrrrdo..',
  '.oRrrrrrrrrrdoo.',
  '.oRrroorroordpo.',
  '.oRroyyooyyodpo.',
  '.oRroyyyyyyodpo.',
  '.oRroyoyyoyodpo.',
  '.oRroyoyyoyodpo.',
  '.oRroyyyyyyodpo.',
  '.oRroyowwoyodpo.',
  '.oRrroyyyyordpo.',
  '.oRrrroooorrdpo.',
  '.odddddddddddpo.',
  '.opppppppppppPo.',
  '..ooooooooooooo.',
  '................',
];
const STAR = [
  '................',
  '.......oo.......',
  '......oYyo......',
  '......oYyo......',
  '.....oYyyyo.....',
  '.ooooYyyyyooooo.',
  '.oYYYYyyyyyyybo.',
  '..oYyyyyyyyybo..',
  '...oYyyyyyybo...',
  '....oyyyyybo....',
  '....oyyyyybo....',
  '...oYyyybybbo...',
  '...oyyboobbbo...',
  '...oboo..oobo...',
  '...oo......oo...',
  '................',
];
/** Sits in the corner of a card. */
const SMALL_STAR = [
  '....oo....',
  '...oYyo...',
  '...oYyo...',
  'oooYyyyooo',
  'oYYyyyyybo',
  '.oYyyyybo.',
  '..oyyyyo..',
  '.oYyyyybo.',
  '.oybooybo.',
  '.ooo..ooo.',
];
/** Inside of the round symbols. Their edge comes from the symbols of the landscapes. */
const PLACES = {
  mountains: [
    'ssssssssssssssss',
    'ssssssssssssssss',
    'sssssssswsssssss',
    'sssssssswwssssss',
    'sssssswwwGssssss',
    'sssssswwgGGsssss',
    'ssswsswggGGGssss',
    'sswwGsgggGGGssss',
    'sswgGGgggGGGGsss',
    'swggGGGggGGGGGss',
    'sgggGGGgggGGGGss',
    'ggggGGGGggGGGGGs',
    'FFFFFfFFFFFfFFFF',
    'FFfFFFFFfFFFFfFF',
    'FFFFFFFFFFFFFFFF',
    'FFFFFFFFFFFFFFFF',
  ],
  snow: [
    'iiiiiiiiiiiiiiii',
    'iiiiiiiiiiiiiiii',
    'iiwiiiiwiiiiwiii',
    'iiiiiiwwwiiiiiii',
    'iiiiiifwfiiwiiii',
    'iwiiiwwfffiiiiii',
    'iiiiifffffiiiwii',
    'iiiiiwwwffiiiiii',
    'iiiiwfffwwfiiiii',
    'iiiifffffffiiiii',
    'iiiwwwffwwwfiiii',
    'iiifffffffffiiii',
    'SSSSSSSNNSSSSSSS',
    'wwwwwwwNNwwwwwww',
    'wwwwwwwwwwwwwwww',
    'wwwwwwwwwwwwwwww',
  ],
  mine: [
    'vvvvvvvvvvvvvvvv',
    'vvvvvvvvvvvvvvvv',
    'vvnnnnnnnnnnnnvv',
    'vvNNNNNNNNNNNNvv',
    'vvnNqqqqqqqqnNvv',
    'vvnNqqqyyqqqnNvv',
    'vvnNqqyYYyqqnNvv',
    'vvnNqqqyyqqqnNvv',
    'vvnNqqqqqqqqnNvv',
    'vvnNqggggggqnNvv',
    'vvnNqgGGGGGqnNvv',
    'vvnNqqGGGGqqnNvv',
    'vvnNqqoqqoqqnNvv',
    'vvTTTTTTTTTTTTvv',
    'vvvTvvTvvTvvTvvv',
    'vvvvvvvvvvvvvvvv',
  ],
  'sand-temple': [
    'ssssssssssssssss',
    'ssssssssssssssss',
    'sssssssttsssssss',
    'ssssssttTTssssss',
    'sssssttttTTTssss',
    'sssttttttTTTTsss',
    'ssTTTTTTTTTTTTss',
    'sssttTqtTqttTsss',
    'sssttTqtTqttTsss',
    'sssttTqtTqttTsss',
    'sssttTqtTqttTsss',
    'sssttTqtTqttTsss',
    'ssttttttttTTTTss',
    'yyyyyyyyyyyyyyyy',
    'yyybyyyyyybyyyyy',
    'yyyyyyyyyyyyyyyy',
  ],
  'ice-temple': [
    'IIIIIIIIIIIIIIII',
    'IIIIIIIIIIIIIIII',
    'IIIIIIIwwIIIIIII',
    'IIIIIIwwSSIIIIII',
    'IIIIIwwwwSSsIIII',
    'IIIwwwwwwSSSsIII',
    'IIssssssssssssII',
    'IIIwSIwSIwSSsIII',
    'IIIwSIwSIwSSsIII',
    'IIIwsIwsIwssiIII',
    'IIIwSIwSIwSSsIII',
    'IIIwSIwSIwSSsIII',
    'IIwwwwwwwwSSSSII',
    'wwwwwwwwwwwwwwww',
    'wwSwwwwwwwSwwwww',
    'wwwwwwwwwwwwwwww',
  ],
  castle: [
    'iiiiiiiiiiiiiiii',
    'iiiiiiiirriiiiii',
    'iiiiiiiirrriiiii',
    'iiiiiiiioiiiiiii',
    'iiiiiigigiGiiiii',
    'iiiiiiggggGiiiii',
    'iigigiggqgGgiGii',
    'iiggGiggqgGggGii',
    'iiggGggggGGggGii',
    'iigqGgggggGgqGii',
    'iiggGggqqgGggGii',
    'iiggGgqqqqGggGii',
    'iiggGgqqqqGggGii',
    'FFFFFFTTTTFFFFFF',
    'FFFFFFFTTFFFFFFF',
    'FFFFFFFFFFFFFFFF',
  ],
};

const ink = (letter) => [0, 2, 4].map((at) => parseInt(INKS[letter].slice(at, at + 2), 16)).concat(255);

function draw(lines) {
  const picture = createImage(16, 16);
  lines.forEach((line, y) => [...line].forEach((letter, x) => {
    if (letter !== '.') setPixel(picture, x, y, ink(letter));
  }));
  return picture;
}

/** Cuts a picture round, with a dark edge. */
function round(picture) {
  const shape = crop(insects, 0, 48, 16, 16);
  const isInside = (x, y) => getPixel(shape, x, y)[3] === 255;
  const symbol = createImage(16, 16);
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      if (!isInside(x, y)) continue;
      const isEdge = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => !isInside(x + dx, y + dy));
      setPixel(symbol, x, y, isEdge ? ink('k') : getPixel(picture, x, y));
    }
  }
  return symbol;
}

const sheet = createImage(16 * CELL, 2 * CELL + 16);
PORTRAITS.forEach((portrait, column) => {
  paste(sheet, portrait, column * CELL, 0);
  paste(sheet, outlineOf(portrait), column * CELL, CELL);
});
[draw(BOOK), draw(STAR), ...Object.values(PLACES).map((lines) => round(draw(lines))), draw(SMALL_STAR)].forEach((symbol, column) => {
  paste(sheet, symbol, column * 16, 2 * CELL);
});
writeFileSync(`${TILESETS}/z4kids/bestiary.png`, encodePng(sheet));
