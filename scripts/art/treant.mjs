// The crown of the treant is made of the trees and bushes of the overworld, so that it looks like one of them.
import { createImage, crop, getPixel, paste, setPixel } from './shade.mjs';

const TREE = { x: 80, y: 256, size: 32, crownRows: 25 };
const BUSH = { x: 32, y: 224, size: 16 };
/** The bush is more yellow than the tree. */
const BUSH_TO_TREE = new Map([
  ['46,202,53', [46, 202, 92, 255]],
  ['41,151,59', [41, 151, 80, 255]],
  ['45,91,63', [45, 91, 67, 255]],
  ['98,235,61', [80, 235, 108, 255]],
  ['48,38,57', [43, 47, 53, 255]],
]);

const isLeaf = ([red, green, blue, alpha]) => alpha === 255 && green > red + 20 && green > blue;

/** The crown without trunk and shadow. `dropped` rows from its even middle make it lower. */
function crownOf(overworld, dropped) {
  const tree = crop(overworld, TREE.x, TREE.y, TREE.size, TREE.size);
  const rows = Array.from({ length: TREE.crownRows }, (_, row) => row).filter((row) => !dropped.includes(row));
  const crown = createImage(TREE.size, rows.length);
  rows.forEach((row, y) => {
    for (let x = 0; x < TREE.size; x++) {
      const color = getPixel(tree, x, row);
      const isShade = color[0] === 43 && color[1] === 47;
      if (isLeaf(color) || (color[3] === 255 && isShade)) setPixel(crown, x, y, color);
    }
  });
  return crown;
}

function bushOf(overworld) {
  const bush = crop(overworld, BUSH.x, BUSH.y, BUSH.size, BUSH.size);
  for (let y = 0; y < BUSH.size; y++) {
    for (let x = 0; x < BUSH.size; x++) {
      const color = getPixel(bush, x, y);
      setPixel(bush, x, y, color[3] === 255 ? (BUSH_TO_TREE.get(color.slice(0, 3).join()) ?? color) : [0, 0, 0, 0]);
    }
  }
  return bush;
}

/** Top row of the leaves in the middle of the draft: the crown moves up and down with every step. */
function topOf(flat) {
  for (let y = 0; y < flat.height; y++) {
    for (let x = 14; x < 34; x++) if (isLeaf(getPixel(flat, x, y))) return y;
  }
  return 0;
}

const APPLE = ['.ab.', 'abcd', 'bcdd', '.dd.'];
const APPLE_TONES = { a: [252, 150, 108, 255], b: [226, 82, 58, 255], c: [196, 60, 50, 255], d: [124, 32, 46, 255] };

/** Replaces the leaves of a painted picture. `phase` 1 has lost its crown except for two tufts. */
export function plantCrown(painted, flat, overworld, phase) {
  const face = createImage(flat.width, flat.height);
  const apples = [];
  for (let y = 0; y < flat.height; y++) {
    for (let x = 0; x < flat.width; x++) {
      const [red, green, , alpha] = getPixel(flat, x, y);
      // Eyes, their frames and glints stay in front of the leaves.
      const isBright = alpha === 255 && red > 220 && green > 200;
      if (isBright) {
        for (let dy = -1; dy <= 1; dy++) {
          for (let dx = -1; dx <= 1; dx++) {
            const near = getPixel(painted, x + dx, y + dy);
            // Only eyes have a frame, stars in the crown do not.
            const isFrame = near[0] < 60 && y > 18;
            if (near[3] === 255 && (isFrame || (dx === 0 && dy === 0))) setPixel(face, x + dx, y + dy, near);
          }
        }
      }
      const isApple = alpha === 255 && red > 150 && green < 90 && y < 20;
      if (isApple && !apples.some((apple) => Math.hypot(apple.x - x, apple.y - y) < 4)) apples.push({ x, y });
    }
  }
  const top = topOf(flat);
  if (phase === 0) {
    const side = crownOf(overworld, [6, 7, 8, 9, 15, 16]);
    paste(painted, side, 0, top + 2);
    paste(painted, side, 16, top + 2);
    paste(painted, crownOf(overworld, [7, 8, 9]), 8, top - 1);
    apples.forEach(({ x, y }) => {
      APPLE.forEach((line, dy) => {
        [...line].forEach((tone, dx) => {
          if (tone !== '.') setPixel(painted, x - 1 + dx, y - 1 + dy, APPLE_TONES[tone]);
        });
      });
    });
  } else {
    const bush = bushOf(overworld);
    paste(painted, bush, 9, top - 1);
    paste(painted, bush, 22, top - 1);
    paste(painted, bush, 16, top - 4);
  }
  paste(painted, face, 0, 0);
}
