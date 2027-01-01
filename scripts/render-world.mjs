// Draws maps as PNG to review them without the game.
//   npm run render -- <target.png> [place or scene] [--grid] [--solid] [--scale 2]
// Without a place it draws the whole overworld. --grid labels every fifth tile from the corner of
// the section, --solid tints obstacles red.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { parseArgs } from 'node:util';
import { createServer } from 'vite';
import { decodePng, encodePng } from './png.mjs';

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    grid: { type: 'boolean', default: false },
    solid: { type: 'boolean', default: false },
    scale: { type: 'string', default: '1' },
  },
});
const [target, wanted = 'overworld'] = positionals;
if (!target) {
  console.error('Usage: npm run render -- <target.png> [place or scene] [--grid] [--solid] [--scale 2]');
  process.exit(1);
}

const TILE = 16;
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  // Otherwise every call leaves packages in the cache of the dev server.
  optimizeDeps: { noDiscovery: true },
  appType: 'custom',
  logLevel: 'error',
});
const { chestTilesOf, sheetAt } = await server.ssrLoadModule('/src/content/world/assemble.ts');
const { MAPS } = await server.ssrLoadModule('/src/content/world/index.ts');
const { SHEETS, sheetOf } = await server.ssrLoadModule('/src/content/tilesets/index.ts');
const { LOG_SLEEP_FRAMES, OBJECT_FRAMES } = await server.ssrLoadModule('/src/content/tilesets/armm1998/index.ts');
const { MONSTER_FRAMES, bossFrame, hasBossLook, lookFrame, ITEM_FRAMES, GOODS_FRAMES, MAGIC_FRAMES, STAND_FRAME, wareIcon, obstacleFrames, CRYSTAL_FRAMES, POST_FRAME, gateFrame, henFrame, VANE_FRAMES } = await server.ssrLoadModule('/src/content/tilesets/z4kids/index.ts');
const { footbridgePieces } = await server.ssrLoadModule('/src/content/tilesets/z4kids/footbridge.ts');
const { baseOf } = await server.ssrLoadModule('/src/content/tilesets/armm1998/props.ts');
const { figureDepth, monsterDepth } = await server.ssrLoadModule('/src/game/view/depth.ts');
const { PEOPLE } = await server.ssrLoadModule('/src/content/people.ts');
await server.close();

const found = Object.entries(MAPS).flatMap(([id, map]) => [
  ...(id === wanted ? [{ map, area: { column: 0, row: 0, columns: map.columns, rows: map.rows } }] : []),
  ...map.scenes.filter((scene) => scene.id === wanted).map(({ area }) => ({ map, area })),
])[0];
if (!found) {
  const names = Object.values(MAPS).flatMap(({ scenes }) => scenes.map(({ id }) => id));
  console.error(`"${wanted}" does not exist. Scenes: overworld, ${names.join(', ')}`);
  process.exit(1);
}
const { map, area } = found;

const width = area.columns * TILE;
const height = area.rows * TILE;
const data = new Uint8Array(width * height * 4);
for (let i = 3; i < data.length; i += 4) data[i] = 255;

const images = new Map();
function sheetImage(sheet) {
  if (!images.has(sheet)) images.set(sheet, decodePng(readFileSync(path.join('.', decodeURI(sheet.url)))));
  return images.get(sheet);
}

function blend(x, y, red, green, blue, alpha) {
  if (x < 0 || y < 0 || x >= width || y >= height) return;
  const at = (y * width + x) * 4;
  [red, green, blue].forEach((value, channel) => {
    data[at + channel] = Math.round((value * alpha + data[at + channel] * (255 - alpha)) / 255);
  });
}

/** Draws a frame with its top left corner on a map pixel. */
function draw(sheet, frame, x, y) {
  if (frame < 0) return;
  const image = sheetImage(sheet);
  const perRow = Math.floor(image.width / sheet.frameWidth);
  const left = (frame % perRow) * sheet.frameWidth;
  const top = Math.floor(frame / perRow) * sheet.frameHeight;
  for (let dy = 0; dy < sheet.frameHeight; dy++) {
    for (let dx = 0; dx < sheet.frameWidth; dx++) {
      const from = ((top + dy) * image.width + left + dx) * 4;
      const [red, green, blue, alpha] = image.data.subarray(from, from + 4);
      if (alpha) blend(x + dx - area.column * TILE, y + dy - area.row * TILE, red, green, blue, alpha);
    }
  }
}

for (const layer of map.layers) {
  layer.forEach((line, row) => {
    line.forEach((frame, column) => {
      if (frame >= 0) draw(SHEETS[sheetAt(map, [column, row])], frame, column * TILE, row * TILE);
    });
  });
}

