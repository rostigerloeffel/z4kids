// Draws the edge of the shafts in the temples: a band of coping stones, below it cut stone that sinks into the dark.
//   node scripts/draw-shaft.mjs
// Uses only the colors of the paving and the abyss of each sheet. Natural caves keep their boulders and only
// get the two ends of the face below an inner corner.
import { readFileSync, writeFileSync } from 'node:fs';
import { decodePng, encodePng } from './png.mjs';

const TILE = 16;
const COLUMNS = 40;
const TEMPLES = ['icetemple', 'sandstone', 'castle', 'hall'];
const CAVES = ['mine', 'grotto', 'roots', 'ice', 'crystal'];
/** So far the shaft reaches onto the floor tiles around it. */
const REACH = 4;
const COPING = 5;
/** Height of a course of the face, and how wide its stones are. */
const COURSE = 5;
const STONE = 8;
const ABYSS = 212;
/** Upper row of the shaft, and the frames with only its right and left half. */
const FACE = 18;
const ENDS = [392, 393];
const PAVING = 263;
/** So deep the face is still to be seen, in steps with more and more darkness. */
const SHADES = [{ until: 6, dark: 0.45 }, { until: 11, dark: 0.62 }, { until: 16, dark: 0.78 }, { until: 20, dark: 0.9 }];

const north = (x, y) => y < REACH;
const south = (x, y) => y >= TILE - REACH;
const west = (x) => x < REACH;
const east = (x) => x >= TILE - REACH;
const both = (a, b) => (x, y) => a(x, y) && b(x, y);
const either = (a, b) => (x, y) => a(x, y) || b(x, y);
const all = () => true;
const not = (a) => (x, y) => !a(x, y);

/**
 * Where the shaft lies in each frame, in the order of `transition` in `terrain.ts`: ring, then bends.
 * `depth` is how far the upper edge of the tile lies below the coping, `isFace` where there is stone above.
 */
const FRAMES = [
  { frame: 171, isShaft: both(south, east), isFace: all },
  { frame: 172, isShaft: south, isFace: all },
  { frame: 173, isShaft: both(south, west), isFace: all },
  { frame: 211, isShaft: east },
  { frame: 213, isShaft: west },
  { frame: 251, isShaft: both(north, east) },
  { frame: 252, isShaft: north },
  { frame: 253, isShaft: both(north, west) },
  { frame: 174, isShaft: either(north, west) },
  { frame: 175, isShaft: either(north, east) },
  { frame: 214, isShaft: either(south, west), isFace: both(south, not(west)) },
  { frame: 215, isShaft: either(south, east), isFace: both(south, not(east)) },
  // The upper row of the shaft, the floor beside it, and its ends below an inner corner.
  { frame: FACE, isShaft: all, isFace: all, depth: REACH },
  { frame: 270, isShaft: east, isFace: all, depth: REACH },
  { frame: 271, isShaft: west, isFace: all, depth: REACH },
  { frame: ENDS[0], isShaft: all, isFace: not(west), depth: REACH },
  { frame: ENDS[1], isShaft: all, isFace: not(east), depth: REACH },
];

const mix = (color, other, share) => color.map((value, channel) => Math.round(value + (other[channel] - value) * share));
/** Fixed value from 0 to 1. */
function chance(seed) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

function open(name) {
  const file = `src/content/tilesets/z4kids/${name}.png`;
  const sheet = decodePng(readFileSync(file));
  const offset = (frame, x, y) => ((Math.floor(frame / COLUMNS) * TILE + y) * sheet.width + (frame % COLUMNS) * TILE + x) * 4;
  return {
    colorAt: (frame, x, y) => [...sheet.data.subarray(offset(frame, x, y), offset(frame, x, y) + 4)],
    paint: (frame, colors) => {
      colors.forEach((color, at) => {
        sheet.data.set(color, offset(frame, at % TILE, Math.floor(at / TILE)));
      });
    },
    save: () => {
      writeFileSync(file, encodePng(sheet));
    },
  };
}

const tileOf = (pixel) => Array.from({ length: TILE * TILE }, (_, at) => pixel(at % TILE, Math.floor(at / TILE)));

for (const name of CAVES) {
  const { colorAt, paint, save } = open(name);
  ENDS.forEach((frame, index) => {
    paint(frame, tileOf((x, y) => {
      // Rock breaks off unevenly.
      const end = TILE / 2 - 1 + Math.floor(chance(y * 3.1) * 3);
      const isFace = index === 0 ? x >= end : x < TILE - end;
      return colorAt(isFace ? FACE : ABYSS, x, y);
    }));
  });
  save();
}

for (const name of TEMPLES) {
  const { colorAt, paint, save } = open(name);
  const abyss = colorAt(ABYSS, 8, 8);
  const [light, base, joint] = [colorAt(PAVING, 0, 1), colorAt(PAVING, 0, 0), colorAt(PAVING, TILE - 1, TILE - 1)];
  const outline = mix(joint, abyss, 0.7);

  const face = (x, depth) => {
    // The border between two shades is frayed, otherwise one sees stripes.
    const shade = SHADES.find(({ until }) => depth + Math.floor(chance(x * 5.3 + depth) * 3) < until);
    if (!shade) return abyss;
    const course = Math.floor(depth / COURSE);
    const [across, down] = [(x + (course % 2) * (STONE / 2)) % STONE, depth % COURSE];
    const color = down === COURSE - 1 || across === STONE - 1 ? joint : down === 0 ? light : base;
    return mix(color, abyss, shade.dark);
  };

  const pixel = ({ isShaft, isFace = not(all), depth }, x, y) => {
    if (isShaft(x, y)) {
      if (!isFace(x, y)) return abyss;
      return face(x, depth === undefined ? y - (TILE - REACH) : depth + y);
    }
    const steps = [-COPING, -4, -3, -2, -1, 0, 1, 2, 3, 4, COPING];
    const distance = Math.min(
      ...steps.flatMap((dy) => steps.map((dx) => (isShaft(x + dx, y + dy) ? Math.max(Math.abs(dx), Math.abs(dy)) : 99))),
    );
    if (distance > COPING) return colorAt(0, x, y);
    if (distance === 1) return outline;
    if (distance === COPING) return joint;
    const beside = steps.some((dx) => isShaft(x + dx, y));
    const along = steps.some((dy) => isShaft(x, y + dy));
    const isJoint = (along && !beside && x % STONE === STONE - 1) || (beside && !along && y % STONE === STONE - 1);
    return isJoint ? joint : distance === 2 ? base : light;
  };

  FRAMES.forEach((plan) => {
    paint(plan.frame, tileOf((x, y) => pixel(plan, x, y)));
  });
  save();
}
