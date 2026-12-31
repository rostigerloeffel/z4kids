import type Phaser from 'phaser';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { ITEM_FRAMES } from '../../content/tilesets/z4kids';
import type { Point } from '../../core/place';

const EFFECT_FPS = 12;

/** Spielt Frames auf einem Sprite ab. `repeat` -1 läuft endlos. */
export function play(
  sprite: Phaser.GameObjects.Sprite,
  sheet: SheetName,
  frames: readonly number[],
  frameRate: number,
  repeat = -1,
): void {
  const { key } = SHEETS[sheet];
  sprite.anims.create({
    key: 'play',
    frames: frames.map((frame) => ({ key, frame })),
    frameRate,
    repeat,
  });
  sprite.anims.play('play');
}

/** Kurzer Effekt, der sich danach selbst entfernt. */
export function showEffect(
  scene: Phaser.Scene,
  { x, y }: Point,
  sheet: SheetName,
  frames: readonly number[],
): void {
  const sprite = scene.add.sprite(x, y, SHEETS[sheet].key, frames[0]).setDepth(y + 1);
  sprite.once('animationcomplete', () => {
    sprite.destroy();
  });
  play(sprite, sheet, frames, EFFECT_FPS, 0);
}

export function addItem(
  scene: Phaser.Scene,
  { x, y }: Point,
  item: Exclude<keyof typeof ITEM_FRAMES, 'poof'>,
): Phaser.GameObjects.Image {
  return scene.add.image(x, y, SHEETS.items.key, ITEM_FRAMES[item]);
}

/** Gleicht Sprites mit einer Liste ab: Neues entsteht, Verschwundenes wird entfernt. */
export function syncSprites<Item extends { readonly id: number }, Sprite extends { destroy(): void }>(
  sprites: Map<number, Sprite>,
  items: readonly Item[],
  create: (item: Item) => Sprite,
  update: (sprite: Sprite, item: Item) => void,
): void {
  const ids = new Set(items.map(({ id }) => id));
  for (const [id, sprite] of sprites) {
    if (!ids.has(id)) {
      sprite.destroy();
      sprites.delete(id);
    }
  }
  for (const item of items) {
    const sprite = sprites.get(item.id) ?? create(item);
    sprites.set(item.id, sprite);
    update(sprite, item);
  }
}
