// Draws the carts behind the engine from the one in the mine: twice full of glowing coal, once empty.
// The first three from the side, the others from the front, for a train that drives up or down.
// The second sheet shows the boss in its cart: twice from the front, stunned, from the side, stunned, from behind.
//   node scripts/draw-carts.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { URL } from 'node:url';
import { addShadow, crop, createImage, getPixel, paste, setPixel } from './art/shade.mjs';
import { decodePng, encodePng } from './png.mjs';

const at = (name) => new URL(`../src/content/tilesets/z4kids/${name}.png`, import.meta.url);
const SIZE = 32;
/** The rim of the cart starts here, above it lies the coal. */
const RIM = 11;
/** From here on down there are wheels. */
const WHEELS = 21;
const INK = [32, 23, 41, 255];
const GLOW = [[138, 36, 48, 255], [184, 52, 46, 255], [226, 82, 58, 255], [252, 138, 60, 255], [255, 192, 90, 255]];
const METAL = { light: [146, 161, 185, 255], dark: [73, 77, 100, 255] };
const PLANK = { light: [148, 120, 92, 255], dark: [86, 58, 63, 255] };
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

/** Seen from the front it is narrower: the calm middle is left out, and of the wheels only the treads are to be seen. */
function fromFront(picture) {
  const front = createImage(SIZE, SIZE);
  const [skipped, left] = [8, 4];
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE - skipped; x++) {
      const source = x < 12 ? x : x + skipped;
      if (y < WHEELS) setPixel(front, left + x, y, getPixel(picture, source, y));
    }
  }
  const fill = (x, y, width, height, color) => {
    for (let dy = 0; dy < height; dy++) for (let dx = 0; dx < width; dx++) setPixel(front, x + dx, y + dy, color);
  };
  const [first, last] = [left + 2, left + SIZE - skipped - 3];
  fill(first + 1, WHEELS, last - first - 1, 2, PLANK.light);
  fill(first + 1, WHEELS + 2, last - first - 1, 1, PLANK.dark);
  fill(first + 1, WHEELS + 3, last - first - 1, 1, INK);
  // As far apart as the rails in `draw-rails.mjs`.
  for (const x of [9, 18]) {
    fill(x, WHEELS, 5, 9, INK);
    fill(x + 1, WHEELS + 1, 3, 7, METAL.dark);
    fill(x + 1, WHEELS + 1, 1, 6, METAL.light);
    setPixel(front, x + 2, WHEELS + 3, METAL.light);
    setPixel(front, x + 2, WHEELS + 6, METAL.light);
  }
  addShadow(front, 16.5, WHEELS + 8.5, 10, 2);
  return front;
}

/** The boss looks out of a cart of its own: the far rim behind it, the near wall in front of it. */
const RIDER = { width: 48, height: 60 };
const CART_AT = { x: 8, y: 28 };
/** Of the boss itself, without its wheels, this much is used. Its belly rests on the rim. */
const BODY = { rows: 37, drop: 3 };
const bosses = decodePng(readFileSync(at('bosses')));
const ENGINE_ROW = 5;

function rider(column, row, cartPicture) {
  const picture = createImage(RIDER.width, RIDER.height);
  paste(picture, cartPicture, CART_AT.x, CART_AT.y);
  paste(picture, crop(bosses, column * 48, row * 48, 48, BODY.rows), 0, BODY.drop);
  paste(picture, crop(cartPicture, 0, RIM - 1, SIZE, SIZE - RIM + 1), CART_AT.x, CART_AT.y + RIM - 1);
  return picture;
}

const pictures = [full(0), full(1), empty()];
const sheet = createImage(6 * SIZE, SIZE);
[...pictures, ...pictures.map(fromFront)].forEach((picture, index) => paste(sheet, picture, index * SIZE, 0));
writeFileSync(at('carts'), encodePng(sheet));

const [side, front] = [empty(), fromFront(empty())];
const riders = [
  rider(0, ENGINE_ROW, front), rider(1, ENGINE_ROW, front), rider(3, ENGINE_ROW, front),
  rider(2, ENGINE_ROW + 1, side), rider(3, ENGINE_ROW + 1, side), rider(4, ENGINE_ROW + 1, front),
];
const riderSheet = createImage(riders.length * RIDER.width, RIDER.height);
riders.forEach((picture, index) => paste(riderSheet, picture, index * RIDER.width, 0));
writeFileSync(at('riders'), encodePng(riderSheet));
