import { GEAR_PLACES } from '../../content/gear';
import type { Direction, Area as Rect } from '../../core/place';
import { DIRECTIONS } from '../../core/place';
import type { GearKind } from '../../core/state';

export interface Slot extends Rect {
  /** Empty places have none. */
  readonly kind?: GearKind | undefined;
}

export interface InventoryLayout {
  /** Here the hero demonstrates what the cursor is on. */
  readonly stage: Rect;
  readonly panels: readonly Rect[];
  readonly slots: readonly Slot[];
  readonly done: Rect;
}

export const SLOT_SIZE = 24;
const COLUMNS = 4;
const COLUMN_GAP = 2;
const ROW_GAP = 3;
const PADDING = 4;
const GAP = 3;
const STAGE_HEIGHT = { min: 36, max: 64 };
/** More than the picture, so that a thumb hits it. */
const DONE = { width: 32, height: 30 };

const heightOf = (rows: number): number => rows * SLOT_SIZE + (rows - 1) * ROW_GAP + 2 * PADDING;
const PANEL_WIDTH = COLUMNS * SLOT_SIZE + (COLUMNS - 1) * COLUMN_GAP + 2 * PADDING;

/** Divides the free area of the screen, all in pixels of the menu. Upright everything is stacked, otherwise side by side. */
export function layoutInventory(area: Rect): InventoryLayout {
  const { weapons, shields, items } = GEAR_PLACES;
  const [first, second] = items;
  return area.height > area.width
    ? stacked(area, [weapons, shields, first, second])
    : sideBySide(area, [weapons, shields], [first, second]);
}

type Rows = readonly (readonly (GearKind | undefined)[])[];

function stacked(area: Rect, rows: Rows): InventoryLayout {
  const panelHeight = heightOf(rows.length);
  const stageHeight = stageHeightFor(area.height - panelHeight - DONE.height - 2 * GAP);
  const x = area.x + Math.floor((area.width - PANEL_WIDTH) / 2);
  const total = stageHeight + panelHeight + DONE.height + 2 * GAP;
  const y = area.y + Math.max(0, Math.floor((area.height - total) / 2));
  const panel = { x, y: y + stageHeight + GAP, width: PANEL_WIDTH, height: panelHeight };
  return {
    stage: { x, y, width: PANEL_WIDTH, height: stageHeight },
    panels: [panel],
    slots: slotsIn(panel, rows),
    done: { ...DONE, x: x + PANEL_WIDTH - DONE.width, y: panel.y + panelHeight + GAP },
  };
}

function sideBySide(area: Rect, left: Rows, right: Rows): InventoryLayout {
  const panelHeight = heightOf(left.length);
  const stageHeight = stageHeightFor(area.height - panelHeight - GAP);
  const width = 2 * PANEL_WIDTH + GAP;
  const x = area.x + Math.floor((area.width - width) / 2);
  const y = area.y + Math.max(0, Math.floor((area.height - stageHeight - GAP - panelHeight) / 2));
  const panel = { x, y: y + stageHeight + GAP, width: PANEL_WIDTH, height: panelHeight };
  const other = { ...panel, x: x + PANEL_WIDTH + GAP };
  return {
    stage: { x, y, width: width - DONE.width - GAP, height: stageHeight },
    panels: [panel, other],
    slots: [...slotsIn(panel, left), ...slotsIn(other, right)],
    done: { ...DONE, x: x + width - DONE.width, y: y + Math.floor((stageHeight - DONE.height) / 2) },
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
