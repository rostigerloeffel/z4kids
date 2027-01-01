import Phaser from 'phaser';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { CHECK_FRAME, costumeIcon, GEAR_ICONS, ITEM_FRAMES, MENU_FRAMES } from '../../content/tilesets/z4kids';
import { isShieldResting, isWorn } from '../../core/gear';
import { contains, type Area, type CostumePiece, type Direction, type GearKind, type Point } from '../../core/place';
import type { GameState, Gear } from '../../core/state';
import { COSTUME_PIECES, isCostumePiece, isWearing } from '../../core/wardrobe';
import { DEFAULT_FRAME, type Frame } from './frame';
import { GearDemo } from './GearDemo';
import { layoutInventory, nextSlot, SLOT_SIZE, type Choice, type InventoryLayout, type Side, type Slot } from './inventory-layout';

const SHADE = 0x0c0a18;
const SHADE_ALPHA = 0.62;
const HOLLOW_COLOR = 0xa89a96;
const PANEL_CORNER = 6;
const RESTING_ALPHA = 0.6;
/** Half of the gap between two places also counts, so that no tap goes astray. */
const REACH = 1.5;

type Possessions = Pick<GameState, 'gear' | 'wardrobe'>;

/**
 * Everything the hero owns, at fixed places: gear on one side, costumes on the other. The game stands still meanwhile. Decides nothing itself,
 * it only tells what has been chosen.
 */
