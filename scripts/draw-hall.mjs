// Draws the rooms of the castle where people live: tiled floor and stages, walls of cut stone, burning candles.
//   node scripts/draw-hall.mjs
// Starts with `castle.png` and keeps its frame numbers, so walls, stairs and gates fit as in every cave.
// What makes a cellar of it is replaced by pixels of `interior.png` and `cave.png`.
import { readFileSync, writeFileSync } from 'node:fs';
import { decodePng, encodePng } from './png.mjs';

const TILE = 16;
const COLUMNS = 40;
const SHEETS = 'src/content/tilesets';

const read = (file) => decodePng(readFileSync(`${SHEETS}/${file}.png`));
const interior = read('armm1998/interior');
const cave = read('armm1998/cave');
const sheet = read('z4kids/castle');

const pixel = (image, frame, x, y) => ((Math.floor(frame / COLUMNS) * TILE + y) * image.width + (frame % COLUMNS) * TILE + x) * 4;
const bytes = (hex) => [0, 2, 4].map((from) => parseInt(hex.slice(from, from + 2), 16));
const hexOf = (data, at) => [...data.subarray(at, at + 3)].map((value) => value.toString(16).padStart(2, '0')).join('');

/** Replaces a frame by one of another sheet. `recolor` swaps colors, `keeps` names pixels that stay. */
function copy(image, from, to, recolor = {}, keeps = () => false) {
  for (let y = 0; y < TILE; y++) {
    for (let x = 0; x < TILE; x++) {
      if (keeps(x, y)) continue;
      const source = pixel(image, from, x, y);
      const color = [...image.data.subarray(source, source + 4)];
      const other = recolor[hexOf(image.data, source)];
      sheet.data.set(other ? [...bytes(other), color[3]] : color, pixel(sheet, to, x, y));
    }
  }
}

// The darkness around the rooms stays the one of the castle, otherwise it would change from room to room.
const NIGHT = hexOf(sheet.data, pixel(sheet, 42, 8, 8));
const dark = { [hexOf(interior.data, pixel(interior, 42, 8, 8))]: NIGHT };
for (const frame of [1, 2, 3, 4, 5, 41, 42, 43, 44, 45, 81, 82, 83]) copy(interior, frame, frame, dark);

// Floor, also where a cave has pebbles: here somebody sweeps. Its dark tiles come closer to the
// light ones, otherwise small things get lost on it.
const CALM = { '786860': '9c8880', c8b8b8: 'b8a59f', a89080: 'c4b2aa', '464b57': '7d6a68' };
for (const frame of [0, 265, 266, 267]) copy(interior, 0, frame, CALM);

// Wall, upper and lower row, with its two variants.
for (const [upper, lower] of [[122, 202], [268, 308], [269, 309]]) {
  copy(interior, 246, upper);
  copy(interior, 326, lower);
}

// Stages: a floor of cool stone in front of the warm one, their face like the wall. The outline stays.
const STONE = { '786860': '8d90a0', c8b8b8: 'a9acba', a89080: 'b8bbc6', '464b57': '6c6f82' };
const EDGE = TILE - 1;
[20, 60, 100].forEach((first, row) => {
  [0, 1, 2].forEach((column) => {
    const isOutline = (x, y) =>
      (column === 0 && x === 0) || (column === 2 && x === EDGE) || (row === 0 && y === 0) || (row === 2 && y === EDGE);
    copy(interior, 0, first + column, STONE, isOutline);
  });
});
for (const [first, wall] of [[140, 246], [180, 326]]) {
  [0, 1, 2].forEach((column) => {
    copy(interior, wall, first + column, {}, (x) => (column === 0 && x === 0) || (column === 2 && x === EDGE));
  });
}

// Candles that burn.
for (const frame of [200, 240]) copy(cave, frame, frame);

writeFileSync(`${SHEETS}/z4kids/hall.png`, encodePng(sheet));
