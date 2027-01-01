// Draws what makes the village special: houses of different shapes with colored roofs, the shed, the weathercock, hens,
// colored flowers, and the boards in front of the shed in `obstacles.png`.
//   node scripts/draw-village.mjs
// Houses and flowers are recolored pixels of `overworld.png`, everything else uses its colors.
import { readFileSync, writeFileSync } from 'node:fs';
import { decodePng, encodePng } from './png.mjs';

const TILE = 16;
const COLUMNS = 16;
const ROWS = 19;
const TILESETS = 'src/content/tilesets';

const overworld = decodePng(readFileSync(`${TILESETS}/armm1998/overworld.png`));
const sheet = { width: COLUMNS * TILE, height: ROWS * TILE, data: new Uint8Array(COLUMNS * ROWS * TILE * TILE * 4) };

const INKS = {
  // Wood of the houses, from dark to light
  d: '201729', a: '563a3f', c: '79584f', b: '94785c',
  // Hens: outline, feathers, comb, beak, eye
  o: '4a3244', k: '201729', r: 'd63634', y: 'f0a83c',
  // Weathercock: outline, three tones and a gleam, comb
  O: '3e2a2e', 1: 'a05a28', 2: 'de8c28', 3: 'fac03c', 4: 'fff6b0', R: 'c83a34',
  // Stone of the plinth
  S: '4e5262', T: '788096', U: 'a0a4b4', V: 'c8ccd4',
  // Straw and eggs
  h: 'f4d468', i: 'cc9434', j: '8c5428', e: 'faf0dc', f: 'd4b088',
};
const HENS = {
  brown: { w: 'd08a50', s: 'a05a38' },
  white: { w: 'faf0e4', s: 'd0b8b4' },
};
/** Bronze that has stood in the rain for a long time. */
const TARNISHED = { 1: '3c5a5c', 2: '5c8480', 3: '86aa9c', 4: 'b4d0bc', R: '5c8480' };

const colorOf = (hex) => [0, 2, 4].map((from) => parseInt(hex.slice(from, from + 2), 16)).concat(255);
const read = ({ data, width }, x, y) => [...data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)];
const write = ({ data, width }, x, y, color) => {
  data.set(color, (y * width + x) * 4);
};
const hexOf = (color) => color.slice(0, 3).map((value) => value.toString(16).padStart(2, '0')).join('');

/** Pixels of a picture as text, a dot leaves the ground as it is. */
function stamp(target, picture, left, top, inks = {}) {
  picture.forEach((line, y) => {
    [...line].forEach((ink, x) => {
      if (ink !== '.') write(target, left + x, top + y, colorOf(inks[ink] ?? INKS[ink]));
    });
  });
}
const mirrored = (picture) => picture.map((line) => [...line.padEnd(TILE, '.')].reverse().join(''));

/** Flat shadow on the ground, where nothing else is drawn. */
function shadow(centerX, centerY, radiusX, radiusY) {
  for (let y = Math.floor(centerY - radiusY); y <= centerY + radiusY; y++) {
    for (let x = Math.floor(centerX - radiusX); x <= centerX + radiusX; x++) {
      const isInside = ((x + 0.5 - centerX) / radiusX) ** 2 + ((y + 0.5 - centerY) / radiusY) ** 2 <= 1;
      if (isInside && read(sheet, x, y)[3] === 0) write(sheet, x, y, [0x20, 0x17, 0x29, 102]);
    }
  }
}

// Houses

const HOUSE = { left: 6 * TILE, top: 0, size: 5 * TILE };
const house = (x, y) => read(overworld, HOUSE.left + x, HOUSE.top + y);

/** Planks of the roof: everything light between the beams along its edges. */
function findRoof() {
  const roof = new Set();
  const open = [[12, 25], [22, 25], [32, 20], [47, 20], [56, 25], [66, 28]];
  while (open.length > 0) {
    const [x, y] = open.pop();
    const id = y * HOUSE.size + x;
    if (roof.has(id) || ![INKS.b, INKS.c].includes(hexOf(house(x, y)))) continue;
    roof.add(id);
    open.push([x + 1, y], [x - 1, y], [x, y + 1], [x, y - 1]);
  }
  return roof;
}
const ROOF = findRoof();

