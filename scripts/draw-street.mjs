// Draws streets and squares into the sheets of all lands: single stones with grass between them for the
// streets, big flagstones with sand between them for the squares, and the stone edge of a quay.
//   node scripts/draw-street.mjs
// The pattern repeats after two tiles in both directions. Every stone lies completely on the street or is missing.
import { readFileSync, writeFileSync } from 'node:fs';
import { decodePng, encodePng } from './png.mjs';

const TILE = 16;
const SHEET_COLUMNS = 40;
const TILESETS = 'src/content/tilesets';
const SHEETS = ['armm1998/overworld', 'z4kids/snow', 'z4kids/desert', 'z4kids/autumn'];
/** Side of the pattern in pixels. */
const SIZE = 2 * TILE;
/** How far a street reaches onto the tiles around it. */
const REACH = TILE / 2;

/** `full` and `edges` name the frames of each part of the pattern, `edges` the first one of twelve. */
const PAVINGS = [
  {
    rows: 4,
    perRow: 4,
    joint: 1.5,
    radius: 5,
    gap: 7,
    blocks: [[1184, 1185], [1224, 1225], [1402, 1403], [1415, 1416]],
    colors: [
      { light: 'e0d4bc', base: 'c8b89c', dark: 'a09080' },
      { light: 'd4ccc0', base: 'b8aea4', dark: '948a88' },
      { light: 'e8d8b4', base: 'd0ba90', dark: 'a89070' },
    ],
  },
  {
    rows: 4,
    perRow: 3,
    joint: 1.4,
    radius: 20,
    sand: 'a08c74',
    blocks: [[1368, 1268], [1369, 1308], [1370, 1348], [1371, 1428]],
    colors: [
      { light: 'e0d4c0', base: 'ccbca4', dark: 'b4a08a' },
      { light: 'dcd0c0', base: 'c4b8a8', dark: 'aa9c8e' },
      { light: 'e8d8b8', base: 'd4c09c', dark: 'b8a07e' },
    ],
  },
];
const SHADOW = [0x20, 0x17, 0x29, 102];

/** Which of the tiles around it belong to the street, in the order of `streetFrames` in `terrain.ts`. */
const SHAPES = ['full', 'n', 'e', 's', 'w', 'corner-ne', 'corner-se', 'corner-sw', 'corner-nw', 'ne', 'se', 'sw', 'nw'];

const colorOf = (hex) => [0, 2, 4].map((from) => parseInt(hex.slice(from, from + 2), 16)).concat(255);
/** Fixed value from 0 to 1. */
function chance(seed) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

/** Middle of every stone: a loose grid, every second row is shifted. */
const stonesOf = ({ rows, perRow, colors, gap }) => Array.from({ length: rows * perRow }, (_, index) => {
  const row = Math.floor(index / perRow);
  const shift = (row % 2) * 0.5 + chance(row + 60) * 0.3;
  return {
    x: ((((index % perRow) + shift + (chance(index) - 0.5) * 0.42) * SIZE) / perRow + SIZE) % SIZE,
    y: (((row + 0.5 + (chance(index + 30) - 0.5) * 0.35) * SIZE) / rows + SIZE) % SIZE,
    color: colors[Math.floor(chance(index + 90) * colors.length)],
    isMissing: index === gap,
  };
});

/** The stone on a pixel of the endless pattern with the position of its middle, nothing in the joints. */
function stoneAt({ stones, joint, radius }, x, y) {
  const near = stones
    .flatMap((stone) =>
      [-1, 0, 1].flatMap((dx) =>
        [-1, 0, 1].map((dy) => {
          const [left, top] = [Math.floor(x / SIZE) + dx, Math.floor(y / SIZE) + dy];
          const center = { x: stone.x + left * SIZE, y: stone.y + top * SIZE };
          // Stones are a little wider than high.
          return { stone, center, distance: Math.hypot((x + 0.5 - center.x) * 0.9, y + 0.5 - center.y) };
        }),
      ),
    )
    .sort((a, b) => a.distance - b.distance);
  const [first, second] = near;
  const isJoint = second.distance - first.distance < joint || first.distance > radius;
  return first.stone.isMissing ? undefined : { ...first, isJoint };
}

/** Whether a point around the tile from 0 to 16 lies on the street. */
function isStreet(shape, x, y) {
  if (shape === 'full') return true;
  const sides = { n: y < REACH, s: y >= TILE - REACH, w: x < REACH, e: x >= TILE - REACH };
  const names = [...shape.replace('corner-', '')];
  return shape.startsWith('corner') ? names.every((side) => sides[side]) : names.some((side) => sides[side]);
}

