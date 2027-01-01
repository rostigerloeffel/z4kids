// Draws small burning lights, four pictures each: torches on the wall and candlesticks on tables.
//   node scripts/draw-flames.mjs
// Holder and candle are pixels of `cave.png` and `interior.png`, the flames use the colors of the brazier.
import { readFileSync, writeFileSync } from 'node:fs';
import { decodePng, encodePng } from './png.mjs';

const TILE = 16;
const PICTURES = 4;
const ROWS = 3;
const ORIGINALS = 'src/content/tilesets/armm1998';
const INKS = { j: 'a97a1e', z: 'f8b838', h: 'f8f880', i: 'ffffff' };

/** Six wide, the last row sits in the holder. Every picture leans and licks a little differently. */
const TORCH = [
  ['...j..', '..z...', '..zz..', '.zhzj.', '.zhhz.', 'jzhihz', 'zhiihz', '.hiih.'],
  ['..j...', '......', '..zz..', '.jzhz.', '.zhhz.', 'zhihzj', 'zhiihz', '.hiih.'],
  ['......', '...j..', '...z..', '..zhz.', '.zhhzj', 'jzhihz', 'zhiihz', '.hiih.'],
  ['......', '.j....', '..z...', '.zhz..', 'jzhhz.', 'zhihzj', 'zhiihz', '.hiih.'],
];
/** Four wide. */
const CANDLE = [
  ['..j.', '.zz.', '.hh.', 'zhiz', '.ih.'],
  ['.j..', '.z..', '.hz.', 'zihz', '.ih.'],
  ['....', '..z.', '.zh.', 'zhiz', '.ih.'],
  ['....', '.zj.', '.hh.', 'zihz', '.ih.'],
];

const sheet = { width: PICTURES * TILE, height: ROWS * TILE, data: new Uint8Array(PICTURES * ROWS * TILE * TILE * 4) };
const put = (x, y, color) => sheet.data.set(color, (y * sheet.width + x) * 4);

/** Copies a picture of the original, `keeps` leaves out what does not belong to the holder. */
function copy(image, left, top, height, toX, toY, keeps) {
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < TILE; x++) {
      const at = ((top + y) * image.width + left + x) * 4;
      const color = image.data.subarray(at, at + 4);
      if (color[3] === 255 && keeps(y)) put(toX + x, toY + y, color);
    }
  }
}

function stamp(picture, left, top) {
  picture.forEach((line, y) => {
    [...line].forEach((ink, x) => {
      if (ink !== '.') put(left + x, top + y, [0, 2, 4].map((from) => parseInt(INKS[ink].slice(from, from + 2), 16)).concat(255));
    });
  });
}

const cave = decodePng(readFileSync(`${ORIGINALS}/cave.png`));
const interior = decodePng(readFileSync(`${ORIGINALS}/interior.png`));
/** The still flame of the original ends here, its halo is half transparent. */
const HOLDER_TOP = 15;

for (let picture = 0; picture < PICTURES; picture++) {
  const left = picture * TILE;
  copy(cave, 0, 5 * TILE, 2 * TILE, left, 0, (y) => y >= HOLDER_TOP);
  stamp(TORCH[picture], left + 5, HOLDER_TOP + 1 - TORCH[picture].length);
  copy(interior, 9 * TILE, 11 * TILE, TILE, left, 2 * TILE, () => true);
  stamp(CANDLE[picture], left + 6, 2 * TILE + 1);
}

writeFileSync('src/content/tilesets/z4kids/flames.png', encodePng(sheet));