/** `light` and `mid` for the planks, `dark` for the gaps between them. */
const ROOFS = {
  blue: { light: '5f8fc4', mid: '47709f', dark: '33496f' },
  red: { light: 'cc6650', mid: 'a84a44', dark: '6e2f3c' },
  yellow: { light: 'dcae54', mid: 'bb8440', dark: '7c5236' },
  purple: { light: '9a7cb8', mid: '785c98', dark: '513f6c' },
  green: { light: '6fa45c', mid: '4f8250', dark: '335a46' },
};

function roofed(x, y, { light, mid, dark }) {
  const color = house(x, y);
  if (ROOF.has(y * HOUSE.size + x)) return colorOf(hexOf(color) === INKS.b ? light : mid);
  const isGap = hexOf(color) === INKS.a && [-1, 1, -2, 2].filter((dx) => ROOF.has(y * HOUSE.size + x + dx)).length > 1;
  return isGap ? colorOf(dark) : color;
}

function drawHouse(roof, left, top) {
  for (let y = 0; y < HOUSE.size; y++) for (let x = 0; x < HOUSE.size; x++) write(sheet, left + x, top + y, roofed(x, y, ROOFS[roof]));
}

/** The outer and the middle tiles of a house without the windows. The middle moves down, so that both slopes meet. */
function drawShed(left, top) {
  const DROP = 8;
  /** Below the beam of the gable and above the arch of the door there is only wall. */
  const WALL = { from: 47, to: 53 };
  for (let y = 0; y < HOUSE.size; y++) {
    for (let x = 0; x < 3 * TILE; x++) {
      const isMiddle = x >= TILE && x < 2 * TILE;
      if (isMiddle && y < DROP) continue;
      const isWall = isMiddle && y >= WALL.from && y <= WALL.to;
      const color = house(x + TILE * Math.floor(x / TILE), isMiddle && y < WALL.from ? y - DROP : y);
      write(sheet, left + x, top + y, isWall ? colorOf(y === 50 && x % 9 < 5 ? INKS.a : INKS.c) : color);
    }
  }
}

/** Chimney of the second house of the package, without the planks around it. Its foot follows a slope of the roof. */
function drawChimney(left, top) {
  const CHIMNEY = { left: 11 * TILE + 14, top: 5, width: 15, height: 23 };
  for (let y = 0; y < CHIMNEY.height; y++) {
    for (let x = 0; x < CHIMNEY.width; x++) {
      const isCap = y < 9;
      if (!isCap && (x < 2 || x > 13)) continue;
      const color = read(overworld, CHIMNEY.left + x, CHIMNEY.top + y);
      if (color[3] === 255) write(sheet, left + x, top + y, color);
    }
  }
}

/**
 * House that shows the long side of its roof: a low cottage or a hall, always an odd number of tiles wide
 * with the door in the middle. Wall, door, windows and posts are those of the other houses, the roof has
 * their planks and beams.
 */
