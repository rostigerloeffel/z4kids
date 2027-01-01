// Draws the picture behind the main menu: sky, clouds and the land with the castle, and the cards in front of it.
//   node scripts/draw-panorama.mjs
// Grass, trees and flowers are pixels of `overworld.png`. Sky, clouds and land repeat sideways without a seam.
import { readFileSync, writeFileSync } from 'node:fs';
import { decodePng, encodePng } from './png.mjs';

const TILESETS = 'src/content/tilesets';
const WIDTH = 640;
/** Rows of the land above the ridge of the meadow. */
const RIDGE = 112;
const LAND_HEIGHT = 368;
const SKY = { width: 16, height: 320 };
const CLOUDS_HEIGHT = 96;
const INK = '201729';

const overworld = decodePng(readFileSync(`${TILESETS}/armm1998/overworld.png`));
const blank = (width, height) => ({ width, height, data: new Uint8Array(width * height * 4) });
const wrap = (x, width) => ((x % width) + width) % width;
const rgb = (hex) => [0, 2, 4].map((from) => parseInt(hex.slice(from, from + 2), 16));
function put({ width, height, data }, x, y, hex) {
  if (y >= 0 && y < height) data.set([...rgb(hex), 255], (Math.floor(y) * width + wrap(Math.floor(x), width)) * 4);
}
const save = (name, image) => {
  writeFileSync(`${TILESETS}/z4kids/${name}.png`, encodePng(image));
};

/** The same numbers on every run. */
let seed = 7;
function random() {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
}
const between = (from, to) => from + Math.floor(random() * (to - from + 1));
/** Gentle line that meets itself at the edge. */
const waves = (parts) => (x) => parts.reduce((sum, [count, height, shift]) => sum + height * Math.sin(((x / WIDTH) * count + shift) * 2 * Math.PI), 0);

// The sky gets lighter in steps towards the land. Each step is frayed by one pattern.
const TONES = ['2c66b8', '3478c8', '4490d8', '5ca8e4', '7cc0ee', 'a0d6f4', 'c4e8f6', 'e4f4ee', 'f8f4d8'];
/** Rows of each tone, from the top. */
const BANDS = [90, 42, 38, 34, 30, 26, 22, 18, 20];
const FRAY = [[0, 2], [2, 0], [1, 3], [3, 1]];
const sky = blank(SKY.width, SKY.height);
let top = 0;
TONES.forEach((tone, index) => {
  for (let y = top; y < top + BANDS[index]; y++) for (let x = 0; x < SKY.width; x++) put(sky, x, y, tone);
  // Single pixels of the next tone announce it.
  const next = TONES[index + 1];
  if (next) {
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < SKY.width; x++) {
        const isNext = y < 4 ? y % 2 === 1 && (x + y * 2) % 8 === 0 : FRAY[y % 4][0] === x % 4 || (y > 5 && FRAY[y % 4][1] === x % 4);
        if (isNext) put(sky, x, top + BANDS[index] - 8 + y, next);
      }
    }
  }
  top += BANDS[index];
});
save('title-sky', sky);

// Clouds from balls on a flat bottom: lit from the upper left, blue below.
const clouds = blank(WIDTH, CLOUDS_HEIGHT);
function cloud(left, bottom, balls) {
  const isInside = (x, y) => y <= bottom && balls.some(([bx, by, radius]) => Math.hypot(x - left - bx, (y - bottom + by) * 1.15) < radius);
  const width = Math.max(...balls.map(([x, , radius]) => x + radius));
  const height = Math.max(...balls.map(([, y, radius]) => y + radius));
  for (let y = Math.floor(bottom - height); y <= bottom; y++) {
    for (let x = left - 20; x <= left + width; x++) {
      // The bottom is flat, also where a ball floats above it.
      const row = Math.min(y, bottom - 4);
      if (!isInside(x, y) && !isInside(x, row)) continue;
      const isShaded = !isInside(x + 4, Math.min(y - 2, row)) || y > bottom - 4;
      put(clouds, x, y, y > bottom - 2 ? 'a8d0ee' : isShaded ? 'd8ecf8' : 'ffffff');
    }
  }
}
cloud(40, 62, [[0, 3, 9], [14, 9, 14], [32, 12, 18], [52, 7, 13], [66, 2, 8]]);
cloud(150, 30, [[0, 1, 6], [11, 4, 9], [24, 3, 8], [34, 0, 5]]);
cloud(238, 74, [[0, 2, 8], [13, 7, 12], [29, 4, 10], [42, 1, 6]]);
cloud(330, 46, [[0, 3, 9], [15, 10, 15], [35, 9, 14], [52, 14, 15], [70, 5, 12], [84, 1, 7]]);
cloud(470, 24, [[0, 1, 6], [10, 4, 8], [22, 1, 6]]);
cloud(540, 68, [[0, 2, 8], [13, 8, 13], [31, 6, 12], [46, 1, 7]]);
save('title-clouds', clouds);