const isOneOf = (tiles) => ([column, row]) => tiles.some(([c, r]) => c === column && r === row);

const items = [
  ...map.props.flatMap((item) =>
    item.prop.frames.map((line, row) => ({
      depth: baseOf(item, row) * TILE,
      draw: () => {
        line.forEach((frame, column) => {
          draw(SHEETS[sheetOf(item.prop.sheet, sheetAt(map, [item.column, item.row]))], frame, (item.column + column) * TILE, (item.row + row) * TILE);
        });
      },
    })),
  ),
  ...map.breakables.map(({ kind, sheet, frame, tile: [column, row] }) => ({
    depth: kind === 'grass' ? 0 : (row + 1) * TILE,
    draw: () => {
      draw(SHEETS[sheetOf(sheet, map.sheet)], frame, column * TILE, row * TILE);
    },
  })),
  ...map.figures.map((figure) => ({
    depth: figureDepth((figure.row + 0.5) * TILE),
    draw: () => {
      const [x, y] = [figure.column * TILE, figure.row * TILE];
      const { sheet, frame } = lookFrame(PEOPLE[figure.person].look, figure.facing, 0);
      draw(SHEETS[sheet], frame, x, y - 12);
    },
  })),
  ...map.obstacles.map(({ kind, tiles }) => ({
    depth: Math.max(...tiles.map(([, row]) => row + 1)) * TILE,
    draw: () => {
      tiles.forEach(([column, row], index) => {
        draw(SHEETS.obstacles, obstacleFrames(kind, map.sheet)[index], column * TILE, row * TILE);
      });
    },
  })),
  ...map.coins.map(([column, row]) => ({
    depth: (row + 0.5) * TILE,
    draw: () => {
      draw(SHEETS.objects, 132, column * TILE, row * TILE);
    },
  })),
  ...map.goods.map(({ kind, tile: [column, row] }) => ({
    depth: (row + 0.5) * TILE,
    draw: () => {
      if (kind === 'key') draw(SHEETS.items, ITEM_FRAMES.key, column * TILE, row * TILE);
      else draw(SHEETS.goods, GOODS_FRAMES[kind], column * TILE, row * TILE);
    },
  })),
  ...map.wares.map(({ content, tile: [column, row] }) => ({
    depth: (row + 1) * TILE,
    draw: () => {
      draw(SHEETS.costumes, STAND_FRAME, column * TILE, row * TILE);
      const { sheet, frame } = wareIcon(content);
      draw(SHEETS[sheet], frame, column * TILE, row * TILE - 11);
    },
  })),
  ...map.monsters.map(({ kind, tile: [column, row] }) => ({
    depth: monsterDepth(kind, (row + 0.5) * TILE),
    draw: () => {
      if (kind === 'log') draw(SHEETS.log, LOG_SLEEP_FRAMES[0], column * TILE - 8, row * TILE - 16);
      else if (hasBossLook(kind)) draw(SHEETS.bosses, bossFrame(kind, 0, 'step'), column * TILE - 16, row * TILE - 26);
      else draw(SHEETS.monsters, MONSTER_FRAMES[kind][0], column * TILE - 4, row * TILE - 6);
    },
  })),
  ...[
    // A cold fireplace is one of the props.
    ...map.switches.filter(({ kind }) => kind !== 'hearth' && kind !== 'vane').map(({ kind, tile }) =>
      kind === 'crystal'
        ? [tile, SHEETS.gear, CRYSTAL_FRAMES[0] + 16, 1]
        : kind === 'torch'
        ? [tile, SHEETS.magic, MAGIC_FRAMES.coldTorch.bowl, 1]
        : [tile, SHEETS.objects, OBJECT_FRAMES[kind][0], kind === 'plate' ? 0 : 1],
    ),
    ...map.chests.flatMap((chest) =>
      chestTilesOf(chest).map((tile, index) => [
        tile,
        SHEETS.objects,
        chest.content.kind === 'gear' ? OBJECT_FRAMES.bigChest[0][index] : OBJECT_FRAMES.chest[0],
        1,
      ]),
    ),
    // Drawn as in the light.
    ...map.hidden.flatMap((tile) =>
      footbridgePieces(tile, isOneOf(map.hidden), isOneOf(map.pits), ([column, row]) => map.solid[row][column]).map((piece) => [
        piece.tile,
        SHEETS[map.sheet],
        piece.frame,
        0,
      ]),
    ),
    ...map.switches
      .filter(({ kind }) => kind === 'crystal')
      .map(({ tile: [column, row] }) => [[column, row - 1], SHEETS.gear, CRYSTAL_FRAMES[0], 1]),
    ...map.beams.flatMap(({ tile: [column, row] }) => [
      [[column, row - 1], SHEETS.gear, CRYSTAL_FRAMES[1], 1],
      [[column, row], SHEETS.gear, CRYSTAL_FRAMES[1] + 16, 1],
    ]),
    // Two tiles high: the rim is drawn from the tile above, sorted by the lower one.
    ...map.switches.filter(({ kind }) => kind === 'torch').map(({ tile: [column, row] }) => [[column, row - 1], SHEETS.magic, MAGIC_FRAMES.coldTorch.rim, 1]),
    ...map.switches.filter(({ kind }) => kind === 'vane').map(({ tile: [column, row] }) => [[column, row - 1], SHEETS.vanes, VANE_FRAMES.tarnished[2], 1]),
    ...map.hens.map((tile, index) => [tile, SHEETS.village, henFrame(index, 'stand'), 1]),
    ...map.posts.flatMap(([column, row]) => [
      [[column, row - 1], SHEETS.gear, POST_FRAME, 1],
      [[column, row], SHEETS.gear, POST_FRAME + 16, 1],
    ]),
    ...map.blocks.map((tile) => [tile, SHEETS.items, ITEM_FRAMES.block, 1]),
    ...map.gates.flatMap(({ tiles, lock }) =>
      tiles.flatMap(([column, row], index) => {
        if (lock === 'key') return [[[column, row], SHEETS.items, ITEM_FRAMES.keyDoor, 1]];
        const isUpright = tiles.length > 1 && tiles.every(([other]) => other === tiles[0][0]);
        // Two tiles high: drawn from the tile above, sorted by the lower one.
        return [[[column, row - 1], SHEETS.gates, gateFrame(index, tiles.length, isUpright), 1]];
      }),
    ),
  ].map(([[column, row], sheet, frame, height]) => ({
    depth: height * (row + 1) * TILE,
    draw: () => {
      draw(sheet, frame, column * TILE, row * TILE);
    },
  })),
];
items.sort((a, b) => a.depth - b.depth).forEach((item) => {
  item.draw();
});