function drawLongHouse(roof, left, top, { columns, rows, windows }) {
  const width = columns * TILE;
  const shift = (5 - rows) * TILE;
  const put = (x, y, color) => write(sheet, left + x, top + y, color);
  const { light, mid, dark } = ROOFS[roof];
  const eave = 46 - shift;
  const WALL = { left: 5 * TILE, from: 16, length: 48 };
  // Wall of the house without windows, from the post on the left to the one on the right
  for (let y = eave; y < 5 * TILE - shift; y++) {
    for (let x = 0; x < width; x++) {
      const right = width - 1 - x;
      const source = x < 16 ? x : right < 16 ? HOUSE.size - 1 - right : WALL.from + ((x - 16) % WALL.length);
      const isPost = x < 12 || right < 12;
      const color = isPost ? house(source, Math.max(y + shift, 53)) : house(WALL.left + source, Math.min(y + shift, 76));
      const isGround = !isPost && y + shift > 76;
      if (!isGround) put(x, y, color);
    }
  }
  const copy = (from, to, rowFrom, rowTo, target) => {
    for (let y = rowFrom; y <= rowTo; y++) for (let x = from; x <= to; x++) put(target + x - from, y - shift, house(x, y));
  };
  copy(32, 47, 55, 76, (width - TILE) / 2);
  windows.forEach((x) => {
    copy(15, 30, 53, 69, x);
  });
  // Planks from the ridge to the eaves. The roof gets a little wider on its way down.
  const ridge = 5;
  const edge = (y) => Math.round(5 - (3 * (y - ridge)) / (eave - ridge));
  for (let y = ridge; y < eave; y++) {
    for (let x = edge(y); x < width - edge(y); x++) {
      const plank = Math.floor(x / 11);
      const seam = x % 11 === (y > ridge + 8 + ((plank * 13) % 17) ? 0 : 1);
      const isShaded = x > width - 15;
      const isGrain = (x * 7 + Math.floor(y / 2) * 11 + plank * 5) % 23 === 0;
      const isSide = Math.min(x, width - 1 - x) - edge(y);
      const beam = isSide === 0 ? INKS.a : isSide < 3 ? INKS[x < 9 ? 'b' : 'c'] : isSide === 3 ? INKS.d : undefined;
      const shade = y === ridge + 3 || y === ridge + 4 ? dark : undefined;
      put(x, y, colorOf(beam ?? shade ?? (seam ? dark : isGrain !== isShaded ? mid : light)));
    }
  }
  // Beams along the ridge and the eaves, below it the shadow on the wall
  const beam = (y, inks, inset) => {
    [...inks].forEach((ink, row) => {
      for (let x = inset; x < width - inset; x++) {
        const isEnd = x === inset || x === width - 1 - inset;
        const isNotch = ink === 'b' && (x * 5) % 37 < 3;
        // The ends bend up a little, like the gables of the other houses.
        const isBent = Math.min(x, width - 1 - x) < inset + 9;
        put(x, y + row - (isBent ? 1 : 0), colorOf(INKS[isEnd ? 'a' : isNotch ? 'c' : ink]));
      }
    });
  };
  beam(ridge - 2, 'abbca', 3);
  beam(eave - 4, 'abbcad', 1);
  for (let x = 12; x < width - 12; x++) for (let y = eave + 2; y < eave + 4; y++) put(x, y, colorOf(y === eave + 2 ? INKS.d : INKS.a));
}

['blue', 'red', 'green'].forEach((roof, index) => {
  drawHouse(roof, index * HOUSE.size, 0);
});
drawChimney(2 * HOUSE.size + 50, 4);
drawLongHouse('purple', 0, HOUSE.size, { columns: 5, rows: 4, windows: [14, 50] });
drawLongHouse('yellow', 0, 14 * TILE, { columns: 9, rows: 5, windows: [16, 38, 106] });
drawChimney(112, 14 * TILE + 1);
drawShed(10 * TILE, HOUSE.size);

/** Course of stones between wall and ground. It reaches the edge of the tile, so that no paving shows a cut below the wall. */
function addPlinth(left, top, width, height) {
  const isWall = (x, y) => read(sheet, left + x, top + y)[3] === 255;
  for (let x = 0; x < width; x++) {
    let bottom = height - 1;
    while (bottom > height - 10 && !isWall(x, bottom)) bottom -= 1;
    if (bottom <= height - 10) continue;
    for (let y = Math.min(bottom + 1, height - 4); y < height; y++) {
      const row = Math.max(0, y - height + 4);
      const ink = row === 3 ? 'd' : x % 9 === 4 && row > 0 ? 'S' : row === 0 ? 'U' : 'T';
      write(sheet, left + x, top + y, colorOf(INKS[ink]));
    }
  }
}
[0, 1, 2].forEach((index) => {
  addPlinth(index * HOUSE.size, 0, HOUSE.size, HOUSE.size);
});
addPlinth(0, HOUSE.size, HOUSE.size, 4 * TILE);
addPlinth(0, 14 * TILE, 9 * TILE, HOUSE.size);

// Weathercock: looking right, to the front, left and to the back. First tarnished, then polished.

