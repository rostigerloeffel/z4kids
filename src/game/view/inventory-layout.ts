import { COSTUME_PLACES, GEAR_PLACES } from '../../content/gear';
import { DIRECTIONS, type Direction, type Area as Rect, type CostumePiece, type GearKind } from '../../core/place';

/** What the cursor can be on. `flip` shows the other side. */
export type Choice = GearKind | CostumePiece | 'flip';
export type Side = 'gear' | 'costumes';

export interface Slot extends Rect {
  /** Empty places have none. */
  readonly kind?: Choice | undefined;
}

export interface InventoryLayout {
  /** Here the hero demonstrates what the cursor is on. */
  readonly stage: Rect;
  readonly panels: readonly Rect[];
  readonly slots: readonly Slot[];
  readonly done: Rect;
  /** Leads to the other side. Missing until there is one. */
  readonly flip?: Slot | undefined;
}

export const SLOT_SIZE = 24;
const COLUMNS = 4;
const COLUMN_GAP = 2;
const ROW_GAP = 3;
const PADDING = 4;
const GAP = 3;
const STACKED_ROWS = 4;
const STAGE_HEIGHT = { min: 36, max: 64 };
/** More than the picture, so that a thumb hits it. */
const DONE = { width: 32, height: 30 };

const heightOf = (rows: number): number => rows * SLOT_SIZE + (rows - 1) * ROW_GAP + 2 * PADDING;
const PANEL_WIDTH = COLUMNS * SLOT_SIZE + (COLUMNS - 1) * COLUMN_GAP + 2 * PADDING;

/** Divides the free area of the screen, all in pixels of the menu. Upright everything is stacked, otherwise side by side. */
export function layoutInventory(area: Rect, side: Side = 'gear', hasFlip = false): InventoryLayout {
  const isUpright = area.height > area.width;
  if (side === 'costumes') return isUpright ? stacked(area, COSTUME_PLACES, hasFlip) : sideBySide(area, [COSTUME_PLACES], hasFlip);
  const { weapons, shields, items } = GEAR_PLACES;
  const [first, second] = items;
  return isUpright
    ? stacked(area, [weapons, shields, first, second], hasFlip)
    : sideBySide(area, [[weapons, shields], [first, second]], hasFlip);
}

type Rows = readonly (readonly (Choice | undefined)[])[];

function stacked(area: Rect, rows: Rows, hasFlip: boolean): InventoryLayout {
  const panelHeight = heightOf(rows.length);
  // A side with fewer rows has a higher stage, so the buttons stay where they are.
  const missing = (STACKED_ROWS - rows.length) * (SLOT_SIZE + ROW_GAP);
  const stageHeight = stageHeightFor(area.height - panelHeight - missing - DONE.height - 2 * GAP) + missing;
  const x = area.x + Math.floor((area.width - PANEL_WIDTH) / 2);
  const total = stageHeight + panelHeight + DONE.height + 2 * GAP;
  const y = area.y + Math.max(0, Math.floor((area.height - total) / 2));
  const panel = { x, y: y + stageHeight + GAP, width: PANEL_WIDTH, height: panelHeight };
  return {
    stage: { x, y, width: PANEL_WIDTH, height: stageHeight },
    panels: [panel],
    slots: slotsIn(panel, rows),
    done: { ...DONE, x: x + PANEL_WIDTH - DONE.width, y: panel.y + panelHeight + GAP },
    flip: hasFlip ? { ...DONE, kind: 'flip', x, y: panel.y + panelHeight + GAP } : undefined,
  };
}

function sideBySide(area: Rect, groups: readonly Rows[], hasFlip: boolean): InventoryLayout {
  const panelHeight = heightOf(groups[0]?.length ?? 0);
  const stageHeight = stageHeightFor(area.height - panelHeight - GAP);
  const width = 2 * PANEL_WIDTH + GAP;
  const x = area.x + Math.floor((area.width - width) / 2);
  const y = area.y + Math.max(0, Math.floor((area.height - stageHeight - GAP - panelHeight) / 2));
  // A single panel stands in the middle.
  const start = x + Math.floor(((2 - groups.length) * (PANEL_WIDTH + GAP)) / 2);
  const panels = groups.map((_, index) => ({
    x: start + index * (PANEL_WIDTH + GAP),
    y: y + stageHeight + GAP,
    width: PANEL_WIDTH,
    height: panelHeight,
  }));
  const button = { ...DONE, y: y + Math.floor((stageHeight - DONE.height) / 2) };
  const left = hasFlip ? DONE.width + GAP : 0;
  return {
    stage: { x: x + left, y, width: width - left - DONE.width - GAP, height: stageHeight },
    panels,
    slots: panels.flatMap((panel, index) => slotsIn(panel, groups[index] ?? [])),
    done: { ...button, x: x + width - DONE.width },
    flip: hasFlip ? { ...button, kind: 'flip', x } : undefined,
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
  const { x, y } = DIRECTIONS[direction];
  const distance = (slot: Slot): number => {
    const [dx, dy] = [slot.x - from.x, slot.y - from.y];
    const ahead = dx * x + dy * y;
    // Something beside the way counts as further away.
    return ahead > 0 ? ahead + 2 * Math.abs(dx * y + dy * x) : Infinity;
  };
  return slots
    .filter(({ kind }) => kind !== undefined)
    .reduce((best, slot) => (distance(slot) < distance(best) ? slot : best), from);
}
