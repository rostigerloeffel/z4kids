import type Phaser from 'phaser';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { CRYSTAL_FRAMES, ITEM_FRAMES, MENU_FRAMES, gateFrame, VANE_FRAMES } from '../../content/tilesets/z4kids';
import { scatter } from '../../content/world/terrain';
import type { Area, Point } from '../../core/place';

const EFFECT_FPS = 12;
/** Effects cover whoever they happen to, up to the size of a boss. */
const EFFECT_RISE = 16;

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

/** The same loop, started somewhere else depending on the place. Neighbors never move in step. */
export function outOfStep(frames: readonly number[], column: number, row: number): readonly number[] {
  const start = Math.floor(scatter(column + 0.3, row + 0.1) * frames.length);
  return [...frames.slice(start), ...frames.slice(0, start)];
}

/** Short effect that removes itself afterwards. */
export function showEffect(
  scene: Phaser.Scene,
  { x, y }: Point,
  sheet: SheetName,
  frames: readonly number[],
): void {
  const sprite = scene.add.sprite(Math.round(x), Math.round(y), SHEETS[sheet].key, frames[0]).setDepth(y + EFFECT_RISE);
  sprite.once('animationcomplete', () => {
    sprite.destroy();
  });
  play(sprite, sheet, frames, EFFECT_FPS, 0);
}

/** For tweens: a picture never stops between two pixels of the world. */
export function snap(image: Phaser.GameObjects.Image | Phaser.GameObjects.Container): () => void {
  return () => {
    image.setPosition(Math.round(image.x), Math.round(image.y));
  };
}

const PANEL_CORNER = 6;

export type PanelFrame = keyof typeof MENU_FRAMES;

/** Part of a menu in any size, its corners stay as they are. */
export function addPanel(scene: Phaser.Scene, { x, y, width, height }: Area, frame: PanelFrame): Phaser.GameObjects.NineSlice {
  return addNineSlice(scene, { x, y, width, height }, 'menu', MENU_FRAMES[frame], PANEL_CORNER);
}

export function addNineSlice(
  scene: Phaser.Scene,
  { x, y, width, height }: Area,
  sheet: SheetName,
  frame: number,
  corner: number,
): Phaser.GameObjects.NineSlice {
  return scene.add
    .nineslice(x, y, SHEETS[sheet].key, frame, width, height, corner, corner, corner, corner)
    .setOrigin(0);
}

const LINE_COLOR = 0xe2f0fa;
const LINE_ALPHA = 0.85;

/** Thin fishing line in whole pixels. It hangs down by `sag` in the middle. */
export function drawLine(graphics: Phaser.GameObjects.Graphics, from: Point, to: Point, sag: number): void {
  graphics.clear().fillStyle(LINE_COLOR, LINE_ALPHA);
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) + sag));
  let last = '';
  for (let index = 0; index <= steps; index++) {
    const share = index / steps;
    const x = Math.round(from.x + (to.x - from.x) * share);
    const y = Math.round(from.y + (to.y - from.y) * share + 4 * sag * share * (1 - share));
    const pixel = `${String(x)} ${String(y)}`;
    if (pixel !== last) graphics.fillRect(x, y, 1, 1);
    last = pixel;
  }
}

export function addItem(
  scene: Phaser.Scene,
  { x, y }: Point,
  item: Exclude<keyof typeof ITEM_FRAMES, 'poof' | 'coal' | 'burningShield'>,
): Phaser.GameObjects.Image {
  return scene.add.image(x, y, SHEETS.items.key, ITEM_FRAMES[item]);
}

/** A crystal is two tiles high and stands on the lower one. */
export function addCrystal(scene: Phaser.Scene, { x, y }: Point, tileSize: number): Phaser.GameObjects.Image {
  return scene.add.image(x, y - tileSize / 2, SHEETS.posts.key, CRYSTAL_FRAMES[0]);
}

/** A weathercock on its post, two tiles high as well. */
export function addVane(scene: Phaser.Scene, { x, y }: Point, tileSize: number): Phaser.GameObjects.Image {
  return scene.add.image(x, y - tileSize / 2, SHEETS.vanes.key, VANE_FRAMES.tarnished[2]);
}

/** Bars between two posts, two tiles high like a crystal. */
export function addGate(scene: Phaser.Scene, tiles: readonly Point[], tileSize: number): Phaser.GameObjects.Image[] {
  const isUpright = tiles.length > 1 && tiles.every(({ x }) => x === tiles[0]?.x);
  return tiles.map(({ x, y }, index) =>
    scene.add
      .image(x, y - tileSize / 2, SHEETS.gates.key, gateFrame(index, tiles.length, isUpright))
      .setDepth(y + tileSize / 2),
  );
}

/** Glow, light and core, from the outside to the inside. */
const RAY_PARTS = [
  { width: 8, color: 0xffd860, alpha: 0.25 },
  { width: 4, color: 0xfff096, alpha: 0.55 },
  { width: 2, color: 0xfffce1, alpha: 0.9 },
] as const;
/** Bright spot across the end, so that the light visibly hits something. */
const SPOT_PARTS = [
  { length: 4, width: 12, color: 0xffd860, alpha: 0.35 },
  { length: 2, width: 8, color: 0xfffce1, alpha: 0.8 },
] as const;
/** On the ground, below everybody. */
const RAY_DEPTH = 0.5;

export function addRay(scene: Phaser.Scene): Phaser.GameObjects.Rectangle[] {
  return [...RAY_PARTS, ...SPOT_PARTS].map(({ color, alpha }) =>
    scene.add.rectangle(0, 0, 1, 1, color, alpha).setOrigin(0).setDepth(RAY_DEPTH).setVisible(false),
  );
}

/** Lays the parts of a ray between two points of a row or column. */
export function showRay(
  parts: readonly Phaser.GameObjects.Rectangle[],
  ray: { readonly from: Point; readonly to: Point } | undefined,
): void {
  parts.forEach((part, index) => {
    part.setVisible(ray !== undefined);
    if (!ray) return;
    const { to } = ray;
    const isLevel = Math.abs(to.x - ray.from.x) > Math.abs(to.y - ray.from.y);
    const spot = SPOT_PARTS[index - RAY_PARTS.length];
    const width = spot?.width ?? RAY_PARTS[index]?.width ?? 1;
    const from = spot
      ? {
          x: to.x - Math.sign(to.x - ray.from.x) * spot.length,
          y: to.y - Math.sign(to.y - ray.from.y) * spot.length,
        }
      : ray.from;
    const left = Math.round(Math.min(from.x, to.x) - (isLevel ? 0 : width / 2));
    const top = Math.round(Math.min(from.y, to.y) - (isLevel ? width / 2 : 0));
    part
      .setPosition(left, top)
      .setSize(
        isLevel ? Math.round(Math.abs(to.x - from.x)) : width,
        isLevel ? width : Math.round(Math.abs(to.y - from.y)),
      );
  });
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