const PLINTH = [
  '......OSUO......',
  '......OSUO......',
  '......OSUO......',
  '......OSUO......',
  '....OOOSUOOO....',
  '...OVVVVVVVUO...',
  '...OUUUUUUUTO...',
  '...OTTTTTTTSO...',
  '..OVVVVVVVVVUO..',
  '..OUUUUTUUUUTO..',
  '..OTUUUUUTTTSO..',
  '..OSTTTTTTSSSO..',
  '...OOOOOOOOOO...',
];
const SIDE = [
  '.........RR.R...',
  '........ORRRR...',
  '.OO.....O33RO...',
  'O33O...O343kO...',
  'O3223..O33332O..',
  'O32O33OO332222O.',
  'O2O333333321RO..',
  '.O3233333321RO..',
  '.O3322233332O...',
  '..O32222222O....',
  '..O13222221O....',
  '...OO11111O.....',
  '.....OOOOO......',
  '......OSO.......',
  '.O....OSUO..OO..',
  '.3O3333SU3333O4.',
  '.O....OSUO..OO..',
  '......OSUO......',
  '......OSUO......',
];
const FRONT = [
  '.......RR.......',
  '......ORRO......',
  '......O33O......',
  '.....Ok33kO.....',
  '.....O3223O.....',
  '.....O3RR2O.....',
  '....O33RR32O....',
  '....O343332O....',
  '....O333332O....',
  '....O332222O....',
  '.....O3222O.....',
  '.....O1221O.....',
  '......OOOO......',
  '......OSO.......',
  '......OSUO......',
  '......3SU3......',
  '......OSUO......',
  '......OSUO......',
  '......OSUO......',
];
const BACK = FRONT.map((line, y) => (y >= 3 && y < 7 ? line.replaceAll('k', '3').replaceAll('R', '2') : line));
[TARNISHED, {}].forEach((inks, state) => {
  [SIDE, FRONT, mirrored(SIDE), BACK].forEach((cock, turn) => {
    const left = (4 * state + turn) * TILE;
    const top = 10 * TILE;
    stamp(sheet, PLINTH, left, top + 19);
    stamp(sheet, cock, left, top, inks);
    shadow(left + 9, top + 30, 6.9, 2);
  });
});

// Hens, looking to the left: standing, pecking, a step, and two beats of the wings.

const HEN = [
  [
    '', '', '',
    '....rr',
    '...orro',
    '..owwwwo....oo',
    '..owkwwo..oowo',
    '.yywwwwwoowwwo',
    '..rrwwwwwwwwso',
    '..orwwwwwssswo',
    '...owwwwwwssso',
    '...oswwwwwwso',
    '....osssssso',
    '.....oyooyo',
    '.....yy.yy',
  ],
  [
    '', '', '', '', '', '',
    '............oo',
    '......oooo.owo',
    '....oowwwwowwo',
    '...owwwwwwwwso',
    '..orwwwwwsssso',
    '.orrwwwwwwsso',
    '.owkwwssssso',
    '.oowwo.yo.yo',
    '.yyoo.yy.yy',
  ],
  [
    '', '',
    '....rr',
    '...orro',
    '..owwwwo....oo',
    '..owkwwo..oowo',
    '.yywwwwwoowwwo',
    '..rrwwwwwwwwso',
    '..orwwwwwssswo',
    '...owwwwwwssso',
    '...oswwwwwwso',
    '....osssssso',
    '....oyo.oyo',
    '...yy....yy',
  ],
  [
    '',
    '.......oo',
    '....rr.owo',
    '...orro.owwo',
    '..owwwwoowwwo',
    '..owkwwowwwso.oo',
    '.yywwwwwwwssoowo',
    '..rrwwwwwwsowwwo',
    '..orwwwwwwwwwso',
    '...oswwwwwwsso',
    '....ossssssoo',
    '.....yo.yo',
  ],
  [
    '', '',
    '....rr',
    '...orro',
    '..owwwwo......oo',
    '..owkwwoo...oowo',
    '.yywwwwwwooowwwo',
    '..rrwwwwwwwwwwo',
    '..orwwsssswwso',
    '...oswowwwsoo',
    '....ooowwwso',
    '......oowwso',
    '........ooo',
  ],
];
Object.values(HENS).forEach((inks, kind) => {
  HEN.forEach((picture, pose) => {
    const left = (5 * kind + pose) * TILE;
    stamp(sheet, picture, left, 12 * TILE, inks);
    // In the air the game draws the shadow further down.
    if (pose < 3) shadow(left + 8.5, 12 * TILE + 14, 5.5, 1.6);
  });
});
const FEATHERS = [
  ['', '', '', '', '', '......ww', '....wwsw.w', '....ws.wws', '......ww.s', '.....wsw', '......s'],
  ['', '', '...ww', '...sw.....w', '.........ws', '.......w', '..w...ws', '..sw......w', '..........sw', '.....ww', '.....s'],
  ['', '', '', '', '..w..........w', '..s.........w', '', '.......w', '', '.w...........w', '.sw.........ws', '', '......w', '......sw'],
];
FEATHERS.forEach((picture, step) => {
  stamp(sheet, picture, (10 + step) * TILE, 12 * TILE, HENS.white);
});

