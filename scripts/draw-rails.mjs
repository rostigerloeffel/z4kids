// Draws the rails that lead up and down, the curves and the tunnels in `cavern.png`. They are as wide as the wheels of the carts.
//   node scripts/draw-rails.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { URL } from 'node:url';
import { createImage, crop, getPixel, paste, setPixel } from './art/shade.mjs';
import { decodePng, encodePng } from './png.mjs';

const SHEET = new URL('../src/content/tilesets/z4kids/cavern.png', import.meta.url);
const SIZE = 16;
const RAIL = [[205, 210, 214, 255], [108, 117, 132, 255], [32, 23, 41, 255]];
const DARK = [[32, 23, 41, 255], [48, 35, 50, 255]];
const WORN = [143, 155, 168, 255];
const WOOD = [[121, 88, 79, 255], [148, 120, 92, 255], [86, 58, 63, 255]];
/** Middle of the two rails, seen from above and lying across. Across they are closer together. */
const DOWN = [3, 12];
const ACROSS = [5, 11];

function upright() {
  const tile = createImage(SIZE, SIZE);
  for (const top of [1, 6, 11]) {
    for (let x = 1; x < 15; x++) {
      const isDark = (x * 5 + top) % 7 < 2;
      setPixel(tile, x, top, WOOD[0]);
      setPixel(tile, x, top + 1, isDark ? WOOD[0] : WOOD[1]);
      setPixel(tile, x, top + 2, x > 12 ? RAIL[2] : WOOD[2]);
    }
  }
  for (const middle of DOWN) {
    for (let y = 0; y < SIZE; y++) {
      const isWorn = y % 7 > 4;
      [isWorn ? WORN : RAIL[0], RAIL[1], RAIL[2]].forEach((color, index) => setPixel(tile, middle - 1 + index, y, color));
    }
  }
  return tile;
}

/** Joins the side edge `toRight` with the edge below or above. The corner between them is the middle of the curve. */
function curve(toRight, toBottom) {
  const tile = createImage(SIZE, SIZE);
  const put = (x, y, color) => {
    if (x >= 0 && y >= 0 && x < SIZE && y < SIZE) setPixel(tile, x, y, color);
  };
  const [cornerX, cornerY] = [toRight ? SIZE : -1, toBottom ? SIZE : -1];
  const [signX, signY] = [toRight ? -1 : 1, toBottom ? -1 : 1];
  const at = (angle, reachX, reachY) => [Math.round(cornerX + signX * Math.cos(angle) * reachX), Math.round(cornerY + signY * Math.sin(angle) * reachY)];
  const far = { x: Math.max(...DOWN.map((x) => Math.abs(x - cornerX))), y: Math.max(...ACROSS.map((y) => Math.abs(y - cornerY))) };
  const near = { x: Math.min(...DOWN.map((x) => Math.abs(x - cornerX))), y: Math.min(...ACROSS.map((y) => Math.abs(y - cornerY))) };
  for (const angle of [0.26, 0.79, 1.31]) {
    for (let share = -0.2; share <= 1.2; share += 0.04) {
      const [x, y] = at(angle, near.x + (far.x - near.x) * share, near.y + (far.y - near.y) * share);
      put(x, y + 1, WOOD[2]);
      put(x + 1, y + 1, WOOD[2]);
    }
    for (let share = -0.2; share <= 1.2; share += 0.04) {
      const [x, y] = at(angle, near.x + (far.x - near.x) * share, near.y + (far.y - near.y) * share);
      put(x, y, WOOD[1]);
      put(x + 1, y, WOOD[0]);
    }
  }
  for (const [shift, color] of [[1, RAIL[2]], [0, RAIL[1]], [-1, RAIL[0]]]) {
    for (const { x: reachX, y: reachY } of [far, near]) {
      for (let angle = -0.1; angle <= Math.PI / 2 + 0.1; angle += 0.02) {
        const [x, y] = at(Math.min(Math.PI / 2, Math.max(0, angle)), reachX, reachY);
        // Thick to the side where it runs down, thick to the bottom where it lies across.
        if (angle < Math.PI / 4) put(x + shift, y, color);
        else put(x, y + shift, color);
      }
    }
  }
  // Up to the edge, so that it meets the next tile.
  for (const x of DOWN) for (const y of [toBottom ? SIZE - 1 : 0]) RAIL.forEach((color, index) => put(x - 1 + index, y, color));
  for (const y of ACROSS) for (const x of [toRight ? SIZE - 1 : 0]) RAIL.forEach((color, index) => put(x, y - 1 + index, color));
  return tile;
}

const sheet = decodePng(readFileSync(SHEET));
const replace = (frame, tile) => {
  const [left, top] = [(frame % 16) * SIZE, Math.floor(frame / 16) * SIZE];
  for (let y = 0; y < SIZE; y++) for (let x = 0; x < SIZE; x++) setPixel(sheet, left + x, top + y, getPixel(tile, x, y));
};
replace(1, upright());
const [fromRight, fromLeft] = [curve(true, false), curve(false, false)];
/** Both curves on top of the rails that lie across. */
function junction() {
  const tile = crop(sheet, 0, 0, SIZE, SIZE);
  // Iron lies on top of wood, wherever it comes from.
  const rank = ([red, , , alpha]) => (alpha === 0 ? 4 : [RAIL[0][0], WORN[0]].includes(red) ? 0 : red === RAIL[1][0] ? 1 : red === RAIL[2][0] ? 2 : 3);
  for (const way of [fromRight, fromLeft]) {
    for (let y = 0; y < SIZE; y++) {
      for (let x = 0; x < SIZE; x++) if (rank(getPixel(way, x, y)) < rank(getPixel(tile, x, y))) setPixel(tile, x, y, getPixel(way, x, y));
    }
  }
  return tile;
}

/** Three tiles wide: posts and a beam from the timber next to it, between them the dark. */
function tunnel() {
  const [posts, dark] = [createImage(3 * SIZE, 2 * SIZE), createImage(3 * SIZE, 2 * SIZE)];
  const timber = crop(sheet, 6 * SIZE, 0, 4 * SIZE, 2 * SIZE);
  const [left, right] = [3, 44];
  for (let y = 5; y < 2 * SIZE; y++) {
    for (let x = left; x <= right; x++) setPixel(dark, x, y, y > 26 ? DARK[1] : DARK[0]);
  }
  // Worn stone at the bottom leads out of the dark.
  for (let x = left; x <= right; x++) if (scatter(x) > 1) setPixel(dark, x, 26, DARK[1]);
  for (let y = 0; y < 2 * SIZE; y++) {
    for (let x = 0; x < 24; x++) {
      const [first, last] = [getPixel(timber, x, y), getPixel(timber, 63 - x, y)];
      if (first[3] === 255) setPixel(posts, x, y, first);
      if (last[3] === 255) setPixel(posts, 47 - x, y, last);
    }
  }
  return [posts, dark];
}

const scatter = (x) => (x * 7) % 5;
const grown = createImage(sheet.width, 8 * SIZE);
replace(16, fromRight);
replace(17, fromLeft);
replace(18, junction());
paste(grown, sheet, 0, 0);
tunnel().forEach((picture, index) => {
  for (let y = 0; y < 2 * SIZE; y++) for (let x = 0; x < 3 * SIZE; x++) setPixel(grown, index * 3 * SIZE + x, 6 * SIZE + y, getPixel(picture, x, y));
});
writeFileSync(SHEET, encodePng(grown));
