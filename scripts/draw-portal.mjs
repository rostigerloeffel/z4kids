// Draws the portal that leads out of a dungeon: a whirl of light in the floor, four pictures side by side.
//   node scripts/draw-portal.mjs
// Uses the blues of the ice spell, the outline of the tileset and its light from the upper left.
import { writeFileSync } from 'node:fs';
import { encodePng } from './png.mjs';

const SIZE = 32;
const PICTURES = 4;
/** Seen from above at an angle, so flatter than wide. */
const RADIUS = { x: 14, y: 10 };
const CENTER = { x: 15.5, y: 18.5 };
const ARMS = 2;
/** How far an arm winds from the rim to the middle, in turns. */
const WIND = 0.75;
const OUTLINE = '201729';
const RIM = ['3d6a9e', '6eb4d8', 'a0e0fa', 'e4faff'];
/** From the depth to the crest of an arm. */
const WHIRL = ['212b44', '244ca0', '4682d8', '96dcff', 'e4faff'];
/** Sparks rise one after the other: column, lowest row and the picture in which they start. */
const SPARKS = [{ x: 6, y: 13, start: 0 }, { x: 24, y: 12, start: 1 }, { x: 15, y: 9, start: 2 }, { x: 20, y: 14, start: 3 }, { x: 10, y: 10, start: 3 }];
const RISE = 3;

const sheet = { width: PICTURES * SIZE, height: SIZE, data: new Uint8Array(PICTURES * SIZE * SIZE * 4) };

function put(picture, x, y, ink) {
  if (y < 0) return;
  const color = [0, 2, 4].map((from) => parseInt(ink.slice(from, from + 2), 16));
  sheet.data.set([...color, 255], (y * sheet.width + picture * SIZE + x) * 4);
}

function inkAt(x, y, picture) {
  const [dx, dy] = [(x - CENTER.x) / RADIUS.x, (y - CENTER.y) / RADIUS.y];
  const distance = Math.hypot(dx, dy);
  if (distance > 1.04) return undefined;
  if (distance > 0.94) return OUTLINE;
  if (distance > 0.78) {
    // The side towards the light shines.
    const light = (-dx - dy) / (distance * Math.SQRT2);
    return RIM[Math.min(RIM.length - 1, Math.floor(((light + 1) / 2) * RIM.length))];
  }
  if (distance > 0.7) return WHIRL[0];
  if (distance < 0.16) return WHIRL[4];
  const turn = Math.atan2(dy, dx) / (2 * Math.PI) + (distance / 0.7) * WIND - picture / (PICTURES * ARMS);
  const crest = Math.abs((((turn * ARMS) % 1) + 1) % 1 - 0.5) * 2;
  return WHIRL[crest > 0.82 ? 3 : crest > 0.55 ? 2 : crest > 0.25 ? 1 : 0];
}

for (let picture = 0; picture < PICTURES; picture++) {
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const ink = inkAt(x, y, picture);
      if (ink) put(picture, x, y, ink);
    }
  }
  for (const { x, y, start } of SPARKS) {
    const age = (picture - start + PICTURES) % PICTURES;
    const top = y - age * RISE;
    if (age < 2) put(picture, x, top + 1, RIM[1]);
    put(picture, x, top, age === PICTURES - 1 ? RIM[1] : RIM[3]);
  }
}

writeFileSync('src/content/tilesets/z4kids/portal.png', encodePng(sheet));
