import Phaser from 'phaser';
import { albumOf, isBook } from '../../content/collections';
import type { Belonging } from '../../content/gear';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { BESTIARY_FRAMES, CHECK_FRAME, costumeIcon, GEAR_ICONS, MAP_FRAMES, MENU_FRAMES, TITLE_FRAMES } from '../../content/tilesets/z4kids';
import { isShieldResting, isWorn } from '../../core/gear';
import { contains, type Area, type CostumePiece, type Direction, type Point } from '../../core/place';
import type { GameState, Gear } from '../../core/state';
import { completeCostume, COSTUME_PIECES, isCostumePiece, isWearing, partsOf } from '../../core/wardrobe';
import type { Device } from '../input/device';
import { DEFAULT_FRAME, menuArea, type Frame } from './frame';
import { keyPicture } from './keys';
import { CostumeStage } from './CostumeStage';
import { GearDemo } from './GearDemo';
import { layoutInventory, nextSlot, SLOT_SIZE, widen, type Choice, type InventoryLayout, type MenuButton, type Side, type Slot } from './inventory-layout';
import { addPanel } from './sprites';

const SHADE = 0x0c0a18;
const SHADE_ALPHA = 0.62;
const HOLLOW_COLOR = 0xa89a96;
const RESTING_ALPHA = 0.6;
/** Outline and gold, from the outside to the inside, in the colors of a worn piece. */
const COLUMN_FRAME = [{ color: 0x1f1a2b, margin: 3 }, { color: 0xe8b13c, margin: 2 }] as const;

type Possessions = Pick<GameState, 'gear' | 'wardrobe' | 'kills'>;

/**
 * Everything the hero owns, at fixed places: gear on one side, costumes on the other. The game stands
 * still meanwhile. Decides nothing itself, it only tells what has been chosen.
 */
export class InventoryView {
  private readonly scene: Phaser.Scene;
  private readonly images: (Phaser.GameObjects.Image | Phaser.GameObjects.NineSlice | Phaser.GameObjects.Rectangle)[] = [];
  private frame: Frame = DEFAULT_FRAME;
  private area: Area = menuArea(DEFAULT_FRAME);
  private side: Side = 'gear';
  /** The other side appears with the first costume. */
  private hasFlip = false;
  private layout: InventoryLayout = layoutInventory(this.area);
  private demo?: GearDemo | CostumeStage | undefined;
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
    this.hasFlip = wardrobe.owned.length > 0;
    // Whoever has nothing but the sword comes for the costumes.
    const isForCostumes = this.hasFlip && gear.owned.length === 1 && (from === undefined || from === 'map');
    this.side = isForCostumes ? 'costumes' : 'gear';
    const costume = COSTUME_PIECES.find((piece) => isWearing(wardrobe, piece)) ?? wardrobe.owned[0];
    this.cursor = from ?? (isForCostumes && costume ? costume : (gear.item ?? gear.weapon));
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
    const at = { x: point.x / this.frame.zoom, y: point.y / this.frame.zoom };
    const { panels, stage, done } = this.layout;
    const slot = this.places.find((area) => contains(widen(area), at));
    if (slot) {
      this.cursor = slot.kind ?? this.cursor;
      return slot.kind && this.confirm();
    }
    const isInside = [...(stage ? [stage] : []), ...panels].some((area) => contains(area, at));
    return contains(done, at) || !isInside ? 'close' : undefined;
  }

  render(possessions: Possessions, device: Device, seconds: number): void {
    if (!this.cursor) return;
    const { gear, wardrobe } = possessions;
    const { hat, top, trousers } = wardrobe.worn;
    const shown = [this.side, this.cursor, gear.weapon, gear.shield, gear.item, gear.owned.length, hasBook(possessions), hat, top, trousers, device].join(' ');
    if (shown !== this.shown) {
      this.shown = shown;
      this.demoSeconds = 0;
      this.draw(possessions, this.cursor, device);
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
    this.side = this.side === 'gear' ? 'costumes' : 'gear';
    this.arrange();
  }

  private arrange(): void {
    this.layout = layoutInventory(this.area, this.side, this.hasFlip);
    this.shown = undefined;
  }

  private draw(possessions: Possessions, cursor: Choice, device: Device): void {
    const { gear, wardrobe } = possessions;
    this.clear();
    const { width, height, zoom } = this.frame;
    const { stage, panels, slots, done, flip, home, map } = this.layout;
    this.images.push(
      this.scene.add.rectangle(0, 0, Math.ceil(width / zoom), Math.ceil(height / zoom), SHADE, SHADE_ALPHA).setOrigin(0),
    );
    [...(stage ? [stage] : []), ...panels].forEach((area) => {
      this.addPanel(area);
    });
    const shown = !isButton(cursor) && !isCostumePiece(cursor) && isOwned(possessions, cursor) ? cursor : undefined;
    const complete = completeCostume(wardrobe);
    if (stage) {
      this.demo = this.side === 'costumes' ? new CostumeStage(this.scene, stage, complete) : new GearDemo(this.scene, stage, shown);
    }
    this.addColumnFrame(slots.filter(({ kind }) => isCostumePiece(kind) && partsOf(kind).kind === complete));
    slots.forEach((slot) => {
      const { kind } = slot;
      if (isCostumePiece(kind)) this.addPlace(slot, pictureOf(kind), wardrobe.owned.includes(kind), isWearing(wardrobe, kind));
      else this.addSlot(slot, possessions);
      if (device !== 'touch' && slot.kind === cursor) this.addMenu(slot, MENU_FRAMES.cursor);
    });

    if (flip) {
      const corner = cornerOf(flip);
      const [costume] = wardrobe.owned;
      this.addPlace(corner, pictureOf(this.side === 'gear' && costume ? costume : gear.weapon), true, false);
      if (device !== 'touch' && cursor === 'flip') this.addMenu(corner, MENU_FRAMES.cursor);
    }
    for (const [area, icon] of [
      [home, { sheet: 'title', frame: TITLE_FRAMES.home }],
      [map, { sheet: 'map', frame: MAP_FRAMES.map }],
    ] as const) {
      const corner = cornerOf(area);
      this.addPlace(corner, icon, true, false);
      if (device !== 'touch' && cursor === area.kind) this.addMenu(corner, MENU_FRAMES.cursor);
    }
    const button = cornerOf(done);
    if (device === 'touch') {
      this.addMenu(button, MENU_FRAMES.key);
      this.add(button.x + 1, button.y, SHEETS.goods.key, CHECK_FRAME);
    } else {
      const [back, choose] = [keyPicture(device, 'bag'), keyPicture(device, 'use')];
      this.add(button.x + 4, button.y + 4, SHEETS[back.sheet].key, back.frame);
      // The key that chooses is only shown where it does something.
      const isChoosable =
        isButton(cursor) ||
        (isCostumePiece(cursor) ? wardrobe.owned.includes(cursor) : isOwned(possessions, cursor) && !isChosen(gear, cursor));
      if (isChoosable) this.add(button.x + 4, button.y + 22, SHEETS[choose.sheet].key, choose.frame);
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

  /** The pieces of a complete costume grow together to one golden column. */
  private addColumnFrame(column: readonly Slot[]): void {
    const [first] = column;
    const last = column.at(-1);
    if (!first || !last) return;
    COLUMN_FRAME.forEach(({ color, margin }) => {
      const height = last.y + last.height - first.y + 2 * margin;
      this.images.push(
        this.scene.add.rectangle(first.x - margin, first.y - margin, first.width + 2 * margin, height, color).setOrigin(0),
      );
    });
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
