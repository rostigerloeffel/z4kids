// Draws the name of the game for the title and the symbols of its menu.
//   node scripts/draw-title.mjs
import { writeFileSync } from 'node:fs';
import { encodePng } from './png.mjs';

const WIDTH = 128;
/** Rows above the symbols. The letters fill 120 x 40 pixels of them. */
const LOGO_HEIGHT = 48;
const ICON = 16;
const INK = '201729';

const sheet = { width: WIDTH, height: LOGO_HEIGHT + ICON, data: new Uint8Array(WIDTH * (LOGO_HEIGHT + ICON) * 4) };

function put(x, y, color) {
  sheet.data.set([0, 2, 4].map((from) => parseInt(color.slice(from, from + 2), 16)).concat(255), (y * WIDTH + x) * 4);
}

/** Tones from light to dark: shine, light, body, shade. */
const GOLD = ['fff6c0', 'fcdc68', 'f0b030', 'c07828'];
const GREEN = ['d8f890', '8ce058', '40b848', '24803c'];
/** What is seen of the thick letters from below. */
const SIDES = new Map([[GOLD, '7c4424'], [GREEN, '1c5034']]);

const STROKE = 3;
const arc = (x, y, radiusX, radiusY, from, to) =>
  Array.from({ length: 25 }, (_, step) => {
    const angle = ((from + ((to - from) * step) / 24) * Math.PI) / 180;
    return [x + radiusX * Math.cos(angle), y + radiusY * Math.sin(angle)];
  });

/** Lines of the pen. Whoever bends twice gets a thinner one. */
const LETTERS = [
  { left: 1, tones: GOLD, lines: [[[3, 14], [14, 14], [3, 29], [15, 29]]] },
  { left: 20, tones: GREEN, lines: [[[12, 4], [3, 21], [19, 21]], [[14, 13], [14, 29]]] },
  { left: 45, tones: GOLD, lines: [[[3, 4], [3, 29]], [[14, 14], [4, 22]], [[7, 20], [15, 29]]] },
  { left: 65, tones: GOLD, lines: [[[3, 15], [3, 29]]] },
  { left: 74, tones: GOLD, lines: [arc(9.5, 21.5, 6.5, 7.5, 0, 360), [[16, 4], [16, 29]]] },
  { left: 97, tones: GOLD, stroke: 2.4, lines: [[[17, 14], [6, 14], [3, 16], [3, 18], [6, 21.5], [14, 21.5], [17, 25], [17, 27], [14, 29.5], [3, 29.5]]] },
];
/** The dot of the i. */
const HEART = ['.rr.rr.', 'rwrrrrd', 'rwrrrrd', 'rrrrrdd', '.rrrdd.', '..rdd..', '...d...'];
const HEART_INKS = { r: 'd03c30', w: 'f8b8a0', d: '8c2034' };

function distance(x, y, [ax, ay], [bx, by]) {
  const [dx, dy] = [bx - ax, by - ay];
  const share = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(x - ax - share * dx, y - ay - share * dy);
}

/** Color per pixel of the logo, first without the outline. */
const logo = new Map();
const at = (x, y) => `${x} ${y}`;
for (const { left, tones, lines, stroke = STROKE } of LETTERS) {
  const isInside = (x, y) =>
    lines.some((line) => line.slice(1).some((end, index) => distance(x - left, y, line[index], end) < stroke));
  const inside = [];
  for (let y = 0; y < LOGO_HEIGHT; y++) for (let x = 0; x < WIDTH; x++) if (isInside(x, y)) inside.push([x, y]);
  for (const [x, y] of inside) for (const depth of [1, 2, 3]) logo.set(at(x, y + depth), SIDES.get(tones));
  for (const [x, y] of inside) {
    const isLit = !isInside(x, y - 1) || !isInside(x - 1, y);
    const isDark = !isInside(x, y + 1) || !isInside(x + 1, y);
    const isShining = !isInside(x, y - 2) && isInside(x, y - 1) && isInside(x - 1, y - 1) && isInside(x + 2, y);
    logo.set(at(x, y), isLit && !isDark ? tones[1] : isDark ? tones[3] : isShining ? tones[0] : tones[2]);
  }
}
HEART.forEach((line, y) => [...line].forEach((ink, x) => ink !== '.' && logo.set(at(65 + x, 2 + y), HEART_INKS[ink])));
for (const [place, color] of logo) {
  const [x, y] = place.split(' ').map(Number);
  put(x, y, color);
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]]) {
    if (!logo.has(at(x + dx, y + dy))) put(x + dx, y + dy, INK);
  }
}

const ICONS = [
  // Go on
  [
    '................', '...kk...........', '...kgkk.........', '...kggGkk.......', '...kgggGGkk.....', '...kggggGGGkk...',
    '...kgggggGGGGkk.', '...kggggggGGGGDk', '...kgggggGGGGDk.', '...kggggGGGDDk..', '...kggGGGDDkk...', '...kgGGDDkk.....',
    '...kGDDkk.......', '...kDkk.........', '...kk...........', '................',
  ],
  // Bin
  [
    '................', '......kkkk......', '.....kssssk.....', '..kkkkkkkkkkkk..', '..klllsssssssdk.', '..kkkkkkkkkkkkk.',
    '...klskssksdk...', '...klskssksdk...', '...klskssksdk...', '...klskssksdk...', '...klskssksdk...', '...klskssksdk...',
    '...klskssksdk...', '...kssssssddk...', '....kkkkkkkk....', '................',
  ],
  // Rather not
  [
    '................', '..kkk......kkk..', '.krrrk....krrrk.', '.krRRrk..krRRdk.', '.krRRRrkkrRRRdk.', '..krRRRrrRRRdk..',
    '...krRRRRRRdk...', '....krRRRRdk....', '....krRRRRdk....', '...krRRRRRRdk...', '..krRRRddRRRdk..', '.krRRRdkkdRRRdk.',
    '.krRRdk..kdRRdk.', '.kdddk....kdddk.', '..kkk......kkk..', '................',
  ],
  // Yes
  [
    '................', '............kk..', '...........kggk.', '..........kggGDk', '.........kggGDk.', '........kggGDk..',
    '..kk...kggGDk...', '.kggk.kggGDk....', 'kgGGGkggGDk.....', 'kGGGGGGGDk......', '.kGGGGGDk.......', '..kGGGDk........',
    '...kDDk.........', '....kk..........', '................', '................',
  ],
  // Back to the title
  [
    '................', '.......kk.......', '......kRRk.kk...', '.....krRRRkdk...', '....krRRRRRdk...', '...krRRRRRRRdk..',
    '..krRRRRRRRRRdk.', '.kddddddddddddk.', '.kklllllllllskk.', '..klllkkkkllsk..', '..klllkGDkllsk..', '..klllkGDkllsk..',
    '..klllkGDkllsk..', '..kssskGDksssk..', '..kkkkkkkkkkkk..', '................',
  ],
];
const ICON_INKS = {
  k: INK, g: '8ce058', G: '40b848', D: '24803c', l: 'ebedef', s: 'a5adb6', d: '63687c', r: 'f08068', R: 'd03c30',
};
ICONS.forEach((icon, index) => {
  const inks = index === 2 || index === 4 ? { ...ICON_INKS, d: '8c2034' } : ICON_INKS;
  icon.forEach((line, y) => [...line].forEach((ink, x) => ink !== '.' && put(index * ICON + x, LOGO_HEIGHT + y, inks[ink])));
});

writeFileSync('src/content/tilesets/z4kids/title.png', encodePng(sheet));