const land = blank(WIDTH, LAND_HEIGHT);
const MIDDLE = WIDTH / 2;

/** Mountains far away: lit from the left, with snow on the higher ones. */
function mountains(peaks, [light, dark, edge], snowDepth, rough) {
  const jag = Array.from({ length: WIDTH }, () => between(0, rough));
  // The lower ones stand in front.
  for (const [at, height, slope] of [...peaks].sort(([, a], [, b]) => b - a)) {
    for (let x = 0; x < WIDTH; x++) {
      const distance = wrap(x - at + MIDDLE, WIDTH) - MIDDLE;
      const crest = Math.round(RIDGE - height + Math.abs(distance) * slope - Math.sin(distance * 0.55 + at) * 1.5);
      for (let y = crest; y < RIDGE + 14; y++) {
        const depth = y - (RIDGE - height);
        // The edge between light and shadow winds down from the top.
        const isLit = distance < Math.round(Math.sin(depth * 0.35) * 2 + Math.sin(depth * 0.13) * 3);
        const isSnow = depth < snowDepth + jag[x] + Math.abs(distance % 5);
        put(land, x, y, y === crest ? edge : isSnow ? (isLit ? 'ffffff' : 'c0d8f0') : isLit ? light : dark);
      }
    }
  }
}
mountains(
  [[20, 66, 0.95], [88, 84, 1.05], [150, 58, 0.9], [214, 76, 1], [262, 62, 0.95], [392, 72, 0.95], [448, 92, 1.1], [512, 64, 0.95], [576, 80, 1]],
  ['98b8e0', '7c9cd0', '6c8cc4'], 18, 3,
);
mountains(
  [[50, 40, 0.6], [128, 34, 0.5], [190, 44, 0.62], [280, 32, 0.5], [420, 38, 0.55], [490, 46, 0.64], [560, 34, 0.5], [618, 42, 0.6]],
  ['6ca4b4', '5890a8', '4c8098'], -99, 0,
);

/** Round crowns side by side, a forest from afar. */
function forest(line, [light, middle, dark], size) {
  for (let x = 0; x < WIDTH; x += size) {
    const [radius, left] = [size - 1 + between(0, 2), x + between(0, 2)];
    const bottom = Math.round(RIDGE - line(x));
    for (let dy = -radius; dy < 40; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const isCrown = dy <= 0 && Math.hypot(dx, dy) < radius;
        if (!isCrown && dy <= 0) continue;
        const isEdge = dy <= 0 && Math.hypot(dx, dy) >= radius - 1;
        const isLit = Math.hypot(dx + radius * 0.3, dy + radius * 0.45) < radius * 0.5;
        put(land, left + dx, bottom + dy, dy > 0 ? dark : isEdge ? dark : isLit ? light : middle);
      }
    }
  }
}

/** Hill below the castle. */
const HILL = { x: MIDDLE + 26, height: 24, width: 74 };
function hill() {
  for (let x = HILL.x - HILL.width; x <= HILL.x + HILL.width; x++) {
    const share = Math.cos(((x - HILL.x) / HILL.width) * (Math.PI / 2));
    const crest = Math.round(RIDGE - HILL.height * Math.min(1, share * 1.25));
    for (let y = crest; y < RIDGE + 14; y++) put(land, x, y, y === crest ? '8cd070' : x > HILL.x + 30 - (y - crest) ? '4c9c58' : '64b45c');
  }
  // The way up to the gate
  for (let y = RIDGE - HILL.height + 1; y < RIDGE + 14; y++) {
    const down = y - (RIDGE - HILL.height);
    const way = HILL.x - 2 + Math.round(Math.sin(down * 0.17) * (4 + down * 0.3));
    for (let x = way; x < way + 3 + Math.floor(down / 9); x++) put(land, x, y, x === way ? 'b09468' : 'd8bc88');
  }
}

