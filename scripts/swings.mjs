// The hero swinging his weapons, drawn from the poses of his sheet and weapons turned to any angle.
// `draw-costumes.mjs` writes the sheet, because the costumes have to fit every picture.
import { readFileSync } from 'node:fs';
import { decodePng } from './png.mjs';

/** Pictures have 64 x 64 pixels, the hero stands in their middle 32 x 32. */
export const CELL = 64;
const MARGIN = 16;
const BODY = 32;
/** Order of the columns in the sheet. */
export const SWING_SIDES = ['down', 'up', 'right', 'left'];
/** Pictures of a swing per side: drawing back, two of the stroke, the hit, its end, lowering the weapon. */
export const SWING_STEPS = 6;
const STAFF_STEPS = 4;
/** Order of the rows in the sheet, the staffs come after them. */
const WEAPONS = ['sword', 'longsword', 'hammer', 'axe'];
const STAFFS = ['fire', 'ice', 'earth'];

const hero = decodePng(readFileSync('src/content/tilesets/armm1998/character.png'));
/** The hero with a staff, already in one picture. Columns as in the sheet, rows as in `STAFFS`. */
const staffs = decodePng(readFileSync('scripts/art/drafts/staffs.png'));

const INKS = { '#': '171717', h: '432e27', H: '6a4834', s: 'e8d4b2', S: 'bfa787', R: 'c43c3c', r: '882e2e', b: '65659b', w: 'f8f8f8', ',': '2a2b35' };
const SHADOW_ALPHA = 102;
const OUTLINE = '201729';

const bytes = (hex, alpha = 255) => [0, 2, 4].map((from) => parseInt(hex.slice(from, from + 2), 16)).concat(alpha);
const read = ({ data, width }, x, y) => [...data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)];

/**
 * Where the pictures of the sword swing in `character.png` stand, and the hand in them. The sword is
 * removed: everything white or of unknown color disappears, `fixes` closes the gaps (row, column, ink).
 */
const POSES = {
  down: {
    // The arm lies across the body.
    across: {
      from: [0, 128], hand: [16.5, 20],
      fixes: [[17, 14, 's'], [18, 10, '##RR#'], [19, 10, '#rRR#'], [20, 10, '#rrRr'], [21, 11, '#hhwwhhh#']],
    },
    open: {
      from: [32, 128], hand: [19, 21],
      fixes: [[21, 13, 'hwwh'], [22, 11, '#hrrr#rh###'], [23, 14, '##bbh#'], [24, 10, ',,##,,#HH#'], [25, 10, ',,,,,,,##,,'], [26, 11, ',,,,']],
    },
    low: {
      from: [96, 128], hand: [20, 22],
      fixes: [[21, 15, 'ww'], [23, 19, '###.'], [24, 19, '#,,'], [25, 19, ',,'], [26, 19, ',']],
    },
  },
  up: {
    across: { from: [0, 160], hand: [19, 20], fixes: [] },
    open: { from: [32, 160], hand: [21, 21], fixes: [] },
    low: { from: [96, 160], hand: [21, 20], fixes: [] },
  },
  right: {
    high: {
      from: [64, 192], hand: [21, 18],
      fixes: [[16, 20, '##'], [17, 19, '#ss#'], [18, 19, '#ss#'], [19, 17, 'RRR#'], [21, 16, 'ww']],
    },
    open: {
      from: [32, 192], hand: [20, 20],
      fixes: [[17, 20, '..'], [18, 18, '###..'], [19, 19, 'ss#'], [20, 19, 'ss#'], [21, 16, 'ww####']],
    },
    low: {
      from: [0, 192], hand: [18, 20],
      fixes: [[20, 20, '.'], [21, 16, 'w##.'], [22, 19, '#'], [24, 20, ',,']],
    },
  },
  left: {
    high: {
      from: [64, 224], hand: [11, 18],
      fixes: [[16, 9, '##'], [17, 8, '.#ss#'], [21, 13, 'ww']],
    },
    open: {
      from: [32, 224], hand: [12, 20],
      fixes: [[17, 9, '.'], [18, 9, '.##'], [19, 9, '.'], [20, 9, '.'], [21, 9, '.']],
    },
    low: {
      from: [0, 224], hand: [16, 21],
      fixes: [[21, 13, 'h'], [22, 13, 'r'], [23, 11, '#HH#bbb#'], [24, 11, '.##'], [25, 10, ',,,']],
    },
  },
};
/** With the arm up. From `carry` comes the raised arm, in the front and back view only one of the two. */
const RAISED = {
  down: { carry: [144, 0], stand: [0, 0], hand: [22, 14] },
  up: { carry: [144, 64], stand: [0, 64], hand: [22, 13] },
  right: { carry: [144, 32], hand: [16, 14] },
  left: { carry: [144, 96], hand: [17, 14] },
};