function pixelOf(paving, shape, left, top, x, y) {
  const laid = (px, py) => {
    const found = stoneAt(paving, left + px, top + py);
    return found && (!found.isJoint || paving.sand) && isStreet(shape, found.center.x - left, found.center.y - top) ? found : undefined;
  };
  const here = laid(x, y);
  const isSand = (px, py) => laid(px, py)?.isJoint === true;
  const isSame = (px, py) => !isSand(px, py) && laid(px, py)?.center.x === here?.center.x && laid(px, py)?.center.y === here?.center.y;
  if (here?.isJoint) return colorOf(paving.sand);
  if (!here) return laid(x, y - 1) ?? laid(x - 1, y) ? SHADOW : [0, 0, 0, 0];
  const { light, base, dark } = here.stone.color;
  if (!isSame(x, y + 1) || !isSame(x + 1, y)) return colorOf(dark);
  if (!isSame(x, y - 1) || !isSame(x - 1, y)) return colorOf(light);
  const grain = chance((left + x) * 3.7 + (top + y) * 17.3);
  return colorOf(grain < 0.06 ? dark : grain > 0.86 ? light : base);
}

/** First of the twelve frames of a quay, in the order of `SHORES`. */
const QUAY = 1372;
const COPING = 5;
const FACE = 4;
/** Where the water begins in each frame. The lines cover the foam of the natural shore. */
const north = (x, y) => y < 3;
const west = (x) => x < 3;
const south = (x, y) => y > 10;
const east = (x) => x > 11;
const both = (a, b) => (x, y) => a(x, y) && b(x, y);
const either = (a, b) => (x, y) => a(x, y) || b(x, y);
const SHORES = [
  both(south, east), both(south, west), both(north, east), both(north, west),
  south, east, west, north,
  either(north, west), either(north, east), either(south, west), either(south, east),
];
const INK = { light: 'd4d4d4', joint: 'a8acb4', rim: '707888', wall: '949ca8', dark: '4c4c5c', water: '1e7cb8', shade: '165c88' };

/** Coping stones on the land side. Where the water lies in the south one also sees the face of the wall. */
function quayPixel(isWater, x, y) {
  const reach = (stepX, stepY, until) => until.find((steps) => isWater(x + stepX * steps, y + stepY * steps) !== isWater(x, y));
  const steps = [1, 2, 3, 4, 5, 6];
  if (isWater(x, y)) {
    const depth = reach(0, -1, steps) ?? 99;
    if (depth < FACE) return colorOf((x + (depth > 2 ? 4 : 0)) % 8 === 0 ? INK.rim : INK.wall);
    if (depth === FACE) return colorOf(INK.dark);
    const beside = Math.min(reach(1, 0, steps) ?? 99, reach(-1, 0, steps) ?? 99, reach(0, 1, steps) ?? 99);
    if (beside === 1) return colorOf(INK.shade);
    const isCorner = steps.slice(0, 5).some((far) => [-1, 1].some((a) => !isWater(x + a * far, y - far)));
    return beside <= 3 || isCorner ? colorOf(INK.water) : [0, 0, 0, 0];
  }
  const across = Math.min(reach(1, 0, steps) ?? 99, reach(-1, 0, steps) ?? 99);
  const along = Math.min(reach(0, 1, steps) ?? 99, reach(0, -1, steps) ?? 99);
  const diagonal = steps.find((far) => [-1, 1].some((a) => [-1, 1].some((b) => isWater(x + a * far, y + b * far)))) ?? 99;
  const distance = Math.min(across, along, diagonal);
  if (distance > COPING) return [0, 0, 0, 0];
  if (distance === 1 || distance === COPING) return colorOf(INK.rim);
  const isJoint = along <= COPING ? x % 8 === 4 : across <= COPING && y % 8 === 4;
  return colorOf(isJoint ? INK.joint : INK.light);
}

for (const name of SHEETS) {
  const file = `${TILESETS}/${name}.png`;
  const sheet = decodePng(readFileSync(file));
  for (const plan of PAVINGS) {
    const paving = { ...plan, stones: stonesOf(plan) };
    paving.blocks.forEach(([full, edges], part) => {
      SHAPES.forEach((shape, index) => {
        const frame = index === 0 ? full : edges + index - 1;
        const [column, row] = [frame % SHEET_COLUMNS, Math.floor(frame / SHEET_COLUMNS)];
        for (let y = 0; y < TILE; y++) {
          for (let x = 0; x < TILE; x++) {
            const color = pixelOf(paving, shape, (part % 2) * TILE, Math.floor(part / 2) * TILE, x, y);
            sheet.data.set(color, ((row * TILE + y) * sheet.width + column * TILE + x) * 4);
          }
        }
      });
    });
  }
  SHORES.forEach((isWater, index) => {
    const [column, row] = [(QUAY + index) % SHEET_COLUMNS, Math.floor((QUAY + index) / SHEET_COLUMNS)];
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) sheet.data.set(quayPixel(isWater, x, y), ((row * TILE + y) * sheet.width + column * TILE + x) * 4);
    }
  });
  writeFileSync(file, encodePng(sheet));
}