const STONE = { light: 'e4e8f0', middle: 'c0c8dc', dark: '949cbc', edge: '585c84' };
const ROOF = { light: 'e87058', middle: 'cc4848', dark: '983448', edge: '58284c' };
function block(left, width, topRow, bottom, hasBattlements) {
  for (let y = topRow; y < bottom; y++) {
    for (let x = left; x < left + width; x++) {
      if (hasBattlements && y < topRow + 3 && (x - left) % 4 === 3) continue;
      const isEdge = x === left || x === left + width - 1 || y === topRow;
      const share = (x - left) / width;
      const isJoint = (y * 7 + x * 3) % 23 === 0;
      put(land, x, y, isEdge ? STONE.edge : share < 0.35 ? STONE.light : share > 0.72 || isJoint ? STONE.dark : STONE.middle);
    }
  }
}
function roof(left, width, tip, bottom) {
  const middle = left + (width - 1) / 2;
  for (let y = tip; y < bottom; y++) {
    const half = ((y - tip + 1) / (bottom - tip)) * (width / 2);
    for (let x = Math.ceil(middle - half); x <= middle + half; x++) {
      const isEdge = x - 1 < middle - half || x + 1 > middle + half || y === bottom - 1;
      put(land, x, y, isEdge ? ROOF.edge : x < middle - half * 0.2 ? ROOF.light : x > middle + half * 0.45 ? ROOF.dark : ROOF.middle);
    }
  }
}
function opening(x, y, width, height, color) {
  for (let dy = 0; dy < height; dy++) {
    for (let dx = 0; dx < width; dx++) if (dy > 0 || width < 4 || (dx > 0 && dx < width - 1)) put(land, x + dx, y + dy, color);
  }
}
function castle() {
  const ground = RIDGE - HILL.height + 3;
  const left = HILL.x - 27;
  // Keep behind, then the corner towers, in front of them the wall with the gate.
  block(left + 18, 17, ground - 40, ground, false);
  roof(left + 15, 23, ground - 58, ground - 39);
  block(left + 9, 10, ground - 30, ground, false);
  roof(left + 7, 14, ground - 44, ground - 29);
  block(left + 35, 10, ground - 33, ground, false);
  roof(left + 33, 14, ground - 48, ground - 32);
  block(left + 4, 46, ground - 15, ground, true);
  block(left, 11, ground - 23, ground + 1, true);
  block(left + 43, 11, ground - 23, ground + 1, true);
  opening(left + 23, ground - 10, 8, 10, '40304c');
  for (const [x, y] of [[25, -34], [25, -25], [13, -24], [39, -27], [4, -15], [48, -15]]) opening(left + x, ground + y, 2, 4, 'fcd868');
}

forest(waves([[5, 4, 0.1], [11, 2, 0.4]]), ['70b894', '54a088', '408878'], 7);
hill();
castle();
forest((x) => 2 + waves([[4, 3, 0.6], [9, 2, 0.2]])(x) - 9 * Math.exp(-(((x - MIDDLE - 10) / 46) ** 2)), ['68c058', '48a04c', '30804c'], 9);

