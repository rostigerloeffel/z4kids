import { COSTUME_PLACES, GEAR_PLACES, type Belonging } from '../../content/gear';
import { DIRECTIONS, type Direction, type Area as Rect, type CostumePiece } from '../../core/place';

/** Buttons beside the gear. `flip` shows the other side, `map` the map, `home` leads back to the title. */
export type MenuButton = 'flip' | 'map' | 'home';
/** What the cursor can be on. */
export type Choice = Belonging | CostumePiece | MenuButton;
/** `costumes` are only for fun and have a side of their own. */
export type Side = 'gear' | 'costumes';

export interface Slot extends Rect {
  /** Empty places have none. */
  readonly kind?: Choice | undefined;
}

export interface InventoryLayout {
  /** Here the hero demonstrates what the cursor is on. Missing where a tiny phone has no room for it. */
  readonly stage?: Rect | undefined;
  readonly panels: readonly Rect[];
  readonly slots: readonly Slot[];
  readonly done: Rect;
  /** Leads to the other side. Missing until there is one. */
  readonly flip?: Slot | undefined;
  /** Leads to the title, always at the same place. */
  readonly home: Slot;
  /** Opens the map, as fixed as `home`. */
  readonly map: Slot;
}

export const SLOT_SIZE = 24;
const COLUMNS = 4;
const COLUMN_GAP = 2;
const ROW_GAP = 3;
const PADDING = 4;
const GAP = 3;
/** Half of the gap between two places also counts, so that no tap goes astray. */
const REACH = 1.5;
const STAGE_HEIGHT = { min: 36, max: 64 };
/** Upright: weapons, shields, two rows of items and what collects. */
const MOST_ROWS = 5;
/** More than the picture, so that a thumb hits it. */
const DONE = { width: 26, height: 30 };
/** Four of them are as wide as a panel. */
const DONE_GAP = 2;

const heightOf = (rows: number): number => rows * SLOT_SIZE + (rows - 1) * ROW_GAP + 2 * PADDING;
const PANEL_WIDTH = COLUMNS * SLOT_SIZE + (COLUMNS - 1) * COLUMN_GAP + 2 * PADDING;

/** Divides the free area of the screen, all in pixels of the menu. Upright everything is stacked, otherwise side by side. */
export function layoutInventory(area: Rect, side: Side = 'gear', hasFlip = false): InventoryLayout {
  const isUpright = area.height > area.width;
  const { weapons, shields, items, tools } = GEAR_PLACES;
  if (side === 'costumes') return isUpright ? stacked(area, COSTUME_PLACES, hasFlip) : sideBySide(area, [COSTUME_PLACES], hasFlip);
  return isUpright
    ? stacked(area, [weapons, shields, ...items, tools], hasFlip)
    : sideBySide(area, [[weapons, shields], [...items, tools]], hasFlip);
}

type Rows = readonly (readonly (Choice | undefined)[])[];

function stacked(area: Rect, rows: Rows, hasFlip: boolean): InventoryLayout {
  const x = area.x + Math.floor((area.width - PANEL_WIDTH) / 2);
  // The side with the most rows decides, so that the buttons stay where they are on the other one.
  const tallest = heightOf(MOST_ROWS);
  const free = area.height - tallest - DONE.height - 2 * GAP;
  const total = tallest + GAP + DONE.height + (free < STAGE_HEIGHT.min ? 0 : stageHeightFor(free) + GAP);
  const y = area.y + Math.max(0, Math.floor((area.height - total) / 2));
  const panelHeight = heightOf(rows.length);
  const stageHeight = total - panelHeight - DONE.height - 2 * GAP;
  const panel = { x, y: y + total - DONE.height - GAP - panelHeight, width: PANEL_WIDTH, height: panelHeight };
  return {
    stage: stageHeight < STAGE_HEIGHT.min ? undefined : { x, y, width: PANEL_WIDTH, height: stageHeight },
    panels: [panel],
    slots: slotsIn(panel, rows),
    done: { ...DONE, x: x + PANEL_WIDTH - DONE.width, y: panel.y + panelHeight + GAP },
    flip: hasFlip ? { ...DONE, kind: 'flip', x, y: panel.y + panelHeight + GAP } : undefined,
    home: { ...DONE, kind: 'home', x: x + DONE.width + DONE_GAP, y: panel.y + panelHeight + GAP },
    map: { ...DONE, kind: 'map', x: x + 2 * (DONE.width + DONE_GAP), y: panel.y + panelHeight + GAP },
  };
}

