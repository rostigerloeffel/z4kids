import type Phaser from 'phaser';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { ITEM_FRAMES } from '../../content/tilesets/z4kids';
import type { Point } from '../../core/place';

const EFFECT_FPS = 12;

/** Plays frames on a sprite. `repeat` -1 loops forever. */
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

/** Short effect that removes itself afterwards. */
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

/** The key for talking as the child sees it: on the keyboard or on the touch screen. */
export function talkKeyFrame(isTouch: boolean): number {
  return isTouch ? ITEM_FRAMES.swordKey : ITEM_FRAMES.spaceKey;
}

export function addItem(
  scene: Phaser.Scene,
  { x, y }: Point,
  item: Exclude<keyof typeof ITEM_FRAMES, 'poof' | 'coal' | 'burningShield'>,
): Phaser.GameObjects.Image {
  return scene.add.image(x, y, SHEETS.items.key, ITEM_FRAMES[item]);
}

/** Syncs sprites with a list: new ones are created, vanished ones are removed. */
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