export class InventoryView {
  private readonly scene: Phaser.Scene;
  private readonly images: (Phaser.GameObjects.Image | Phaser.GameObjects.NineSlice | Phaser.GameObjects.Rectangle)[] = [];
  private frame: Frame = DEFAULT_FRAME;
  private area: Area = { x: 0, y: 0, ...DEFAULT_FRAME };
  private side: Side = 'gear';
  /** The other side appears with the first piece of a costume. */
  private hasFlip = false;
  private layout: InventoryLayout = layoutInventory(this.area);
  private demo?: GearDemo | undefined;
  private demoSeconds = 0;
  /** What is under the cursor, `undefined` while the inventory is closed. */
  private cursor?: Choice | undefined;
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
    this.area = {
      x,
      y,
      width: Math.floor((width - insets.right) / menuZoom) - x,
      height: Math.floor((height - Math.max(insets.bottom, coveredBottom)) / menuZoom) - y,
    };
    this.arrange();
  }

  open({ gear, wardrobe }: Possessions): void {
    this.hasFlip = wardrobe.owned.length > 0;
    // Whoever has nothing but the sword comes for the costume.
    this.side = gear.owned.length > 1 ? 'gear' : 'costumes';
    const piece = COSTUME_PIECES.find((other) => isWearing(wardrobe, other)) ?? wardrobe.owned[0];
    this.cursor = this.side === 'costumes' && piece ? piece : (gear.item ?? gear.weapon);
    this.arrange();
  }

  close(): void {
    this.cursor = undefined;
    this.shown = undefined;
    this.clear();
  }

  move(direction: Direction): void {
    const from = this.places.find(({ kind }) => kind === this.cursor);
    if (from) this.cursor = nextSlot(this.places, from, direction).kind;
  }

  /** The confirming key chooses what the cursor is on. */
  confirm(): GearKind | CostumePiece | undefined {
    if (this.cursor !== 'flip') return this.cursor;
    this.flip();
    return undefined;
  }

  /** A tap at a point of the screen: chooses something, closes the inventory or does nothing. */
  tap(point: Point): GearKind | CostumePiece | 'close' | undefined {
    const at = { x: point.x / this.frame.menuZoom, y: point.y / this.frame.menuZoom };
    const { panels, stage, done } = this.layout;
    const slot = this.places.find((area) => contains(widen(area), at));
    if (slot) {
      this.cursor = slot.kind ?? this.cursor;
      return slot.kind && this.confirm();
    }
    const isInside = [stage, ...panels].some((area) => contains(area, at));
    return contains(done, at) || !isInside ? 'close' : undefined;
  }

  render(possessions: Possessions, isTouch: boolean, seconds: number): void {
    if (!this.cursor) return;
    const { gear, wardrobe } = possessions;
    const { hat, top, trousers } = wardrobe.worn;
    const shown = [this.side, this.cursor, gear.weapon, gear.shield, gear.item, gear.owned.length, hat, top, trousers, isTouch].join(' ');
    if (shown !== this.shown) {
      this.shown = shown;
      this.demoSeconds = 0;
      this.draw(possessions, this.cursor, isTouch);
    }
    this.demoSeconds += seconds;
    this.demo?.render(this.demoSeconds);
  }

  private get places(): readonly Slot[] {
    const { slots, flip } = this.layout;
    return flip ? [...slots, flip] : slots;
  }

  /** The cursor stays on the button, so the same key leads back. */
  private flip(): void {
    this.side = this.side === 'gear' ? 'costumes' : 'gear';
    this.arrange();
  }

  private arrange(): void {
    this.layout = layoutInventory(this.area, this.side, this.hasFlip);
    this.shown = undefined;
  }

  private draw({ gear, wardrobe }: Possessions, cursor: Choice, isTouch: boolean): void {
    this.clear();
    const { width, height, menuZoom } = this.frame;
    const { stage, panels, slots, done, flip } = this.layout;
    this.images.push(
      this.scene.add.rectangle(0, 0, width / menuZoom, height / menuZoom, SHADE, SHADE_ALPHA).setOrigin(0),
    );
    [stage, ...panels].forEach((area) => {
      this.addPanel(area);
    });
    const isParade = this.side === 'costumes';
    this.demo = new GearDemo(this.scene, stage, isParade ? 'parade' : gear.owned.find((kind) => kind === cursor));
    slots.forEach((slot) => {
      const { kind } = slot;
      if (isCostumePiece(kind)) this.addPlace(slot, pictureOf(kind), wardrobe.owned.includes(kind), isWearing(wardrobe, kind));
      else this.addSlot(slot, gear);
      if (!isTouch && slot.kind === cursor) this.addMenu(slot, MENU_FRAMES.cursor);
    });

    if (flip) {
      const corner = cornerOf(flip);
      const [piece] = wardrobe.owned;
      this.addPlace(corner, pictureOf(this.side === 'gear' && piece ? piece : gear.weapon), true, false);
      if (!isTouch && cursor === 'flip') this.addMenu(corner, MENU_FRAMES.cursor);
    }
    const button = cornerOf(done);
    if (isTouch) {
      this.addMenu(button, MENU_FRAMES.key);
      this.add(button.x + 1, button.y, SHEETS.goods.key, CHECK_FRAME);
    } else {
      this.add(button.x + 4, button.y + 4, SHEETS.items.key, ITEM_FRAMES.enterKey);
      // The key that chooses is only shown where it does something.
      const isChoosable =
        cursor === 'flip' ||
        (isCostumePiece(cursor) ? wardrobe.owned.includes(cursor) : gear.owned.includes(cursor) && !isWorn(gear, cursor));
      if (isChoosable) this.add(button.x + 4, button.y + 22, SHEETS.items.key, ITEM_FRAMES.spaceKey);
    }
  }

  private addSlot(slot: Slot, gear: Gear): void {
    const kind = gearIn(slot);
    const isOwned = kind !== undefined && gear.owned.includes(kind);
    // Both hands hold the weapon: the shield keeps its place and waits.
    const isResting = kind !== undefined && kind === gear.shield && isShieldResting(gear);
    this.addPlace(slot, kind && pictureOf(kind), isOwned, isOwned && isWorn(gear, kind), isResting);
  }

  /** Pressed when worn, a hollow with a shadow when still missing. */
  private addPlace({ x, y }: Point, icon: Picture | undefined, isOwned: boolean, isChosen: boolean, isResting = false): void {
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

interface Picture {
  readonly sheet: SheetName;
  readonly frame: number;
}

function pictureOf(kind: GearKind | CostumePiece): Picture {
  return isCostumePiece(kind) ? { sheet: 'costumes', frame: costumeIcon(kind) } : GEAR_ICONS[kind];
}

function gearIn({ kind }: Slot): GearKind | undefined {
  return kind === 'flip' || isCostumePiece(kind) ? undefined : kind;
}

/** Where a button begins that is in the middle of its area. */
function cornerOf({ x, y, width, height }: Area): Point {
  return { x: x + (width - SLOT_SIZE) / 2, y: y + (height - SLOT_SIZE) / 2 };
}

function widen({ x, y, width, height }: Area): Area {
  return { x: x - REACH, y: y - REACH, width: width + 2 * REACH, height: height + 2 * REACH };
}