const blank = (size) => ({ width: size, height: size, data: new Uint8Array(size * size * 4) });
function put({ data, width, height }, x, y, color) {
  if (x >= 0 && y >= 0 && x < width && y < height) data.set(color, (y * width + x) * 4);
}

const KNOWN = new Set([...Object.values(INKS).filter((hex) => hex !== INKS.w), '681c1c', '5586b9'].map((hex) => bytes(hex).slice(0, 3).join()));

function bodyOf(side, pose) {
  const body = blank(BODY);
  if (pose === 'raised') {
    const { carry, stand = carry, hand } = RAISED[side];
    for (let y = 0; y < BODY; y++) {
      for (let x = 0; x < 16; x++) {
        const [left, top] = x < 8 ? stand : carry;
        put(body, x + 8, y, read(hero, left + x, top + y));
      }
    }
    return { body, hand };
  }
  const { from: [left, top], hand, fixes } = POSES[side][pose];
  for (let y = 0; y < BODY; y++) {
    for (let x = 0; x < BODY; x++) {
      const color = read(hero, left + x, top + y);
      if (color[3] && KNOWN.has(color.slice(0, 3).join())) put(body, x, y, color);
    }
  }
  fixes.forEach(([row, column, inks]) => {
    [...inks].forEach((ink, index) => {
      put(body, column + index, row, ink === '.' ? [0, 0, 0, 0] : bytes(INKS[ink], ink === ',' ? SHADOW_ALPHA : 255));
    });
  });
  return { body, hand };
}

/**
 * Shape of a weapon. `u` runs from the hand to the tip, `v` to the side that leads the stroke. `light`
 * tells how much a surface that faces this way turns to the sun: it stands in the upper left. What is
 * also seen along its stroke has a `half` thickness there, an `edge` with the color of its narrow sides and a `twist`.
 */
const WOOD = ['c88850', '9c6038', '6c4028'];
const STEEL = ['f0f4fc', 'c0c8dc', '8890a8', '585c78'];
const GOLD = ['fcd850', 'd89c28', '98601c'];
const shade = (tones, light) => tones[Math.max(0, Math.min(tones.length - 1, Math.round((1 - light) * (tones.length - 1) * 0.5)))];

