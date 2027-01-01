// Draws the buttons of a gamepad for the hints. They show where a button is, because every maker writes something else on it.
//   node scripts/draw-pad.mjs
import { writeFileSync } from 'node:fs';
import { encodePng } from './png.mjs';

const ICON = 16;
const INKS = {
  k: '201626', // outline, the same as on the keys
  w: 'f0f0f6', // face of the keys
  y: 'fcdc68', Y: 'f0b030', // the button to press
  n: 'a8a2b8', // the others
};

const ROUND = ['.kkkk.', 'kffffk', 'kffffk', 'kffffk', 'kddddk', '.kkkk.'];
/** Upper, left, right and lower button. */
const PLACES = { swap: [5, 0], item: [0, 5], back: [10, 5], use: [5, 10] };

const diamond = (pressed) => {
  const icon = Array.from({ length: ICON }, () => Array(ICON).fill('.'));
  for (const [name, [left, top]] of Object.entries(PLACES)) {
    const [face, edge] = name === pressed ? ['y', 'Y'] : ['n', 'n'];
    ROUND.forEach((line, y) => {
      [...line].forEach((ink, x) => {
        if (ink !== '.') icon[top + y][left + x] = { k: 'k', f: face, d: edge }[ink];
      });
    });
    if (name === pressed) icon[top + 1][left + 1] = 'w';
  }
  return icon.map((line) => line.join(''));
};

/** In the order of `PAD_FRAMES`. */
const ICONS = [
  diamond('use'),
  diamond('item'),
  diamond('swap'),
  // The button for menus, three lines in a circle
  [
    '................', '.....kkkkkk.....', '...kkwwwwwwkk...', '..kwwwwwwwwwwk..', '..kwwkkkkkkwwk..', '.kwwwwwwwwwwwwk.',
    '.kwwwkkkkkkwwwk.', '.kwwwwwwwwwwwwk.', '..kwwkkkkkkwwk..', '..kwwwwwwwwwwk..', '..kkkwwwwwwkkk..', '..kkkkkkkkkkkk..',
    '...kkkkkkkkkk...', '.....kkkkkk.....', '................', '................',
  ],
];

const sheet = { width: ICONS.length * ICON, height: ICON, data: new Uint8Array(ICONS.length * ICON * ICON * 4) };
ICONS.forEach((icon, index) => {
  icon.forEach((line, y) => {
    if (line.length !== ICON) throw new Error(`Row ${y} of symbol ${index} has ${line.length} pixels.`);
    [...line].forEach((ink, x) => {
      if (ink === '.') return;
      const color = [0, 2, 4].map((from) => parseInt(INKS[ink].slice(from, from + 2), 16));
      sheet.data.set([...color, 255], (y * sheet.width + index * ICON + x) * 4);
    });
  });
});

writeFileSync('src/content/tilesets/z4kids/pad.png', encodePng(sheet));