if (values.solid) {
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (map.solid[area.row + Math.floor(y / TILE)][area.column + Math.floor(x / TILE)]) blend(x, y, 255, 0, 0, 90);
    }
  }
}

if (values.grid) {
  const font = {
    0: ['111', '101', '101', '101', '111'], 1: ['010', '110', '010', '010', '111'],
    2: ['111', '001', '111', '100', '111'], 3: ['111', '001', '111', '001', '111'],
    4: ['101', '101', '111', '001', '001'], 5: ['111', '100', '111', '001', '111'],
    6: ['111', '100', '111', '101', '111'], 7: ['111', '001', '010', '010', '010'],
    8: ['111', '101', '111', '101', '111'], 9: ['111', '101', '111', '001', '111'],
  };
  const label = (text, x, y) => {
    for (let dy = -1; dy <= 5; dy++) for (let dx = -1; dx < text.length * 4; dx++) blend(x + dx, y + dy, 0, 0, 0, 170);
    [...text].forEach((digit, index) => {
      font[digit].forEach((line, dy) => {
        [...line].forEach((bit, dx) => {
          if (bit === '1') blend(x + index * 4 + dx, y + dy, 255, 255, 255, 255);
        });
      });
    });
  };
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const major = x % (5 * TILE) === 0 || y % (5 * TILE) === 0;
      if (major || x % TILE === 0 || y % TILE === 0) blend(x, y, 0, 0, 0, major ? 130 : 40);
    }
  }
  for (let row = 0; row < area.rows; row += 5) {
    for (let column = 0; column < area.columns; column += 5) {
      if (row === 0 || column === 0) label(String(row === 0 ? column : row), column * TILE + 2, row * TILE + 2);
    }
  }
}

const scale = Number(values.scale);
const scaled = { width: width * scale, height: height * scale, data: new Uint8Array(width * height * 4 * scale * scale) };
for (let y = 0; y < scaled.height; y++) {
  for (let x = 0; x < scaled.width; x++) {
    const from = (Math.floor(y / scale) * width + Math.floor(x / scale)) * 4;
    scaled.data.set(data.subarray(from, from + 4), (y * scaled.width + x) * 4);
  }
}
mkdirSync(path.dirname(path.resolve(target)), { recursive: true });
writeFileSync(target, encodePng(scaled));
console.log(`${wanted}: ${scaled.width} x ${scaled.height} pixels -> ${target}`);
