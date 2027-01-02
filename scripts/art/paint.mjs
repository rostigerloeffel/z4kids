// Paints the sheets of the tileset `z4kids` from the flat drafts in `drafts`.
//   npm run paint [-- <sheet> ...]
import { readFileSync, writeFileSync } from 'node:fs';
import { URL } from 'node:url';
import { decodePng, encodePng } from '../png.mjs';
import { addShadow, createImage, crop, getPixel, paste, setPixel, shade } from './shade.mjs';
import { BOSSES, COLD_ENGINE, DOG, GOODS, INSECTS, ITEMS, KETTLE, MONSTERS, STONE_DOG } from './recipes.mjs';
import { plantCrown } from './treant.mjs';

const draftOf = (name) => decodePng(readFileSync(new URL(`drafts/${name}.png`, import.meta.url)));

const sheetUrl = (name) => new URL(`../../src/content/tilesets/z4kids/${name}.png`, import.meta.url);

/** Paints single pictures of a sheet and leaves the others as they are. */
function repaint(name, pictures) {
  const sheet = decodePng(readFileSync(sheetUrl(name)));
  const draft = draftOf(name);
  for (const { x, y, width, height, recipe, shadow } of pictures) {
    const painted = shade(crop(draft, x, y, width, height), recipe);
    if (shadow) addShadow(painted, ...shadow);
    for (let dy = 0; dy < height; dy++) for (let dx = 0; dx < width; dx++) setPixel(sheet, x + dx, y + dy, getPixel(painted, dx, dy));
  }
  return sheet;
}

/** `count` pictures side by side. */
function row(count, { width, x = 0, ...rest }) {
  return Array.from({ length: count }, (_, index) => ({ ...rest, width, x: x + index * width }));
}

/** Only the shape, a bit darker at its edge. A glow does not belong to it. */
function outlineOf(picture) {
  const outline = createImage(picture.width, picture.height);
  const isSolid = (x, y) => getPixel(picture, x, y)[3] === 255;
  for (let y = 0; y < picture.height; y++) {
    for (let x = 0; x < picture.width; x++) {
      if (!isSolid(x, y)) continue;
      const isInner = [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([dx, dy]) => isSolid(x + dx, y + dy));
      setPixel(outline, x, y, isInner ? [92, 82, 104, 255] : [64, 54, 78, 255]);
    }
  }
  return outline;
}

/** Whose materials the pictures in the last two rows of `bosses` have. */
const EXTRAS = [[1, 1, 5, 5, 5, 2], [2, 2, 2, 2, 2, 2, 4, 4]];

const SHEETS = {
  monsters() {
    const draft = draftOf('monsters');
    const sheet = createImage(draft.width, draft.height);
    MONSTERS.forEach((recipe, row) => {
      for (const column of [0, 1]) {
        const flat = crop(draft, column * 24, row * 24, 24, 24);
        if (!flat.data.some((value) => value > 0)) continue;
        const frame = shade(flat, recipe);
        // A bat flies, its shadow lies further down.
        if (row === 3) addShadow(frame, 12.5, 21.5, 4.5, 1.6);
        else addShadow(frame, 13, 20, 8, 2.2);
        paste(sheet, frame, column * 24, row * 24);
      }
    });
    return sheet;
  },
  bosses() {
    const draft = draftOf('bosses');
    const overworld = decodePng(readFileSync(new URL('../../src/content/tilesets/armm1998/overworld.png', import.meta.url)));
    const sheet = createImage(draft.width, draft.height);
    BOSSES.forEach((recipe, row) => {
      for (let column = 0; column < 8; column++) {
        const flat = crop(draft, column * 48, row * 48, 48, 48);
        const painted = shade(flat, row === 5 && column % 4 === 3 ? COLD_ENGINE : recipe);
        if (row === 0) plantCrown(painted, flat, overworld, column < 4 ? 0 : 1);
        paste(sheet, painted, column * 48, row * 48);
      }
    });
    // Below them lies what bosses fall into, in the materials of the boss it comes from.
    EXTRAS.forEach((materials, line) => {
      const top = (BOSSES.length + line) * 48;
      materials.forEach((row, column) => {
        paste(sheet, shade(crop(draft, column * 48, top, 48, 48), line === 0 && column === 3 ? COLD_ENGINE : BOSSES[row]), column * 48, top);
      });
    });
    return sheet;
  },
  shots() {
    // In the order of the bosses, except that the coal of the engine comes last.
    return repaint('shots', BOSSES.map((recipe, index) => ({ x: index * 16, y: 0, width: 16, height: 16, recipe })));
  },
  /** The last picture is the shadow below goods that lie around. */
  goods() {
    const draft = draftOf('goods');
    const sheet = createImage(draft.width + 16, 16);
    for (let x = 0; x < draft.width; x += 16) {
      const flat = crop(draft, x, 0, 16, 16);
      // The check mark is a symbol, not a thing.
      paste(sheet, x === 160 ? flat : shade(flat, GOODS), x, 0);
    }
    addShadow(sheet, draft.width + 8.5, 8, 6, 2.2);
    return sheet;
  },
  /** The insects below the fish, and below them the dark outlines for what is still missing. */
  catches() {
    const old = decodePng(readFileSync(sheetUrl('catches')));
    const draft = draftOf('catches');
    const [size, top] = [24, 48];
    const sheet = createImage(old.width, top + 2 * size);
    paste(sheet, crop(old, 0, 0, old.width, top), 0, 0);
    for (let x = 0; x < draft.width; x += size) {
      const picture = shade(crop(draft, x, 0, size, size), INSECTS);
      paste(sheet, picture, x, top);
      paste(sheet, outlineOf(picture), x, top + size);
    }
    return sheet;
  },
  /** So small that the draft already has the final tones, only the shadow for the flight comes on top. */
  insects() {
    const sheet = draftOf('insects');
    addShadow(sheet, 248.5, 8, 4, 1.6);
    return sheet;
  },
  items() {
    return repaint('items', [
      ...row(3, { x: 64, y: 0, width: 16, height: 16, recipe: ITEMS }),
      ...row(3, { x: 144, y: 0, width: 16, height: 16, recipe: ITEMS }),
    ]);
  },
  figures() {
    return repaint('figures', [
      ...row(16, { y: 96, width: 16, height: 32, recipe: DOG, shadow: [8.5, 24, 7, 2] }),
      ...row(16, { y: 128, width: 16, height: 32, recipe: KETTLE }),
    ]);
  },
  stone() {
    return repaint('stone', row(8, { y: 224, width: 16, height: 32, recipe: STONE_DOG, shadow: [8.5, 24, 7, 2] }));
  },
};

const wanted = process.argv.slice(2);
for (const [name, paint] of Object.entries(SHEETS)) {
  if (wanted.length > 0 && !wanted.includes(name)) continue;
  writeFileSync(sheetUrl(name), encodePng(paint()));
  console.log(name);
}
