// Draws the symbols of the map: its button in the inventory, one sign per land and the marks on it.
//   node scripts/draw-map.mjs
import { writeFileSync } from 'node:fs';
import { encodePng } from './png.mjs';

const ICON = 16;
const INKS = {
  k: '201729', // outline
  p: 'f4e4b4', P: 'dcc080', q: 'b08a54', // paper
  r: 'd03c30', R: '8c2034',
  g: '8ce058', G: '40b848', D: '24803c',
  b: '58b0e8', B: '2070b8',
  w: 'ffffff', s: 'c4d4e4', S: '8098b8',
  o: 'f8b048', O: 'e07828', u: 'a84820',
  t: '8a5a3c', T: '5c3828',
  y: 'fcdc68', Y: 'f0b030', z: 'c07828',
  f: 'ecd0a8', F: 'c8a078', h: '744830', H: '4c2c24',
  n: '6c6478', N: '484058', m: '9890a4',
};

/** In the order of `MAP_FRAMES`. */
const ICONS = [
  // Map, folded twice, with a trail to a cross
  [
    '................', '.kkk......kkk...', '.kppkkk.kkPPkkk.', '.kpppPPkkpPPppk.', '.kgGpPPppPPbBpk.', '.kGGpPPppPPbBpk.',
    '.kgppPqppPPbbpk.', '.kppqPPppPPpbpk.', '.kpqpPPppPrprpk.', '.kpqpPPqpPPrppk.', '.kppqPqpqPrprpk.', '.kpppPPppPPpppk.',
    '.kkkpPPkkpPPppk.', '...kkkk..kkPpkk.', '...........kkk..', '................',
  ],
  // Mouth of a cave
  [
    '................', '................', '.....kkkkkk.....', '...kkmmmmnnkk...', '..kmmmnnnnnnNk..', '..kmnkkkkkknNk..',
    '.kmnkkkkkkkknNk.', '.kmnkkkkkkkknNk.', '.kmkkkkkkkkkkNk.', '.knkkkkkkkkkkNk.', '.knkkkkkkkkkkNk.', '.knkkkkkkkkkkNk.',
    '.knkktttttTkkNk.', '.kNktttttTTTkNk.', '..kkkkkkkkkkkk..', '................',
  ],
  // Castle: a tower with a flag
  [
    '.......kkkk.....', '.......krrRk....', '.......krRk.....', '.kkkk.kkkkkkkk..', '.kwsk.kwsk.kSk..', '.kwskkkwskkkSk..',
    '.kwssssssssSSk..', '.kkssssssssSkk..', '..kwsssssssSk...', '..kwskkskksSk...', '..kwskkskksSk...', '..kwssssssSSk...',
    '..kwsskkkkSSk...', '..kwskttTkSSk...', '..kwskttTkSSk...', '..kkkkkkkkkkk...',
  ],
  // Home: a tree
  [
    '................', '.....kkkkkk.....', '...kkgggGGGkk...', '..kggggGGGGGGk..', '..kgggGGGgGGDk..', '.kgggGGgGGGGDDk.',
    '.kggGGGGGGGGDDk.', '.kgGGgGGGGGDDDk.', '.kGGGGGGDGDDDDk.', '..kGGGDGDDDDDk..', '..kkDDDDDDDDkk..', '....kkkttTkk....',
    '......kttTk.....', '.....kttttTk....', '.....kkkkkkk....', '................',
  ],
  // Desert: a cactus
  [
    '................', '......kkkk......', '.....kgGGDk.....', '.....kgGGDk.....', '.kkk.kgGGDk.....', 'kgGDkkgGGDk.kkk.',
    'kgGDkkgGGDkkgGDk', 'kgGGGGGGGDkkgGDk', '.kGGGGGGGGGGGGDk', '..kkkkgGGGGGGDk.', '.....kgGGDkkkk..', '.....kgGGDk.....',
    '...kkkgGGDkkk...', '..kyyyyyyyyyzk..', '...kkkkkkkkkk...', '................',
  ],
  // Snow: a fir
  [
    '................', '.......kk.......', '......kwsk......', '.....kwwssk.....', '....kwwDDssk....', '...kkDGDDDDkk...',
    '....kwwsDssk....', '...kwwwsssssk...', '..kwwDGDDDssSk..', '..kkDGGDDDDDkk..', '...kwwsDDsssk...', '..kwwwssssssSk..',
    '.kwwGGDDDDDssSk.', '.kkkkkktTkkkkkk.', '......kttk......', '.......kk.......',
  ],
  // Autumn: a leaf
  [
    '................', '.......kk.......', '......koOk......', '.kk..koOOOk..kk.', '.kokkkoOOOkkkOk.', '.koOOkoOOOkOOuk.',
    '..koOOoOOOOOuk..', '.kkoOOOOOOOOukk.', 'kooOOOOOOOOOOuuk', '.koOOOOOOOOOuuk.', '..kkOOOOOOOukk..', '....kOOOOuuk....',
    '...koOkuukuuk...', '...kkk.kuk.kk...', '.......kTk......', '........k.......',
  ],
  // Mark: the hero
  [
    '...kkkkk...', '..khhhhhk..', '.khhhhhhhk.', 'khhHhhHhhhk', 'khHffffFHhk', 'kHfkffkfFHk', '.kfkffkfFk.', '.kffffffFk.', '..kkffFkk..', '.krrrrrRRk.', '..kkkkkkk..',
  ],
  // Mark: a closed chest
  [
    '.kkkkkkk.', 'kyYYYYYzk', 'kYtttttzk', 'kkkkykkkk', 'kYttyttzk', 'kYtttttzk', '.kkkkkkk.',
  ],
  // Mark: a door that needs a key
  [
    '.kkkkkkk.', 'kmmmmmnnk', 'kmkkkkknk', 'kkkyyykkk', 'kyykkyYYk', 'kYykkYYzk', 'kYYkYYzzk', '.kkkkkkk.',
  ],
  // Mark: the way into a cave
  [
    '..kkkkk..', '.kmmmnnk.', 'kmkkkkknk', 'kmkkkkknk', 'knkkkkkNk', 'kkkkkkkkk',
  ],
  // The same three for a map on which a tile is hardly larger than a pixel
  ['kkkkkkk', 'kyYYYzk', 'kktyttk', 'kYtttzk', 'kkkkkkk'],
  ['.kkkkk.', '.kmknk.', 'kyYYYzk', 'kYYkYzk', 'kkkkkkk'],
  ['.kkkkk.', 'kmmmnnk', 'kmkkknk', 'knkkkNk', 'kkkkkkk'],
];

const sheet = { width: ICONS.length * ICON, height: ICON, data: new Uint8Array(ICONS.length * ICON * ICON * 4) };
ICONS.forEach((icon, index) => {
  // Marks are in the middle, so the map can center them on their tile.
  const [left, top] = [Math.floor((ICON - icon[0].length) / 2), Math.floor((ICON - icon.length) / 2)];
  icon.forEach((line, y) => {
    if (line.length !== icon[0].length) throw new Error(`Row ${y} of symbol ${index} has ${line.length} pixels.`);
    [...line].forEach((ink, x) => {
      if (ink === '.') return;
      const color = [0, 2, 4].map((from) => parseInt(INKS[ink].slice(from, from + 2), 16));
      sheet.data.set([...color, 255], ((top + y) * sheet.width + index * ICON + left + x) * 4);
    });
  });
});

writeFileSync('src/content/tilesets/z4kids/map.png', encodePng(sheet));