// Flowers in two shapes and four colors, and a nest

const PETALS = [
  ['8cc4f4', '4a80d0'],
  ['f0705c', 'b83a44'],
  ['fcdc60', 'd89834'],
  ['f4a8d8', 'b868a8'],
];
PETALS.forEach((petals, index) => {
  [443, 483].forEach((frame, shape) => {
    for (let y = 0; y < TILE; y++) {
      for (let x = 0; x < TILE; x++) {
        const color = read(overworld, (frame % 40) * TILE + x, Math.floor(frame / 40) * TILE + y);
        if (!color[3]) continue;
        // Petals and centers of the white flowers, the leaves stay green.
        const petal = { e8f8d0: petals[0], '60d0c0': petals[1] }[hexOf(color)];
        write(sheet, (2 * index + shape) * TILE + x, 13 * TILE + y, petal ? colorOf(petal) : color);
      }
    }
  });
});
stamp(sheet, [
  '', '', '', '', '',
  '......eee.ee',
  '....heeefeeef.h',
  '..hhheeffeeffhh',
  '.hihhhihhhihhihi',
  '.jhihhhihihhhijh',
  '.ijhhihhhhihhjhi',
  '..ijihhihhhijij',
  '...jijjijijjij',
], 8 * TILE, 13 * TILE);
shadow(8 * TILE + 8.5, 13 * TILE + 12, 7, 2);

// Low stone wall: the parapet and the stones of the castle. Left end, middle, right end, and a pillar.

const WALL = { left: 22 * TILE, cap: { from: 44, to: 51 }, face: { from: 57, to: 59 }, foot: { from: 81, to: 84 } };
const wallRows = [WALL.cap, WALL.face, WALL.foot].flatMap(({ from, to }) => Array.from({ length: to - from + 1 }, (_, i) => from + i));
const wallPixel = (x, row) => read(overworld, WALL.left + x, row);
for (let part = 0; part < 3; part++) {
  const left = (12 + part) * TILE;
  const top = 14 * TILE + TILE - wallRows.length;
  wallRows.forEach((row, y) => {
    for (let x = 0; x < TILE; x++) {
      const isEnd = (part === 0 && x === 0) || (part === 2 && x === TILE - 1);
      write(sheet, left + x, top + y, isEnd ? colorOf(INKS.d) : wallPixel(TILE + x, row));
    }
  });
}
const PILLAR = { left: 458, top: 405, width: 13, height: 20 };
for (let y = 0; y < PILLAR.height; y++) {
  for (let x = 0; x < PILLAR.width; x++) {
    const color = read(overworld, PILLAR.left + x, PILLAR.top + y);
    if (color[3] === 255) write(sheet, 15 * TILE + 2 + x, 14 * TILE + 11 + y, color);
  }
}
shadow(15 * TILE + 9, 16 * TILE - 2, 7, 2);

// Hole in the ground: the one of the mine without the floor around it

const mine = decodePng(readFileSync(`${TILESETS}/z4kids/mine.png`));
for (let y = 0; y < TILE; y++) {
  for (let x = 0; x < TILE; x++) {
    if (((x - 7.5) / 7.5) ** 2 + ((y - 8) / 6.5) ** 2 <= 1) write(sheet, 9 * TILE + x, 15 * TILE + y, read(mine, 17 * TILE + x, y));
  }
}

// Rowing boat seen from above and the front like everything else: into its inside, and onto the planks of its near side.
// Tones, grain and foam are those of the benches and the rocks in the water.