function handle(u, v, from, to, sun) {
  return u >= from && u <= to && Math.abs(v) <= 1 ? shade(WOOD, v >= 0 ? sun.v : -sun.v) : undefined;
}
const blade = (length, guard, half) => (u, v, sun) => {
  if (u >= 4 && u <= length) {
    const width = Math.min(half, (length - u) * 0.45 + 0.4);
    // A bright and a dull half, whichever way it points.
    if (Math.abs(v) <= width) return STEEL[(v >= 0) === (sun.v >= 0) ? 0 : 1];
  }
  if (u >= 2 && u < 4 && Math.abs(v) <= guard) return shade(GOLD, v >= 0 ? sun.v : -sun.v);
  if (u >= -2.5 && u < 2 && Math.abs(v) <= 1) return u < -1.5 ? GOLD[1] : '882e2e';
  return undefined;
};
const SHAPES = {
  sword: { reach: 15, draw: blade(15, 2.6, 1.1) },
  longsword: { reach: 22, draw: blade(22, 3.5, 1.6) },
  hammer: {
    reach: 16,
    draw: (u, v, sun) => {
      if (u >= 9.5 && u <= 16 && Math.abs(v) <= 5.5) {
        // Two bright faces, a dark band around the handle.
        if (Math.abs(v) < 1.2) return STEEL[3];
        return shade(STEEL.slice(Math.abs(v) > 4.2 ? 0 : 1), (u > 12.8 ? sun.u : -sun.u) * 0.8 + 0.1);
      }
      return handle(u, v, -2.5, 10, sun);
    },
    // Held straight, it hits with its face and not with its flank. So it is deeper than wide.
    twist: 0,
    inward: 0,
    half: (u) => (u >= 9.5 ? 3 : 0.8),
    edge: (u, v, light, isFace, side) => {
      if (u < 9.5) return shade(WOOD, light);
      // The face shines and has a dull rim, that tells it from the top with the dark band.
      if (isFace) return Math.abs(side) > 2 || u < 10.5 || u > 15 ? STEEL[1] : STEEL[0];
      return Math.abs(v) < 1.2 ? STEEL[3] : STEEL[2];
    },
  },
  axe: {
    reach: 17,
    draw: (u, v, sun) => {
      // The blade fans out to its edge, a small poll looks out behind the handle.
      const fan = 2 + Math.max(0, v - 1) * 0.55;
      if (v > 0.9 && v <= 7 - Math.abs(u - 12) ** 2 * 0.06 && Math.abs(u - 12) <= fan) {
        if (v > 5.1 - Math.abs(u - 12) ** 2 * 0.06) return STEEL[0];
        return shade(STEEL.slice(1), (u > 12 ? sun.u : -sun.u) * 0.9);
      }
      if (v < -0.9 && v >= -2.6 && Math.abs(u - 12) <= 1.6) return STEEL[3];
      return handle(u, v, -2.5, 15.5, sun);
    },
    twist: 65,
    inward: 10,
    half: (u, v) => (v > 0.9 ? 1.4 - v * 0.15 : 0.8),
    edge: (u, v, light) => {
      if (v > 4.6) return STEEL[0];
      return Math.abs(v) > 1 ? shade(STEEL.slice(1), light) : shade(WOOD, light);
    },
  },
};

const radians = (angle) => (angle * Math.PI) / 180;

/** Most of the samples within a pixel decide about its color, `colorAt` counts from the hand. */
function rasterized([x, y], colorAt) {
  const picture = blank(CELL);
  const inside = new Set();
  for (let py = 0; py < CELL; py++) {
    for (let px = 0; px < CELL; px++) {
      const votes = new Map();
      for (let sample = 0; sample < 16; sample++) {
        const dx = px + ((sample % 4) + 0.5) / 4 - x;
        const dy = py + (Math.floor(sample / 4) + 0.5) / 4 - y;
        const color = colorAt(dx, dy);
        votes.set(color, (votes.get(color) ?? 0) + 1);
      }
      const empty = votes.get(undefined) ?? 0;
      votes.delete(undefined);
      if (empty > 8) continue;
      const [[color]] = [...votes].sort((a, b) => b[1] - a[1]);
      put(picture, px, py, bytes(color));
      inside.add(py * CELL + px);
    }
  }
  for (const at of inside) {
    for (const next of [at - 1, at + 1, at - CELL, at + CELL]) {
      if (!inside.has(next)) put(picture, next % CELL, Math.floor(next / CELL), bytes(OUTLINE));
    }
  }
  return picture;
}

const toSun = (dx, dy) => -(dx + dy) * Math.SQRT1_2;

/** Turned around the hand, flat in the picture. */
function turned(shape, hand, angle, lead) {
  const [cos, sin] = [Math.cos(radians(angle)), Math.sin(radians(angle))];
  const sun = { u: toSun(cos, sin), v: toSun(-sin * lead, cos * lead) };
  return rasterized(hand, (dx, dy) => shape.draw(dx * cos + dy * sin, (dy * cos - dx * sin) * lead, sun));
}

