import Phaser from 'phaser';
import { albumOf, isBook } from '../../content/collections';
import { GEAR_PLACES, type Belonging } from '../../content/gear';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { BESTIARY_FRAMES, CHECK_FRAME, costumeIcon, GEAR_ICONS, ITEM_FRAMES, MAP_FRAMES, MENU_FRAMES, TITLE_FRAMES } from '../../content/tilesets/z4kids';
import { isShieldResting, isWorn } from '../../core/gear';
import { contains, type Area, type CostumePiece, type Direction, type Point } from '../../core/place';
import type { GameState, Gear } from '../../core/state';
import { COSTUME_PIECES, isCostumePiece, isWearing } from '../../core/wardrobe';
import { DEFAULT_FRAME, menuArea, type Frame } from './frame';
import { GearDemo } from './GearDemo';
import { layoutInventory, nextSlot, SLOT_SIZE, widen, type Choice, type InventoryLayout, type MenuButton, type Side, type Slot } from './inventory-layout';
import { addPanel } from './sprites';

const SHADE = 0x0c0a18;
const SHADE_ALPHA = 0.62;
const HOLLOW_COLOR = 0xa89a96;
const RESTING_ALPHA = 0.6;
const TOOLS: readonly Belonging[] = GEAR_PLACES.tools;

type Possessions = Pick<GameState, 'gear' | 'wardrobe' | 'kills'>;

/**
 * Everything the hero owns, at fixed places: gear on one side, on the other costumes and what collects. The game
 * stands still meanwhile. Decides nothing itself, it only tells what has been chosen.
 */