function sideBySide(area: Rect, groups: readonly Rows[], hasFlip: boolean): InventoryLayout {
  const panelHeight = Math.max(...groups.map(({ length }) => heightOf(length)));
  const stageHeight = stageHeightFor(area.height - panelHeight - GAP);
  const width = 2 * PANEL_WIDTH + GAP;
  const x = area.x + Math.floor((area.width - width) / 2);
  const y = area.y + Math.max(0, Math.floor((area.height - stageHeight - GAP - panelHeight) / 2));
  // A single panel is in the middle.
  const indent = (width - groups.length * (PANEL_WIDTH + GAP) + GAP) / 2;
  const panels = groups.map(({ length }, index) => ({
    x: x + Math.floor(indent) + index * (PANEL_WIDTH + GAP),
    y: y + stageHeight + GAP,
    width: PANEL_WIDTH,
    height: heightOf(length),
  }));
  const button = { ...DONE, y: y + Math.floor((stageHeight - DONE.height) / 2) };
  const left = (hasFlip ? 2 : 1) * (DONE.width + GAP);
  return {
    stage: { x: x + left, y, width: width - left - 2 * (DONE.width + GAP), height: stageHeight },
    panels,
    slots: panels.flatMap((panel, index) => slotsIn(panel, groups[index] ?? [])),
    done: { ...button, x: x + width - DONE.width },
    flip: hasFlip ? { ...button, kind: 'flip', x: x + DONE.width + GAP } : undefined,
    home: { ...button, kind: 'home', x },
    map: { ...button, kind: 'map', x: x + width - 2 * DONE.width - GAP },
  };
}

function stageHeightFor(free: number): number {
  return Math.min(STAGE_HEIGHT.max, Math.max(STAGE_HEIGHT.min, Math.floor(free)));
}

function slotsIn(panel: Rect, rows: Rows): Slot[] {
  return rows.flatMap((kinds, row) =>
    kinds.map((kind, column) => ({
      kind,
      x: panel.x + PADDING + column * (SLOT_SIZE + COLUMN_GAP),
      y: panel.y + PADDING + row * (SLOT_SIZE + ROW_GAP),
      width: SLOT_SIZE,
      height: SLOT_SIZE,
    })),
  );
}

/** The nearest place in that direction which holds something, otherwise the same one. */
export function nextSlot(slots: readonly Slot[], from: Slot, direction: Direction): Slot {
  return nextArea(slots.filter(({ kind }) => kind !== undefined), from, direction);
}

/** The nearest one in that direction, otherwise the same one. */
export function nextArea<Place extends Rect>(places: readonly Place[], from: Place, direction: Direction): Place {
  const { x, y } = DIRECTIONS[direction];
  const distance = (slot: Place): number => {
    const [dx, dy] = [slot.x - from.x, slot.y - from.y];
    const ahead = dx * x + dy * y;
    // Something beside the way counts as further away.
    return ahead > 0 ? ahead + 2 * Math.abs(dx * y + dy * x) : Infinity;
  };
  return places.reduce((best, slot) => (distance(slot) < distance(best) ? slot : best), from);
}

/** Half of the gap between two places also counts, so that no tap goes astray. */
export function widen({ x, y, width, height }: Rect): Rect {
  return { x: x - REACH, y: y - REACH, width: width + 2 * REACH, height: height + 2 * REACH };
}