/**
 * Directions of a weapon in a stroke over the shoulder: along `u`, along `v` and across both, each to the right,
 * down and towards the viewer, who looks down at the hero from halfway up. 0 points to the sky, 90 ahead.
 * `twist` turns the weapon in the hand, otherwise an axe would be a narrow line. `inward` tells how far the
 * stroke runs towards the middle of the hero.
 */
function overShoulder(side, angle, { twist, inward }) {
  const [cos, sin] = [Math.cos(radians(angle)), Math.sin(radians(angle))];
  const way = side === 'down' ? Math.SQRT1_2 : -Math.SQRT1_2;
  const ahead = [-Math.sin(radians(inward)), way * Math.cos(radians(inward)), way * Math.cos(radians(inward))];
  const sky = [0, -Math.SQRT1_2, Math.SQRT1_2];
  const u = sky.map((value, axis) => value * cos + ahead[axis] * sin);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const edge = ahead.map((value, axis) => value * cos - sky[axis] * sin);
  const flat = cross(u, edge);
  // Always towards the middle of the hero.
  const inwards = (flat[0] > 0 ? -1 : 1) * Math.sin(radians(twist));
  const v = edge.map((value, axis) => value * Math.cos(radians(twist)) + flat[axis] * inwards);
  return { u, v, across: cross(u, v) };
}

/** Seen along its stroke: looks for the first point of the weapon behind every pixel. */
function foreshortened(shape, hand, { u, v, across }) {
  const axes = [u, v, across];
  const sun = { u: toSun(u[0], u[1]), v: toSun(v[0], v[1]) };
  const isSolid = ([a, b, c]) => Math.abs(c) <= 4 && shape.draw(a, b, sun) !== undefined && Math.abs(c) <= shape.half(a, b);
  return rasterized(hand, (dx, dy) => {
    // Only where the line of sight crosses the box around the weapon.
    let [from, to] = [-shape.reach - 6, shape.reach + 6];
    axes.forEach((axis, index) => {
      const [least, most] = [[-3, shape.reach + 1], [-7, 8], [-4, 4]][index];
      const start = axis[0] * dx + axis[1] * dy;
      if (Math.abs(axis[2]) < 1e-6) {
        if (start < least || start > most) to = -Infinity;
        return;
      }
      const ends = [(least - start) / axis[2], (most - start) / axis[2]];
      from = Math.max(from, Math.min(...ends));
      to = Math.min(to, Math.max(...ends));
    });
    // Always the same samples, wherever the box begins.
    for (let near = Math.floor(to * 4) / 4; near >= from; near -= 0.25) {
      const point = axes.map((axis) => axis[0] * dx + axis[1] * dy + axis[2] * near);
      if (!isSolid(point)) continue;
      // The surface that looks at the viewer the most, of those with nothing in front.
      const faces = axes
        .map((axis, index) => ({ index, sign: Math.sign(axis[2]) || 1, turn: Math.abs(axis[2]) }))
        .filter(({ index, sign }) => !isSolid(point.map((value, at) => value + (at === index ? sign * 0.5 : 0))))
        .sort((a, b) => b.turn - a.turn);
      const face = faces[0] ?? { index: 2, sign: 1 };
      if (face.index === 2) return shape.draw(point[0], point[1], sun);
      const axis = axes[face.index];
      return shape.edge(point[0], point[1], toSun(axis[0], axis[1]) * face.sign, face.index === 1, point[2]);
    }
    return undefined;
  });
}

/** The way of the head in a stroke over the shoulder: a streak that grows towards the weapon, on the outside to keep the face free. */
function streak(picture, before, now, shape, side, thin) {
  const mix = (a, b, t) => a + (b - a) * t;
  for (let step = 40; step <= 160; step++) {
    const t = step / 160;
    const { u } = overShoulder(side, mix(before.angle, now.angle, t), shape);
    const [x, y] = [0, 1].map((axis) => mix(before.hand[axis], now.hand[axis], t) + u[axis] * shape.reach * 0.8 + (axis === 0 ? 3 : 0));
    const half = (thin ? 1 : 2) * t;
    for (let off = -half; off <= half; off += 0.4) {
      put(picture, Math.floor(x + off), Math.floor(y), bytes(Math.abs(off) > half * 0.6 || t < 0.35 ? 'c4d4e8' : 'f8f8f8'));
    }
  }
}