export class InventoryView {
  private readonly scene: Phaser.Scene;
  private readonly images: (Phaser.GameObjects.Image | Phaser.GameObjects.NineSlice | Phaser.GameObjects.Rectangle)[] = [];
  private frame: Frame = DEFAULT_FRAME;
  private area: Area = menuArea(DEFAULT_FRAME);
  private side: Side = 'gear';
  /** The other side appears with the first thing that belongs there. */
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
    this.area = menuArea(frame);
    this.arrange();
  }

  /** Starts with what is in the hands or, coming back from there, with `from`. */
  open({ gear, wardrobe }: Possessions, from?: Belonging | 'map'): void {
    const tool = isTool(gear.item) ? gear.item : gear.owned.find(isTool);
    this.hasFlip = wardrobe.owned.length > 0 || tool !== undefined;
    // Whoever has nothing but the sword comes for the other side.
    const isForExtras = (from !== 'map' && isTool(from)) || gear.owned.filter((kind) => !isTool(kind)).length === 1;
    this.side = this.hasFlip && isForExtras ? 'extras' : 'gear';
    const extra = tool ?? COSTUME_PIECES.find((other) => isWearing(wardrobe, other)) ?? wardrobe.owned[0];
    const held = gear.item && !isTool(gear.item) ? gear.item : gear.weapon;
    this.cursor = from ?? (this.side === 'extras' && extra ? extra : held);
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
  confirm(): Belonging | CostumePiece | 'home' | 'map' | undefined {
    if (this.cursor !== 'flip') return this.cursor;
    this.flip();
    return undefined;
  }

  /** A tap at a point of the screen: chooses something, leaves for the title or the map, closes the inventory or does nothing. */
  tap(point: Point): Belonging | CostumePiece | 'home' | 'map' | 'close' | undefined {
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
    const shown = [this.side, this.cursor, gear.weapon, gear.shield, gear.item, gear.owned.length, hasBook(possessions), hat, top, trousers, isTouch].join(' ');
    if (shown !== this.shown) {
      this.shown = shown;
      this.demoSeconds = 0;
      this.draw(possessions, this.cursor, isTouch);
    }
    this.demoSeconds += seconds;
    this.demo?.render(this.demoSeconds);
  }

  private get places(): readonly Slot[] {
    const { slots, flip, home, map } = this.layout;
    return flip ? [...slots, flip, home, map] : [...slots, home, map];
  }

  /** The cursor stays on the button, so the same key leads back. */
  private flip(): void {
    this.side = this.side === 'gear' ? 'extras' : 'gear';
    this.arrange();
  }

  private arrange(): void {
    this.layout = layoutInventory(this.area, this.side, this.hasFlip);
    this.shown = undefined;
  }

  private draw(possessions: Possessions, cursor: Choice, isTouch: boolean): void {
    const { gear, wardrobe } = possessions;
    this.clear();
    const { width, height, menuZoom } = this.frame;
    const { stage, panels, slots, done, flip, home, map } = this.layout;
    this.images.push(
      this.scene.add.rectangle(0, 0, width / menuZoom, height / menuZoom, SHADE, SHADE_ALPHA).setOrigin(0),
    );
    [stage, ...panels].forEach((area) => {
      this.addPanel(area);
    });
    const shown = !isButton(cursor) && !isCostumePiece(cursor) && isOwned(possessions, cursor) ? cursor : undefined;
    this.demo = new GearDemo(this.scene, stage, shown ?? (this.side === 'extras' ? 'parade' : undefined));
    slots.forEach((slot) => {
      const { kind } = slot;
      if (isCostumePiece(kind)) this.addPlace(slot, pictureOf(kind), wardrobe.owned.includes(kind), isWearing(wardrobe, kind));
      else this.addSlot(slot, possessions);
      if (!isTouch && slot.kind === cursor) this.addMenu(slot, MENU_FRAMES.cursor);
    });

    if (flip) {
      const corner = cornerOf(flip);
      const extra = wardrobe.owned[0] ?? gear.owned.find(isTool);
      this.addPlace(corner, pictureOf(this.side === 'gear' && extra ? extra : gear.weapon), true, false);
      if (!isTouch && cursor === 'flip') this.addMenu(corner, MENU_FRAMES.cursor);
    }
    for (const [area, icon] of [
      [home, { sheet: 'title', frame: TITLE_FRAMES.home }],
      [map, { sheet: 'map', frame: MAP_FRAMES.map }],
    ] as const) {
      const corner = cornerOf(area);
      this.addPlace(corner, icon, true, false);
      if (!isTouch && cursor === area.kind) this.addMenu(corner, MENU_FRAMES.cursor);
    }
    const button = cornerOf(done);
    if (isTouch) {
      this.addMenu(button, MENU_FRAMES.key);
      this.add(button.x + 1, button.y, SHEETS.goods.key, CHECK_FRAME);
    } else {
      this.add(button.x + 4, button.y + 4, SHEETS.items.key, ITEM_FRAMES.enterKey);
      // The key that chooses is only shown where it does something.
      const isChoosable =
        isButton(cursor) ||
        (isCostumePiece(cursor) ? wardrobe.owned.includes(cursor) : isOwned(possessions, cursor) && !isChosen(gear, cursor));
      if (isChoosable) this.add(button.x + 4, button.y + 22, SHEETS.items.key, ITEM_FRAMES.spaceKey);
    }
  }

  private addSlot(slot: Slot, possessions: Possessions): void {
    const { gear } = possessions;
    const kind = gearIn(slot);
    const isThere = kind !== undefined && isOwned(possessions, kind);
    // Both hands hold the weapon: the shield keeps its place and waits.
    const isResting = kind !== undefined && kind === gear.shield && isShieldResting(gear);
    this.addPlace(slot, kind && pictureOf(kind), isThere, isThere && isChosen(gear, kind), isResting);
  }

  /** Pressed when worn, a hollow with a shadow when still missing. */
  private addPlace({ x, y }: Point, icon: Picture | undefined, isThere: boolean, isDown: boolean, isResting = false): void {
    this.addMenu({ x, y }, isDown ? MENU_FRAMES.worn : isThere && !isResting ? MENU_FRAMES.key : MENU_FRAMES.hollow);
    if (!icon) return;
    const image = this.add(x + 4, y + (isDown ? 5 : 3), SHEETS[icon.sheet].key, icon.frame);
    if (isResting) image.setAlpha(RESTING_ALPHA);
    if (!isThere) image.setTint(HOLLOW_COLOR).setTintMode(Phaser.TintModes.FILL);
    if (isDown) this.add(x + 10, y - 4, SHEETS.goods.key, CHECK_FRAME);
  }

  private addPanel(area: Area): void {
    this.images.push(addPanel(this.scene, area, 'panel'));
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

function pictureOf(kind: Belonging | CostumePiece): Picture {
  if (kind === 'monster-book') return { sheet: 'haunts', frame: BESTIARY_FRAMES.book };
  if (isBook(kind)) return { sheet: 'gear', frame: albumOf(kind).icon };
  return isCostumePiece(kind) ? { sheet: 'costumes', frame: costumeIcon(kind) } : GEAR_ICONS[kind];
}

function gearIn({ kind }: Slot): Belonging | undefined {
  return kind === undefined || isButton(kind) || isCostumePiece(kind) ? undefined : kind;
}

function isButton(kind: Choice): kind is MenuButton {
  return kind === 'flip' || kind === 'home' || kind === 'map';
}

/** Where a button begins that is in the middle of its area. */
function cornerOf({ x, y, width, height }: Area): Point {
  return { x: x + (width - SLOT_SIZE) / 2, y: y + (height - SLOT_SIZE) / 2 };
}

function isTool(kind: Belonging | undefined): boolean {
  return TOOLS.some((tool) => tool === kind);
}

/** The monster book begins with the first victory. */
function hasBook({ kills }: Pick<GameState, 'kills'>): boolean {
  return Object.keys(kills).length > 0;
}

/** Whoever has something to collect with also has the book for it. */
function isOwned(possessions: Possessions, kind: Belonging): boolean {
  if (kind === 'monster-book') return hasBook(possessions);
  return possessions.gear.owned.includes(isBook(kind) ? albumOf(kind).tool : kind);
}

/** A book is opened, not worn. */
function isChosen(gear: Gear, kind: Belonging): boolean {
  return kind !== 'monster-book' && !isBook(kind) && isWorn(gear, kind);
}