// The meadow in front
const TILE = 16;
const source = (column, row, x, y) => {
  const at = ((row * TILE + y) * overworld.width + column * TILE + x) * 4;
  return overworld.data.subarray(at, at + 4);
};
const ridge = waves([[3, 2, 0.15], [7, 1.5, 0.55], [1, 2, 0.3]]);
const BLADES = [2, 1, 0, 1, 2, 2, 1, 2];
for (let x = 0; x < WIDTH; x++) {
  const crest = Math.round(RIDGE + ridge(x)) - 1 + BLADES[x % BLADES.length];
  for (let y = crest; y < LAND_HEIGHT; y++) {
    const pixel = source(0, 0, x % TILE, y % TILE);
    land.data.set(pixel, (y * WIDTH + x) * 4);
    if (y < crest + 2) put(land, x, y, y === crest ? '2c8c40' : '80e060');
  }
}
/** Copies a picture from the tiles of the world, half transparent shadows included. */
function stamp(frame, columns, rows, left, bottom) {
  const [column, row] = [frame % 40, Math.floor(frame / 40)];
  for (let y = 0; y < rows * TILE; y++) {
    for (let x = 0; x < columns * TILE; x++) {
      const [r, g, b, alpha] = source(column, row, x, y);
      const target = (bottom - rows * TILE + y) * WIDTH + wrap(left + x, WIDTH);
      if (alpha === 0 || target < 0) continue;
      const under = land.data.subarray(target * 4, target * 4 + 4);
      const share = under[3] === 0 ? 1 : alpha / 255;
      land.data.set([r, g, b].map((value, index) => Math.round(value * share + under[index] * (1 - share))).concat(255), target * 4);
    }
  }
}
const TREE = [645, 2, 2];
const BUSH = [562, 1, 1];
const SMALL = [[321, 1, 1], [443, 1, 1], [482, 1, 1], [483, 1, 1]];
// Flowers everywhere, the cards cover most of them.
for (let index = 0; index < 150; index++) stamp(...SMALL[index % SMALL.length], between(0, WIDTH - 1), RIDGE + 26 + between(0, LAND_HEIGHT - RIDGE - 28));
// The wood opens in the middle, where the cards are.
const trees = [];
for (let row = 0; row < 15; row++) {
  for (const side of [-1, 1]) {
    for (let column = 0; column < 7; column++) {
      const away = 112 + column * 29 + (row % 2) * 13 + between(-3, 3) + (row < 2 ? 10 - row * 4 : 0);
      if (away < WIDTH / 2 - 14) trees.push([MIDDLE + side * away - 16, RIDGE + 16 + row * 17 + between(-3, 3)]);
    }
  }
}
trees.sort(([, a], [, b]) => a - b).forEach(([x, y]) => {
  if (y <= LAND_HEIGHT) stamp(...TREE, x, y);
});
for (const [x, y] of [[-62, 22], [-50, 27], [50, 22], [86, 21], [98, 27], [-98, 30], [-86, 24]]) stamp(...BUSH, MIDDLE + x - 8, RIDGE + y);
save('title-land', land);

// Cards: parchment in a wooden frame, in a golden one for the chosen card, and a pale one for a free place.
const CARD = 24;
const cards = blank(3 * CARD, CARD);
const LOOKS = [
  { frame: ['d89858', 'a86838', '78442c'], paper: ['fff6dc', 'f4e4bc', 'dcc494'] },
  { frame: ['fff0a0', 'f8c040', 'c07828'], paper: ['ffffff', 'fff4d4', 'f0dca8'] },
  { frame: ['a88468', '846048', '5c4038'], paper: ['d0c0a8', 'c4b294', 'a8947c'] },
];
LOOKS.forEach(({ frame: [light, middle, dark], paper: [shine, body, shade] }, index) => {
  const last = CARD - 1;
  for (let y = 0; y < CARD; y++) {
    for (let x = 0; x < CARD; x++) {
      const [side, edge] = [Math.min(x, last - x), Math.min(y, last - y)];
      if (side + edge < 2) continue;
      const isInk = side === 0 || edge === 0 || side + edge === 2 || y >= last - 1;
      const depth = Math.min(side, y, last - 1 - y);
      const isCorner = side < 5 && Math.min(y, last - 2 - y) < 5 && side + Math.min(y, last - 2 - y) < 7;
      const color = isInk
        ? INK
        : depth < 4 || isCorner
          ? depth === 1 && (y < 3 || x < 3) ? light : depth === 3 || x === last - 1 || y === last - 2 ? dark : middle
          : y === 4 || x === 4 ? shade : y === 5 ? shine : body;
      put(cards, index * CARD + x, y, color);
    }
  }
});
save('title-cards', cards);

// Flag on the highest tower, in four steps of waving.
const FLAG = { width: 16, height: 16, steps: 4 };
const flags = blank(FLAG.width * FLAG.steps, FLAG.height);
for (let step = 0; step < FLAG.steps; step++) {
  for (let y = 0; y < FLAG.height; y++) put(flags, step * FLAG.width + 2, y, '6c4c40');
  for (let x = 3; x < 14; x++) {
    const shift = Math.round(Math.sin(((x - 3) / 10 - step / FLAG.steps) * 2 * Math.PI) * (x / 12));
    for (let y = 0; y < 6; y++) put(flags, step * FLAG.width + x, 2 + y + shift, y === 0 ? 'f8d058' : y === 5 ? 'c07828' : shift < 0 ? 'f8d058' : 'f0b030');
  }
}
save('title-flag', flags);
