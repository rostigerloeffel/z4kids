// What the drafts are made of: tones from dark to light, colors in the draft, texture.
import { material } from './shade.mjs';

const INK = [
  '#201626', '#1a0f17', '#171717', '#17191d', '#1c1d24', '#301c2a', '#3c141e', '#183224', '#212b44', '#32435b',
  '#3e2421', '#421b3c', '#551618', '#101013', '#1e1e24', '#181425', '#30222c',
];

const LINES = ['#301c2a'];
const MOSS = ['#1f5238', '#26743c', '#3a9a46', '#5cc050', '#a0e468'];

/** One recipe per row of `monsters`. */
export const MONSTERS = [
  { materials: [material('jelly', ['#6a2a72', '#96378c', '#c04ba6', '#e070c0', '#f8a8dc'], ['#c44aac'])] },
  {
    materials: [
      material('shell', ['#7a1f2e', '#ab3030', '#d84a34', '#f2744c', '#fca878'], ['#e2523a']),
      material('belly', ['#c4603c', '#e88c5c', '#fcb484', '#ffd8ac'], ['#fcc8a0']),
    ],
  },
  {
    materials: [
      material('rock', ['#3c3c52', '#585a70', '#7c8094', '#a0a4b4', '#c8ccd4'], ['#808498'], { texture: 'stone' }),
      material('moss', MOSS, ['#4cb048']),
    ],
  },
  {
    materials: [
      material('wing', ['#3c2c66', '#4c3a80', '#64509c', '#7e60b0', '#a484cc'], ['#7e60b0']),
      material('fur', ['#5a4490', '#7e60b0', '#a484cc', '#ccb0e8', '#e4d0f6'], ['#b498dc']),
    ],
  },
  {
    materials: [
      material('snow', ['#5b7aa6', '#8aaccb', '#bcd4ea', '#dceaf6', '#ffffff'], ['#d0e2f6'], { lift: 0.1 }),
      material('ice', ['#3d6a9e', '#4f8cbe', '#6eb4d8', '#a0e0fa', '#e4faff'], ['#6eaac8'], { texture: 'smooth' }),
    ],
  },
  {
    materials: [
      material('chitin', ['#38204a', '#54306a', '#764688', '#9a64a8', '#c090c8'], ['#6a3a78']),
      material('sting', ['#8a4a2c', '#be7832', '#e2a03c', '#ffcd5a'], ['#e2a03c'], { texture: 'smooth' }),
    ],
  },
  { materials: [material('coal', ['#2c212c', '#42363e', '#5c4a4e', '#786470', '#9c8890'], ['#5c4a4e'], { texture: 'stone' })] },
  {
    materials: [
      material('helmet', ['#4a4e64', '#686e84', '#8a92a6', '#b0b8c8', '#e0e6ee'], ['#788096'], { texture: 'smooth' }),
      material('bone', ['#a08868', '#c4ac84', '#dccca8', '#f0e6cc', '#fffaec'], ['#f0e6cc'], { texture: 'smooth', lift: 0.14 }),
      material('boot', ['#4e3030', '#683e2a', '#966038', '#b88050'], ['#9c6444'], { texture: 'smooth' }),
    ],
  },
].map((recipe) => ({ ink: INK, seams: LINES, ...recipe }));
MONSTERS.push(MONSTERS[7]);

const BARK = ['#302639', '#563a3f', '#79584f', '#94785c', '#b4946c'];
/** The three browns of the logs in the tileset. */
const TRUNK = ['#302639', '#563a3f', '#79584f', '#94785c'];
const LEAF = ['#2d5b43', '#2b7d4a', '#299750', '#2eca5c', '#50eb6c'];
const wood = material('wood', ['#302838', '#603038', '#885040', '#a87048', '#c89060'], ['#71423d', '#9c6444', '#4e2e33', '#c28c55'], { texture: 'wood' });
const METAL = ['#3a3c46', '#525460', '#767a86', '#aaaeb8', '#6c7080', '#8e92a0', '#4e5262', '#464850', '#2b2f35', '#5a5c64'];
const pot = material('pot', ['#3a3c4c', '#565a6a', '#787c8c', '#9a9eac', '#c0c4cc'], ['#6c7080', '#8e92a0', '#4e5262'], { texture: 'stone' });