const BOAT = { left: 12 * TILE + 1, top: 16 * TILE + 3, width: 46 };
/** Height of an edge at every column, written as runs of [height, columns]. */
const edge = (...runs) => runs.flatMap(([y, columns]) => Array(columns).fill(y));
const FAR_RIM = edge([4, 2], [3, 4], [2, 8], [1, 29], [2, 2], [3, 1]);
const NEAR_RIM = edge([5, 1], [6, 1], [7, 2], [8, 2], [9, 3], [10, 3], [11, 4], [12, 6], [13, 21], [12, 2], [11, 1]);
const WATERLINE = edge([8, 1], [10, 1], [12, 1], [13, 1], [14, 2], [15, 2], [16, 3], [17, 5], [18, 27], [17, 2], [16, 1]);
const WOOD = { dark: colorOf(INKS.d), edge: colorOf(INKS.a), shade: colorOf(INKS.c), plain: colorOf(INKS.b), light: colorOf('bc9a78') };
const FOAM = colorOf('ffffff');
const SPRAY = colorOf('52a8e0');
const plot = (x, y, color) => {
  write(sheet, BOAT.left + x, BOAT.top + y, color);
};
const strokes = (color, ...list) => {
  list.forEach(([x, y, width]) => {
    for (let i = 0; i < width; i++) plot(x + i, y, color);
  });
};

for (let x = 0; x < BOAT.width; x++) {
  const [back, front, water] = [FAR_RIM[x], NEAR_RIM[x], WATERLINE[x]];
  // Inside: the far planks stand in shadow, the floor lies in the light
  for (let y = back; y < front; y++) plot(x, y, y - back < 4 ? WOOD.edge : WOOD.shade);
  // Near side, darker and wet towards the water
  for (let y = front + 1; y <= water; y++) plot(x, y, water - y < 2 || x === 45 ? WOOD.edge : WOOD.shade);
}
strokes(WOOD.edge, [10, 8, 4], [22, 9, 7], [35, 9, 7], [23, 6, 2], [26, 11, 2], [37, 6, 3], [40, 11, 2]);
strokes(WOOD.dark, [20, 4, 8], [34, 4, 8], [9, 5, 5]);
// Seam between the two planks of the near side, and its grain
strokes(WOOD.edge, [5, 11, 2], [8, 12, 2], [11, 13, 3], [15, 14, 6], [22, 15, 9], [33, 15, 10], [17, 16, 2], [29, 14, 2], [38, 14, 2]);
strokes(WOOD.dark, [20, 18, 6], [30, 18, 14], [43, 17, 2], [12, 17, 3], [7, 15, 1]);

[14, 28].forEach((left) => {
  for (let y = 4; y < NEAR_RIM[left]; y++) {
    strokes(WOOD.light, [left, y, 1]);
    strokes(WOOD.plain, [left + 1, y, 4]);
    strokes(WOOD.shade, [left + 5, y, 1]);
    strokes(WOOD.dark, [left + 6, y, 1]);
  }
  strokes(WOOD.edge, [left, 3, 6]);
  strokes(WOOD.shade, [left + 2, 5, 1], [left + 3, 7, 1], [left + 2, 10, 1]);
});

// The rim: a plank all around, its near edge catches the light
for (let x = 0; x < BOAT.width; x++) {
  plot(x, FAR_RIM[x], WOOD.edge);
  plot(x, FAR_RIM[x] + 1, WOOD.plain);
  plot(x, NEAR_RIM[x] - 1, WOOD.light);
  plot(x, NEAR_RIM[x], WOOD.plain);
}
for (let y = 3; y < 12; y++) {
  strokes(WOOD.plain, [42, y, 2]);
  strokes(WOOD.shade, [44, y, 1]);
  strokes(WOOD.edge, [45, y, 1]);
}
strokes(WOOD.plain, [42, 12, 2]);
strokes(WOOD.shade, [20, 2, 1], [33, 2, 1], [24, 13, 1], [36, 13, 1], [43, 5, 1], [43, 9, 1]);
strokes(WOOD.edge, [0, 5, 1], [0, 6, 1]);

