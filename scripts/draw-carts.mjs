// Draws the carts behind the engine from the one in the mine: twice full of glowing coal, once empty.
//   node scripts/draw-carts.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { URL } from 'node:url';
import { crop, createImage, getPixel, paste, setPixel } from './art/shade.mjs';
import { decodePng, encodePng } from './png.mjs';

const at = (name) => new URL(`../src/content/tilesets/z4kids/${name}.png`, import.meta.url);
const SIZE = 32;
/** The rim of the cart starts here, above it lies the coal. */
const RIM = 11;
const INK = [32, 23, 41, 255];
const GLOW = [[138, 36, 48, 255], [184, 52, 46, 255], [226, 82, 58, 255], [252, 138, 60, 255], [255, 192, 90, 255]];
const METAL = { light: [146, 161, 185, 255], dark: [73, 77, 100, 255] };
const HOLLOW = { deep: [43, 28, 44, 255], wall: [87, 58, 63, 255] };

const cart = crop(decodePng(readFileSync(at('cavern'))), 4 * 16, 0, SIZE, SIZE);

/** The brighter the coal, the hotter. In the second picture the embers breathe in. */
function full(beat) {
  const picture = crop(cart, 0, 0, SIZE, SIZE);
  for (let y = 0; y < RIM; y++) {
    for (let x = 0; x < SIZE; x++) {
      const [red, green, blue, alpha] = getPixel(cart, x, y);
      if (alpha < 255 || y === RIM - 1 && (x < 2 || x > 29)) continue;
      const light = (red + green + blue) / 3;
      if (light < 38) continue;
      const tone = light > 110 ? 4 : light > 84 ? 3 : light > 58 ? 2 : 1;
      const flicker = (x * 7 + y * 5) % 9 < 3 ? beat : 0;
      setPixel(picture, x, y, GLOW[Math.min(4, tone + flicker)]);
    }
  }
  return picture;
}

/** One looks into it from the front and above: the far rim, the far wall, the dark. */
function empty() {
  const picture = crop(cart, 0, 0, SIZE, SIZE);
  for (let y = 0; y < RIM; y++) for (let x = 0; x < SIZE; x++) setPixel(picture, x, y, [0, 0, 0, 0]);
  const fill = (y, from, to, color) => {
    for (let x = from; x <= to; x++) setPixel(picture, x, y, color);
  };
  fill(3, 4, 27, INK);
  for (const [y, inset] of [[4, 3], [5, 3], [6, 3], [7, 2], [8, 2], [9, 1], [10, 1]]) {
    const [left, right] = [inset, SIZE - 1 - inset];
    fill(y, left, right, INK);
    fill(y, left + 1, right - 1, METAL.dark);
    if (y === 4) fill(y, left + 1, right - 1, METAL.light);
    if (y > 5) fill(y, left + 3, right - 3, y < 8 ? HOLLOW.wall : HOLLOW.deep);
  }
  return picture;
}

const sheet = createImage(3 * SIZE, SIZE);
[full(0), full(1), empty()].forEach((picture, index) => paste(sheet, picture, index * SIZE, 0));
writeFileSync(at('carts'), encodePng(sheet));