/** What the tip has passed since the last picture: a crescent that grows towards the weapon. */
function trail(picture, before, now, { reach }, thin) {
  const mix = (a, b, t) => a + (b - a) * t;
  for (let step = 0; step <= 160; step++) {
    const t = step / 160;
    const angle = radians(mix(before.angle, now.angle, t));
    const [x, y] = [0, 1].map((axis) => mix(before.hand[axis], now.hand[axis], t));
    const depth = reach * (thin ? 0.16 : 0.34) * t;
    for (let inner = 0; inner <= depth; inner += 0.4) {
      const radius = reach - 0.5 - inner;
      const px = Math.floor(x + Math.cos(angle) * radius);
      const py = Math.floor(y + Math.sin(angle) * radius);
      put(picture, px, py, bytes(inner > depth * 0.6 || t < 0.35 ? 'c4d4e8' : 'f8f8f8'));
    }
  }
}

/** Dust that the hammer throws up on both sides, first dense, then flying apart. */
const DUST = [
  ['.ww............ww.', 'wwww..........wwww', 'wdd............ddw'],
  ['w................w', '..w............w..', 'wwd............dww', '.d..............d.'],
];
function dust(picture, [x, y], lines) {
  lines.forEach((line, row) => {
    [...line].forEach((ink, column) => {
      if (ink !== '.') put(picture, Math.round(x) - 9 + column, Math.round(y) - lines.length + row, bytes(ink === 'w' ? 'f0e4cc' : 'c4b090'));
    });
  });
}
/** Sweat of whoever swings something heavy, per picture: how far from the middle of the head, on which sides. */
const SWEAT = [
  [[-10, 9]],
  [],
  [],
  [[-9, 6], [9, 6]],
  [[-12, 4], [12, 4], [-10, 10], [10, 10]],
  [[-13, 7], [13, 7]],
];
const DROP = ['.b', 'wb', 'bd'];
const DROP_INKS = { w: 'f8f8f8', b: '78c8f8', d: '3878c8' };
function sweat(picture, [x, y], drops) {
  for (const [away, down] of drops) {
    DROP.forEach((line, row) => {
      // The tip points back to the head.
      [...(away < 0 ? line : [...line].reverse())].forEach((ink, column) => {
        if (ink !== '.') put(picture, x + away + column - (away < 0 ? 0 : 1), y + down + row, bytes(DROP_INKS[ink]));
      });
    });
  }
}
/** Lower edge of the hammer head, seen from its middle. */
const HEAD_BOTTOM = { down: 4, up: 4, right: 7, left: 7 };

/**
 * Pose and angle per picture, 0 points right and 90 down. Whoever strikes draws back first, hits from
 * above and lets the weapon sink afterwards. Swords sweep in front of the body, axe and hammer come from over the shoulder.
 * From the front and from behind such a chop runs towards the viewer or away, its angles are those of `overShoulder`.
 */