// Foam along the waterline, and the shadow on the water
for (let x = 0; x < BOAT.width; x++) {
  if (x > 1) plot(x, WATERLINE[x] + 1, FOAM);
  if (x > 4) [2, 3].forEach((down) => plot(x, WATERLINE[x] + down, [0x20, 0x17, 0x29, 102]));
}
strokes(FOAM, [13, 19, 3], [27, 20, 5], [39, 20, 3], [46, 16, 1], [1, 12, 1]);
strokes(SPRAY, [0, 11, 1], [1, 13, 1], [46, 15, 1], [46, 17, 1], [12, 19, 1], [26, 20, 1], [32, 20, 1], [38, 20, 1], [42, 20, 1]);
stamp(sheet, [
  '...n............',
  '...n......n.....',
  '..mn......n..g..',
  '..nn.g...mn..g..',
  '...g.g...nn.g...',
  '.g.g.gg...g.g...',
  '.g.gGg.g..g.g.g.',
  '..gg.Gg..gg.Gg..',
  '..gG.Gg..gG.Gg..',
  '...G.Gg...GGG...',
  '...GGG....GGG...',
  '...GGG....GG....',
  '....GG....GG....',
  '..wwGGww.wGGww..',
  '.w..ww..w.ww..w.',
], 12 * TILE, 18 * TILE, { n: '79584f', m: '94785c', g: '36a441', G: '1f6b3e', w: '52a8e0' });

writeFileSync(`${TILESETS}/z4kids/village.png`, encodePng(sheet));

// Boards in front of the shed: two tiles of the doorway and the rubble on the ground. Beside them what the bomb leaves.

const obstacles = decodePng(readFileSync(`${TILESETS}/z4kids/obstacles.png`));
const BOARDS = { column: 8, rows: [0, 1, 2], splinters: 9 };
for (let y = 0; y < 3 * TILE; y++) {
  for (let x = 0; x < 2 * TILE; x++) write(obstacles, BOARDS.column * TILE + x, y, [0, 0, 0, 0]);
}
/** Upright boards, a beam across and a crack that a bomb will find. */
for (let y = 5; y < 27; y++) {
  for (let x = 0; x < TILE; x++) {
    const seam = x % 5;
    const isCorner = y === 5 && (x < 3 || x > 12);
    if (isCorner) continue;
    const ink = x === 0 || x === 15 || y === 26 ? 'd' : seam === 0 ? 'a' : seam === 1 ? 'b' : (x * 7 + y * 3) % 11 === 0 ? 'a' : 'c';
    write(obstacles, BOARDS.column * TILE + x, y, colorOf(INKS[ink]));
  }
}
const CRACK = [[9, 6], [8, 7], [8, 8], [7, 9], [6, 10], [7, 11], [8, 11], [9, 12], [8, 13], [7, 14], [7, 15], [6, 16], [5, 17], [6, 18], [7, 19], [8, 20], [7, 21], [7, 22], [6, 23], [6, 24], [10, 13], [11, 14], [12, 14], [5, 11], [4, 11], [3, 12], [9, 21], [10, 22], [4, 18], [3, 18]];
CRACK.forEach(([x, y]) => {
  write(obstacles, BOARDS.column * TILE + x, y, colorOf(INKS.d));
  if (x < 14) write(obstacles, BOARDS.column * TILE + x + 1, y, colorOf(y % 3 === 0 ? INKS.b : INKS.d));
});
stamp(obstacles, [
  'dbbbbbbbbbbbbbbd',
  'dcSccccccccccScd',
  'daaaaaaaaaaaaaad',
], BOARDS.column * TILE, 8);
stamp(obstacles, [
  'dbbbbbbbbbbbbbbd',
  'dcSccccccccccScd',
  'daaaaaaaaaaaaaad',
], BOARDS.column * TILE, 20);
// Two stones have already fallen out.
stamp(obstacles, [
  '', '....dddd',
  '...dVVUUd..ddd',
  '..dVUUUTTddVUTd',
  '..dUUUTTSddUTTSd',
  '..dTTTTSSdTTSSd',
  '...dSSSSd.dddd',
  '....dddd',
], BOARDS.column * TILE, 2 * TILE);
stamp(obstacles, [
  '', '', '...aa', '..dbca.....d', '...dd.....dba', '......d..dbcd', '.....dbd..dd', '..d...dbd', '.dbd...d...aa', '..dcd.....dbbd', '...d.......dd',
], BOARDS.splinters * TILE, 2 * TILE);
writeFileSync(`${TILESETS}/z4kids/obstacles.png`, encodePng(obstacles));
