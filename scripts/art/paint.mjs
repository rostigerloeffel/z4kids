// Paints the sheets of the tileset `z4kids` from the flat drafts in `drafts`.
//   npm run paint [-- <sheet> ...]
import { readFileSync, writeFileSync } from 'node:fs';
import { URL } from 'node:url';
import { decodePng, encodePng } from '../png.mjs';
import { addShadow, createImage, crop, getPixel, paste, setPixel, shade } from './shade.mjs';
import { BOSSES, COLD_ENGINE, DOG, GOODS, ITEMS, KETTLE, MONSTERS, STONE_DOG } from './recipes.mjs';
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

const SHEETS = {
  /** 16 x 16 in the draft. The larger frames leave room for the shadow. */
  monsters() {
    const draft = draftOf('monsters');
    const sheet = createImage(48, MONSTERS.length * 24);
    MONSTERS.forEach((recipe, row) => {
      for (const column of [0, 1]) {
        const flat = crop(draft, column * 16, row * 16, 16, 16);
        if (!flat.data.some((value) => value > 0)) continue;
        const frame = createImage(24, 24);
        paste(frame, shade(flat, recipe), 4, 4);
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