const SWORD_STROKES = {
  down: [['across', 195], ['across', 155], ['open', 110], ['low', 70], ['low', 52], ['low', 60]],
  up: [['across', 25], ['open', -15], ['raised', -50], ['raised', -88], ['raised', -106], ['low', -75]],
  right: [['raised', -125], ['high', -70], ['open', -15], ['open', 30], ['low', 45], ['low', 55]],
};
const CHOP_STROKES = {
  down: [['raised', -40], ['raised', 5], ['open', 50], ['low', 115], ['low', 122], ['low', 108]],
  up: [['raised', -75], ['raised', -20], ['raised', 10], ['raised', 50], ['raised', 60], ['low', 45]],
  right: [['raised', -140], ['raised', -105], ['high', -45], ['open', 15], ['open', 20], ['low', 40]],
};
/** The hammer lands flatter than the axe, so that one sees how deep its head is. */
const HAMMER_STROKES = {
  ...CHOP_STROKES,
  down: [['raised', -40], ['raised', 5], ['open', 50], ['low', 96], ['low', 100], ['low', 92]],
  up: [['raised', -75], ['raised', -20], ['raised', 10], ['raised', 70], ['raised', 76], ['low', 60]],
};
const isChop = (weapon) => weapon === 'axe' || weapon === 'hammer';
const strokesOf = (weapon, side) => {
  const strokes = { axe: CHOP_STROKES, hammer: HAMMER_STROKES }[weapon] ?? SWORD_STROKES;
  if (side !== 'left') return strokes[side];
  return strokes.right.map(([pose, angle]) => [pose, 180 - angle]);
};
/** The whole hero leans into the stroke. */
const LEAN = [-1, 0, 1, 2, 2, 1];
/** Axe and hammer are so heavy that he jumps to lift them. Pixels above the ground. */
const HOP = [0, 3, 3, 0, 0, 0];
const AHEAD = { down: [0, 1], up: [0, -1], right: [1, 0], left: [-1, 0] };

/** The hero without his shadow, and the whole shadow that shows when he leaves the ground. */
function lifted(source) {
  const [body, shadow] = [blank(BODY), blank(BODY)];
  for (let y = 0; y < BODY; y++) {
    const row = Array.from({ length: BODY }, (_, x) => read(source, x, y));
    const isShadow = ([, , , alpha]) => alpha > 0 && alpha < 255;
    const [first, last] = [row.findIndex(isShadow), row.findLastIndex(isShadow)];
    row.forEach((color, x) => {
      if (color[3] === 255) put(body, x, y, color);
      if (first >= 0 && x >= first && x <= last) put(shadow, x, y, row[first]);
    });
  }
  return { body, shadow };
}