/** One recipe per row of `bosses`, the same materials for what the boss throws. */
export const BOSSES = [
  {
    seams: ['#301c2a'],
    materials: [
      material('root', TRUNK, ['#8a5440'], { texture: 'smooth' }),
      material('bark', TRUNK, ['#71423d', '#9c6444', '#4e2e33', '#c28c55'], { texture: 'planks', isNested: true, isColumn: true }),
      material('leaf', LEAF, ['#328e53', '#2eca5c', '#2b7d4a', '#50eb6c', '#2d5b43']),
    ],
  },
  {
    materials: [
      material('sand', ['#71423d', '#9c6444', '#c28c55', '#dcb070', '#f7e2aa'], ['#c28c55', '#9c6444', '#eccc87', '#f7e2aa', '#71423d', '#4e2e33'], { texture: 'sand' }),
      material('glass', ['#3d4f7d', '#4f7cae', '#6eaac8', '#96dcff', '#d8f4ff'], ['#6eaac8', '#5b7aa6', '#96dcff', '#3d4f7d'], { texture: 'smooth', contrast: 1.15 }),
    ],
  },
  {
    materials: [
      material('snow', ['#5b7aa6', '#8aaccb', '#b6cfe6', '#dce8f6', '#ffffff'], ['#c8daee', '#e2ecf8', '#8aaccb', '#eef6fd', '#5b7aa6'], { lift: 0.1 }),
      material('hat', ['#302639', '#3a3c46', '#525460', '#767a86', '#9a9eaa'], ['#3a3c46', '#525460', '#767a86']),
      material('twig', BARK, ['#71423d', '#4e2e33', '#9c6444']),
    ],
  },
  {
    materials: [
      material('throne', ['#3a3c4c', '#565a6a', '#787c8c', '#9a9eac', '#c0c4cc'], ['#6c7080', '#8e92a0', '#4e5262', '#b4b8c4', '#404250', '#525462', '#343642'], { texture: 'stone' }),
      material('crystal', ['#7c2f72', '#aa468c', '#d66eb4', '#f0a0d2', '#ffe4f6'], ['#d66eb4', '#f0a0d2', '#aa468c'], { texture: 'smooth' }),
    ],
  },
  {
    materials: [
      material('shell', ['#7a1f2e', '#a82c32', '#d2432f', '#ee6e48', '#fca078'], ['#e2523a', '#c43c32', '#9c282c', '#fc966c', '#601a28']),
      wood,
      material('gold', ['#8a4a2c', '#be7832', '#e2a03c', '#ffcd5a', '#fff0a0'], ['#e2a03c', '#ffcd5a', '#be7832'], { texture: 'smooth' }),
      pot,
    ],
  },
  {
    materials: [
      material('iron', ['#302f3c', '#464850', '#62656f', '#868a96', '#b8bcc8'], METAL, { texture: 'smooth', contrast: 1.25, isNested: true }),
      material('glow', ['#8a2430', '#b8342e', '#e2523a', '#fc8a3c', '#ffc05a'], ['#e2523a', '#fc783c', '#c43c32', '#ffaa46', '#9c282c'], { contrast: 1.1 }),
    ],
  },
].map((recipe) => ({ ink: INK, ...recipe }));

/** The engine after the bomb: the fire is out. */
export const COLD_ENGINE = {
  ink: INK,
  materials: [material('soot', ['#201f2a', '#2f313a', '#41434e', '#5a5c68', '#7c808c'], METAL, { texture: 'smooth', contrast: 1.1, isNested: true })],
};

const red = material('red', ['#6e1c2e', '#961e2c', '#d63634', '#ee6454', '#fca89c'], ['#d63634', '#961e2c', '#fa9696', '#d63434'], { texture: 'smooth' });
const green = material('green', ['#1f5238', '#26743c', '#3a9a46', '#5cc050', '#a0e468'], ['#4cb048', '#26743c', '#78d660', '#3ea048'], { texture: 'smooth' });
const blue = material('blue', ['#244ca0', '#2f64bc', '#4682d8', '#78b4f0', '#c4e8ff'], ['#4682d8', '#96cef4', '#2854a0', '#78bef8', '#3e7cd6', '#244ca0'], { texture: 'smooth' });
const gold = material('gold', ['#a05a28', '#de8c28', '#fac03c', '#fade60', '#fff6b0'], ['#fad246', '#de8c28', '#f78c30', '#ffe064'], { texture: 'smooth' });
const cream = material('cream', ['#a88468', '#d4b088', '#ecd8b0', '#faf0dc', '#ffffff'], ['#faf6ec', '#e8c492'], { lift: 0.12 });
const brown = material('brown', ['#4e3030', '#683e2a', '#966038', '#b88050', '#e0b078'], ['#966038', '#683e2a'], { texture: 'smooth' });
const pink = material('pink', ['#a85a68', '#cc7674', '#ee9a90', '#fabeaa', '#ffe2d2'], ['#fabeaa'], { texture: 'smooth' });

