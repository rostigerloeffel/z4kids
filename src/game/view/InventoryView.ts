import Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { CHECK_FRAME, GEAR_ICONS, ITEM_FRAMES, MENU_FRAMES } from '../../content/tilesets/z4kids';
import { isShieldResting, isWorn } from '../../core/gear';
import { contains, type Area, type Direction, type GearKind, type Point } from '../../core/place';
import type { Gear } from '../../core/state';
import { DEFAULT_FRAME, type Frame } from './frame';
import { GearDemo } from './GearDemo';
import { layoutInventory, nextSlot, type InventoryLayout, type Slot } from './inventory-layout';

const SHADE = 0x0c0a18;
const SHADE_ALPHA = 0.62;
const HOLLOW_COLOR = 0xa89a96;
const PANEL_CORNER = 6;
const RESTING_ALPHA = 0.6;
/** Half of the gap between two places also counts, so that no tap goes astray. */
const REACH = 1.5;

/**
 * Everything the hero owns, at fixed places. The game stands still meanwhile. Decides nothing itself,
 * it only tells what has been chosen.
 */
export class InventoryView {
  private readonly scene: Phaser.Scene;
  private readonly images: (Phaser.GameObjects.Image | Phaser.GameObjects.NineSlice | Phaser.GameObjects.Rectangle)[] = [];
  private frame: Frame = DEFAULT_FRAME;
  private layout: InventoryLayout = layoutInventory({ x: 0, y: 0, ...DEFAULT_FRAME });
  private demo?: GearDemo | undefined;
  private demoSeconds = 0;
  /** What is under the cursor, `undefined` while the inventory is closed. */
  private cursor?: GearKind | undefined;
  private shown?: string | undefined;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  get isOpen(): boolean {
    return this.cursor !== undefined;
  }

  setFrame(frame: Frame): void {
    this.frame = frame;
    const { width, height, menuZoom, insets, coveredBottom } = frame;
    const [x, y] = [Math.ceil(insets.left / menuZoom), Math.ceil(insets.top / menuZoom)];
    this.layout = layoutInventory({
      x,
      y,
      width: Math.floor((width - insets.right) / menuZoom) - x,
      height: Math.floor((height - Math.max(insets.bottom, coveredBottom)) / menuZoom) - y,
    });
    this.shown = undefined;
  }

  open({ item, weapon }: Gear): void {
    this.cursor = item ?? weapon;
  }

  close(): void {
    this.cursor = undefined;
    this.shown = undefined;
    this.clear();
  }

  move(direction: Direction): void {
    const from = this.layout.slots.find(({ kind }) => kind === this.cursor);
    if (from) this.cursor = nextSlot(this.layout.slots, from, direction).kind;
  }

  /** What the confirming key chooses. */
  get choice(): GearKind | undefined {
    return this.cursor;
  }

  /** A tap at a point of the screen: chooses something, closes the inventory or does nothing. */
  tap(point: Point): GearKind | 'close' | undefined {
    const at = { x: point.x / this.frame.menuZoom, y: point.y / this.frame.menuZoom };
    const { slots, panels, stage, done } = this.layout;
    const slot = slots.find((area) => contains(widen(area), at));
    if (slot) {
      this.cursor = slot.kind ?? this.cursor;
      return slot.kind;
    }
    const isInside = [stage, ...panels].some((area) => contains(area, at));
    return contains(done, at) || !isInside ? 'close' : undefined;
  }

  render(gear: Gear, isTouch: boolean, seconds: number): void {
    if (!this.cursor) return;
    const shown = [this.cursor, gear.weapon, gear.shield, gear.item, gear.owned.length, isTouch].join(' ');
    if (shown !== this.shown) {
      this.shown = shown;
      this.demoSeconds = 0;
      this.draw(gear, this.cursor, isTouch);
    }
    this.demoSeconds += seconds;
    this.demo?.render(this.demoSeconds);
  }

  private draw(gear: Gear, cursor: GearKind, isTouch: boolean): void {
    this.clear();
    const { width, height, menuZoom } = this.frame;
    const { stage, panels, slots, done } = this.layout;
    this.images.push(
      this.scene.add.rectangle(0, 0, width / menuZoom, height / menuZoom, SHADE, SHADE_ALPHA).setOrigin(0),
    );
    [stage, ...panels].forEach((area) => {
      this.addPanel(area);
    });
    this.demo = new GearDemo(this.scene, stage, gear.owned.includes(cursor) ? cursor : undefined);
    slots.forEach((slot) => {
      this.addSlot(slot, gear);
      if (!isTouch && slot.kind === cursor) this.addMenu(slot, MENU_FRAMES.cursor);
    });

    const button = { x: done.x + (done.width - 24) / 2, y: done.y + (done.height - 24) / 2 };
    if (isTouch) {
      this.addMenu(button, MENU_FRAMES.key);
      this.add(button.x + 1, button.y, SHEETS.goods.key, CHECK_FRAME);
    } else {
      this.add(button.x + 4, button.y + 4, SHEETS.items.key, ITEM_FRAMES.enterKey);
      // The key that chooses is only shown where it does something.
      const isChoosable = gear.owned.includes(cursor) && !isWorn(gear, cursor);
      if (isChoosable) this.add(button.x + 4, button.y + 22, SHEETS.items.key, ITEM_FRAMES.spaceKey);
    }
  }

  private addSlot({ x, y, kind }: Slot, gear: Gear): void {
    const icon = kind && GEAR_ICONS[kind];
    const isOwned = kind !== undefined && gear.owned.includes(kind);
    const isChosen = isOwned && isWorn(gear, kind);
    // Both hands hold the weapon: the shield keeps its place and waits.
    const isResting = kind !== undefined && kind === gear.shield && isShieldResting(gear);
    this.addMenu({ x, y }, isChosen ? MENU_FRAMES.worn : isOwned && !isResting ? MENU_FRAMES.key : MENU_FRAMES.hollow);
    if (!icon) return;
    const image = this.add(x + 4, y + (isChosen ? 5 : 3), SHEETS[icon.sheet].key, icon.frame);
    if (isResting) image.setAlpha(RESTING_ALPHA);
    if (!isOwned) image.setTint(HOLLOW_COLOR).setTintMode(Phaser.TintModes.FILL);
    if (isChosen) this.add(x + 10, y - 4, SHEETS.goods.key, CHECK_FRAME);
  }

  private addPanel({ x, y, width, height }: Area): void {
    const { key } = SHEETS.menu;
    const corner = PANEL_CORNER;
    this.images.push(
      this.scene.add
        .nineslice(x, y, key, MENU_FRAMES.panel, width, height, corner, corner, corner, corner)
        .setOrigin(0),
    );
  }

  private addMenu({ x, y }: Point, frame: number): void {
    this.add(x, y, SHEETS.menu.key, frame);
  }

  private add(x: number, y: number, key: string, frame: number): Phaser.GameObjects.Image {
    const image = this.scene.add.image(x, y, key, frame).setOrigin(0);
    this.images.push(image);
    return image;
  }

  private clear(): void {
    this.images.forEach((image) => {
      image.destroy();
    });
    this.images.length = 0;
    this.demo?.destroy();
    this.demo = undefined;
  }
}

function widen({ x, y, width, height }: Area): Area {
  return { x: x - REACH, y: y - REACH, width: width + 2 * REACH, height: height + 2 * REACH };
}