function swingPicture(weapon, side, step) {
  const shape = SHAPES[weapon];
  const strokes = strokesOf(weapon, side);
  const at = (index) => {
    const [pose, angle] = strokes[index];
    const { body, hand } = bodyOf(side, pose);
    const lean = AHEAD[side].map((way) => way * LEAN[index]);
    const shift = [lean[0], lean[1] - (isChop(weapon) ? HOP[index] : 0)];
    return { body, angle, lean, shift, hand: hand.map((value, axis) => value + MARGIN + shift[axis]) };
  };
  const now = at(step);
  const isOverShoulder = isChop(weapon) && (side === 'down' || side === 'up');
  const pose = isOverShoulder ? overShoulder(side, now.angle, shape) : undefined;
  // Clockwise or not, that is where the edge of the axe looks.
  const lead = Math.sign(strokes[3][1] - strokes[0][1]);
  const layer = pose ? foreshortened(shape, now.hand, pose) : turned(shape, now.hand, now.angle, lead);
  const swoosh = blank(CELL);
  if (step >= 1 && step <= 4) {
    const isThin = step === 1 || step === 4;
    if (pose) streak(swoosh, at(step - 1), now, shape, side, isThin);
    else trail(swoosh, at(step - 1), now, shape, isThin);
  }
  if (weapon === 'hammer' && (step === 3 || step === 4)) {
    const along = pose?.u ?? [Math.cos, Math.sin].map((of) => of(radians(now.angle)));
    const tip = [0, 1].map((axis) => now.hand[axis] + along[axis] * 13);
    dust(swoosh, [tip[0], tip[1] + HEAD_BOTTOM[side]], DUST[step - 3]);
  }

  const picture = blank(CELL);
  const covered = new Set();
  // Drawn back over the shoulder, axe and hammer hang behind the hero.
  const isBehind = side === 'up' ? step > 0 : isOverShoulder && step === 0;
  const isJumping = now.shift[1] < now.lean[1];
  const stamp = (source, left, top, isOver) => {
    for (let y = 0; y < source.height; y++) {
      for (let x = 0; x < source.width; x++) {
        const color = read(source, x, y);
        if (!color[3]) continue;
        const [px, py] = [x + left, y + top];
        // The shadow lies below everything.
        if (color[3] < 255 && read(picture, px, py)[3]) continue;
        put(picture, px, py, color);
        if (isOver) covered.add(`${String(px - MARGIN)},${String(py - MARGIN)}`);
      }
    }
  };
  const { body, shadow } = isJumping ? lifted(now.body) : { body: now.body };
  const [left, top] = now.shift.map((value) => value + MARGIN);
  if (shadow) stamp(shadow, now.lean[0] + MARGIN, now.lean[1] + MARGIN, false);
  if (isBehind) [swoosh, layer].forEach((part) => stamp(part, 0, 0, false));
  stamp(body, left, top, false);
  if (!isBehind) [swoosh, layer].forEach((part) => stamp(part, 0, 0, true));
  // The fist closes around the handle. Behind the head of a hammer that points at the viewer one cannot see it.
  const isHidden = weapon === 'hammer' && pose?.u[2] > 0.85;
  const fist = blank(CELL);
  const [x, y] = now.hand.map(Math.round);
  [[-1, -1, 's'], [0, -1, 's'], [-1, 0, 's'], [0, 0, 'S']].forEach(([dx, dy, ink]) => put(fist, x + dx, y + dy, bytes(INKS[ink])));
  if (!isHidden) stamp(fist, 0, 0, !isBehind);
  if (isChop(weapon)) {
    const drops = blank(CELL);
    sweat(drops, [left + BODY / 2, top], SWEAT[step]);
    stamp(drops, 0, 0, true);
  }

  // The costume only needs the body, moved as in the picture.
  const moved = blank(BODY);
  for (let by = 0; by < BODY; by++) {
    for (let bx = 0; bx < BODY; bx++) {
      const color = read(body, bx, by);
      if (color[3]) put(moved, bx + now.shift[0], by + now.shift[1], color);
    }
  }
  // Here the head turns away a little, a hat has to follow.
  const nudge = strokes[step][0] === 'low' ? AHEAD[side][0] : 0;
  return { picture, body: moved, nudge, isCovered: (px, py) => covered.has(`${String(px)},${String(py)}`) };
}

/** The sheet, and for every picture the corner of its cell, the hero without a weapon and what hides him. */
export function drawSwings() {
  const columns = SWING_SIDES.length * SWING_STEPS;
  const sheet = { width: columns * CELL, height: (WEAPONS.length + STAFFS.length) * CELL, data: new Uint8Array(columns * (WEAPONS.length + STAFFS.length) * CELL * CELL * 4) };
  const pictures = [];
  const paste = (picture, column, row) => {
    for (let y = 0; y < CELL; y++) {
      sheet.data.set(picture.data.subarray(y * CELL * 4, (y + 1) * CELL * 4), ((row * CELL + y) * sheet.width + column * CELL) * 4);
    }
  };
  SWING_SIDES.forEach((side, group) => {
    WEAPONS.forEach((weapon, row) => {
      for (let step = 0; step < SWING_STEPS; step++) {
        const { picture, body, nudge, isCovered } = swingPicture(weapon, side, step);
        const column = group * SWING_STEPS + step;
        paste(picture, column, row);
        pictures.push({ side, column, row, body, nudge, isCovered });
      }
    });
    STAFFS.forEach((_, index) => {
      for (let step = 0; step < STAFF_STEPS; step++) {
        const picture = blank(CELL);
        const body = blank(BODY);
        for (let y = 0; y < CELL; y++) {
          for (let x = 0; x < CELL; x++) {
            const color = read(staffs, (group * STAFF_STEPS + step) * CELL + x, index * CELL + y);
            put(picture, x, y, color);
            put(body, x - MARGIN, y - MARGIN, color);
          }
        }
        const [column, row] = [group * SWING_STEPS + step, WEAPONS.length + index];
        paste(picture, column, row);
        pictures.push({ side, column, row, body });
      }
    });
  });
  return { sheet, pictures };
}
