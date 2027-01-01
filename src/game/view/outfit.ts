import Phaser from 'phaser';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { HERO_FRIGHT_CORNER, HERO_FRIGHT_FRAME } from '../../content/tilesets/armm1998';
import { costumeColumn, COSTUME_LAYERS, LONG_TOPS, UNDER_HAT } from '../../content/tilesets/z4kids';
import type { CostumeSlot } from '../../core/place';
import type { Wardrobe } from '../../core/state';

/** What is over the other: trousers reach over the hem of a shirt, a coat hangs over the trousers. */
const SHIRT_ORDER: readonly CostumeSlot[] = ['top', 'trousers', 'hat'];
const COAT_ORDER: readonly CostumeSlot[] = ['trousers', 'top', 'hat'];
/** Pictures of the hero, and which of the layers fits them. */
const BODIES = { hero: 'body', weapons: 'swing' } as const;
type Body = keyof typeof BODIES;
/** A costume covers only the middle of the large pictures with a weapon. */
const SWING_MARGIN = 8;

const isBody = (sheet: SheetName): sheet is Body => Object.hasOwn(BODIES, sheet);

/** Key of a texture. Pictures of the hero show the costume, with the same frame numbers. */
export function dressedKey(sheet: SheetName): string {
  const { key } = SHEETS[sheet];
  return isBody(sheet) ? `${key}-dressed` : key;
}

/** Copies all pictures of the hero, so that they can change clothes. */
export function createOutfit(scene: Phaser.Scene): void {
  for (const name of Object.keys(BODIES) as Body[]) {
    const { frameWidth, frameHeight } = SHEETS[name];
    const { width, height } = imageOf(scene, name);
    const texture = scene.textures.createCanvas(dressedKey(name), width, height);
    const columns = Math.floor(width / frameWidth);
    for (let frame = 0; frame < columns * Math.floor(height / frameHeight); frame++) {
      texture?.add(frame, 0, (frame % columns) * frameWidth, Math.floor(frame / columns) * frameHeight, frameWidth, frameHeight);
    }
    if (name === 'hero') texture?.add(HERO_FRIGHT_FRAME, 0, HERO_FRIGHT_CORNER.x, HERO_FRIGHT_CORNER.y, frameWidth, frameHeight);
  }
  dress(scene, {});
}

/** Draws the worn pieces over the hero. Everything that shows the hero changes at once. */
export function dress(scene: Phaser.Scene, worn: Wardrobe['worn']): void {
  for (const name of Object.keys(BODIES) as Body[]) {
    const texture = scene.textures.get(dressedKey(name));
    if (!(texture instanceof Phaser.Textures.CanvasTexture)) continue;
    texture.clear();
    drawOutfit(scene, texture.context, name, worn);
    texture.refresh();
  }
}

/** The hero from the front in these clothes, as a texture of its own. Returns its key. */
export function drawPortrait(scene: Phaser.Scene, name: string, worn: Wardrobe['worn']): string {
  const key = `portrait-${name}`;
  const { frameWidth, frameHeight } = SHEETS.hero;
  const known = scene.textures.exists(key) ? scene.textures.get(key) : scene.textures.createCanvas(key, frameWidth, frameHeight);
  if (known instanceof Phaser.Textures.CanvasTexture) {
    known.clear();
    // Only the first picture of the sheet fits.
    drawOutfit(scene, known.context, 'hero', worn);
    known.refresh();
  }
  return key;
}

function drawOutfit(scene: Phaser.Scene, context: CanvasRenderingContext2D, name: Body, worn: Wardrobe['worn']): void {
  context.drawImage(imageOf(scene, name), 0, 0);
  for (const slot of worn.top && LONG_TOPS.includes(worn.top) ? COAT_ORDER : SHIRT_ORDER) {
    const kind = worn[slot];
    if (!kind) continue;
    const draw = (costume: number): void => {
      if (BODIES[name] === 'swing') drawSwings(scene, context, COSTUME_LAYERS[slot].swing, costume);
      else drawBody(scene, context, COSTUME_LAYERS[slot].body, costume);
    };
    if (slot === 'hat') {
      // Hair would stick out above a flat hat.
      context.globalCompositeOperation = 'destination-out';
      draw(UNDER_HAT);
      context.globalCompositeOperation = 'source-over';
    }
    draw(costumeColumn(kind));
  }
}

function drawBody(scene: Phaser.Scene, context: CanvasRenderingContext2D, sheet: SheetName, costume: number): void {
  const { frameWidth: width, frameHeight: height } = SHEETS[sheet];
  context.drawImage(imageOf(scene, sheet), 0, costume * height, width, height, 0, 0, width, height);
}

function drawSwings(scene: Phaser.Scene, context: CanvasRenderingContext2D, sheet: SheetName, costume: number): void {
  const { frameWidth, frameHeight } = SHEETS[sheet];
  const image = imageOf(scene, sheet);
  const top = costume * frameHeight;
  const size = SHEETS.weapons.frameWidth;
  const part = size - 2 * SWING_MARGIN;
  for (let y = 0; y < frameHeight / part; y++) {
    for (let x = 0; x < frameWidth / part; x++) {
      context.drawImage(image, x * part, top + y * part, part, part, x * size + SWING_MARGIN, y * size + SWING_MARGIN, part, part);
    }
  }
}

function imageOf(scene: Phaser.Scene, sheet: SheetName): HTMLImageElement {
  return scene.textures.get(SHEETS[sheet].key).getSourceImage() as HTMLImageElement;
}
