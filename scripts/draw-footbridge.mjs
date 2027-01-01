// Cuts the ends and edges of the stone footbridges out of the paving and writes them into all cave sheets.
//   node scripts/draw-footbridge.mjs
// On the banks the paving runs out in whole stones, beside the abyss it gets a dark outline.
import { readFileSync, writeFileSync } from 'node:fs';
import { decodePng, encodePng } from './png.mjs';

const TILE = 16;
const COLUMNS = 40;
const SHEETS = ['mine', 'grotto', 'roots', 'ice', 'icetemple', 'sandstone', 'crystal', 'castle', 'hall'];
/** The paving by row and column, see `FOOTBRIDGE_FRAMES`. */
const PAVING = [263, 264, 303, 304];
/** First of four frames per bank, then the three outlines and the two halves of the face, see `FOOTBRIDGE_BANKS`. */
const BANKS = 371;
const OUTLINES = 387;
const HALVES = 390;
/** Face of the rock below a bridge, see `FOOTBRIDGE_EDGE`. */
const FACE = 18;
/** So far from the bridge a stone may begin, per bank. No abyss may show between the path and the rim. */
const REACH = [10, 10, 12, 12];
/** So many pixels the corners at the end of the path are cut off, otherwise it ends in a straight line. */
const ROUNDING = 3;
const OUTLINE_SHADE = 0.55;

/** Distance from the bridge, which lies south, north, east or west of the bank. */
const DISTANCES = [(x, y) => TILE - 1 - y, (x, y) => y, (x) => TILE - 1 - x, (x) => x];
/** Edges beside the abyss: west, east and north. */
const EDGES = [(x) => x === 0, (x) => x === TILE - 1, (x, y) => y === 0];

const STEPS = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy]));
const isInside = (x, y) => x >= 0 && y >= 0 && x < TILE && y < TILE;

/** Groups the pixels of a tile into stones. The joints have a color of their own. */
function stonesOf(isJoint) {
  const seen = new Set();
  const stones = [];
  for (let start = 0; start < TILE * TILE; start++) {
    const stone = [];
    const open = [start];
    while (open.length > 0) {
      const at = open.pop();
      const [x, y] = [at % TILE, Math.floor(at / TILE)];
      if (seen.has(at) || isJoint(x, y)) continue;
      seen.add(at);
      stone.push([x, y]);
      for (const [dx, dy] of STEPS) {
        if (Math.abs(dx) + Math.abs(dy) === 1 && isInside(x + dx, y + dy)) open.push((y + dy) * TILE + x + dx);
      }
    }
    if (stone.length > 0) stones.push(stone);
  }
  return stones;
}

/** Takes the corners off a stone on the side away from the bridge. */
function rounded(stone, distance, side) {
  const along = ([x, y]) => (side < 2 ? x : y);
  const [from, to] = [Math.min(...stone.map(along)), Math.max(...stone.map(along))];
  const end = Math.max(...stone.map(([x, y]) => distance(x, y)));
  return stone.filter((tile) => {
    const aside = Math.min(along(tile) - from, to - along(tile));
    return aside + end - distance(...tile) >= ROUNDING;
  });
}

for (const name of SHEETS) {
  const file = `src/content/tilesets/z4kids/${name}.png`;
  const sheet = decodePng(readFileSync(file));
  const offset = (frame, x, y) => ((Math.floor(frame / COLUMNS) * TILE + y) * sheet.width + (frame % COLUMNS) * TILE + x) * 4;
  const colorAt = (frame, x, y) => [...sheet.data.subarray(offset(frame, x, y), offset(frame, x, y) + 4)];
  const paint = (frame, colorOf) => {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) sheet.data.set(colorOf(x, y) ?? [0, 0, 0, 0], offset(frame, x, y));
    }
  };
  // The lower right corner of every tile is a joint.
  const joint = colorAt(PAVING[0], TILE - 1, TILE - 1);

  DISTANCES.forEach((distance, side) => {
    PAVING.forEach((source, part) => {
      const isJoint = (x, y) => colorAt(source, x, y).join() === joint.join();
      const kept = new Set(
        stonesOf(isJoint)
          .filter((stone) => Math.min(...stone.map(([x, y]) => distance(x, y))) < REACH[side])
          // Only the last stones, the ones before them lie close together.
          .map((stone) => (stone.some(([x, y]) => distance(x, y) >= TILE - 2) ? rounded(stone, distance, side) : stone))
          .flatMap((stone) => stone.map((tile) => tile.join())),
      );
      const isNearStone = (x, y) => STEPS.some(([dx, dy]) => kept.has([x + dx, y + dy].join()));
      paint(BANKS + side * PAVING.length + part, (x, y) => {
        if (kept.has([x, y].join())) return colorAt(source, x, y);
        return isJoint(x, y) && isNearStone(x, y) ? joint : undefined;
      });
    });
  });
  const outline = joint.map((value, channel) => (channel < 3 ? Math.round(value * OUTLINE_SHADE) : value));
  EDGES.forEach((isEdge, index) => {
    paint(OUTLINES + index, (x, y) => (isEdge(x, y) ? outline : undefined));
  });
  // The rim of the bank covers the other half.
  [(x) => x >= TILE / 2 - 1, (x) => x <= TILE / 2].forEach((isShown, index) => {
    paint(HALVES + index, (x, y) => (isShown(x) ? colorAt(FACE, x, y) : undefined));
  });
  writeFileSync(file, encodePng(sheet));
}