/** Everything in `goods`. Ribs of the shell and veins of the leaf keep the color of the draft. */
export const GOODS = { ink: INK, materials: [red, green, blue, gold, cream, brown, pink] };

/** The insects of the book and their small likenesses. Eyes, wing veins, spots and shine keep the color of the draft. */
export const INSECTS = {
  ink: INK,
  materials: [
    red,
    blue,
    gold,
    brown,
    material('leaf green', ['#1f5238', '#2f7c40', '#4ca648', '#7ccc58', '#c0ee84'], ['#4cb048'], { texture: 'smooth' }),
    material('lime', ['#4c7030', '#78983a', '#a4c244', '#cade64', '#eef6a4'], ['#a8c840'], { texture: 'smooth' }),
    material('orange', ['#8e3a28', '#c05a28', '#e8802c', '#faa848', '#ffd484'], ['#d8742c'], { texture: 'smooth' }),
    material('shine', ['#8a4a20', '#c07820', '#eaa828', '#fcd450', '#fff2a4'], ['#e8a820'], { texture: 'smooth', contrast: 1.25 }),
    material('chitin', ['#201729', '#2f2c44', '#454260', '#646286', '#9a9ab8'], ['#3c3a50'], { texture: 'smooth' }),
    material('night', ['#24264a', '#363a68', '#50548c', '#7478b4', '#aab0e0'], ['#50548c'], { texture: 'smooth', contrast: 1.2 }),
    material('mahogany', ['#40202c', '#642c30', '#8a3e38', '#b4604a', '#e09870'], ['#8a3a34', '#7a4a48'], { texture: 'smooth', contrast: 1.15 }),
    material('wing', ['#6a90b8', '#98bcd8', '#c0dcee', '#dceefa', '#ffffff'], ['#bfe2f4'], { texture: 'smooth', lift: 0.08 }),
    material('underside', ['#4c5880', '#64749c', '#8294b8', '#a4b6d4', '#ccd8ec'], ['#7c8cb0'], { texture: 'smooth' }),
    material('dust', ['#6c5040', '#8c6c50', '#b08e66', '#d0b084', '#ecd4ac'], ['#b89468']),
    material('fluff', ['#4c405c', '#6a5c78', '#8a7c94', '#aea0b4', '#d4c8d8'], ['#8a7a90']),
    cream,
  ],
};

const fur = ['#a06e46', '#744a34'];
export const DOG = { ink: INK, materials: [material('fur', ['#563a3f', '#744a34', '#a06e46', '#bc8858', '#d8ac78'], fur)] };
export const STONE_DOG = {
  ink: ['#2c2a38'],
  materials: [material('stone', ['#5c6474', '#848e9e', '#a8b0bc', '#c8ccd4', '#dee0e4'], ['#a8b0bc', '#848e9e', '#dee0e4'], { texture: 'stone' })],
};
export const KETTLE = {
  ink: [...INK, '#2b2b39'],
  materials: [material('iron', ['#2b2b39', '#3b3c4e', '#51546c', '#6e728a', '#a0a4b8'], ['#51546c', '#3b3c4e', '#46485c'], { texture: 'smooth', contrast: 1.2 })],
};

/** Lamps, the block to push and the puff of smoke from `items`. */
export const ITEMS = {
  ink: INK,
  materials: [
    material('dark lamp', ['#302639', '#42303c', '#5a3c42', '#7c5c60', '#a88c8c'], ['#5a3c42', '#8c6e74'], { texture: 'smooth' }),
    material('lamp', ['#de8c28', '#f8b838', '#ffde60', '#fff6a0', '#ffffff'], ['#ffde60', '#ffffff'], { texture: 'smooth', lift: 0.2 }),
    material('smoke', ['#786860', '#a89080', '#c8b8b8', '#e0d4d4', '#f6f0f0'], ['#e2dcec'], { lift: 0.12 }),
    material('block', ['#3c3c52', '#585a70', '#7c8094', '#a0a4b4', '#c8ccd4'], ['#788096'], { texture: 'stone', contrast: 0.5 }),
  ],
};
