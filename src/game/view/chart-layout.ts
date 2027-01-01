import type { Area } from '../../core/place';

export interface ChartLayout {
  /** The sheet of paper. */
  readonly paper: Area;
  /** One button per map, each map keeps its place. */
  readonly tabs: readonly Area[];
  /** One button per floor, the lowest one first. */
  readonly storeys: readonly Area[];
  readonly done: Area;
}

/** The dungeon around the player and the four lands. */
export const TABS = 5;
/** No dungeon has more floors. */
export const MAX_STOREYS = 3;

const BUTTON = 24;
const BUTTON_GAP = 2;
const GAP = 3;
/** More than the picture, so that a thumb hits it. */
const DONE = { width: 32, height: 30 };
/** From this height on everything fits below the map. */
const TALL = 180;

const lengthOf = (count: number): number => count * BUTTON + (count - 1) * BUTTON_GAP;
const STEP = BUTTON + BUTTON_GAP;

const button = (x: number, y: number): Area => ({ x, y, width: BUTTON, height: BUTTON });
const buttons = (count: number, at: (index: number) => readonly [number, number]): Area[] =>
  Array.from({ length: count }, (_, index) => button(...at(index)));

/**
 * The map as large as possible with its buttons around it, all in pixels of the menu. The buttons keep their
 * places whatever is shown, so a child finds them again.
 */
export function layoutChart(area: Area): ChartLayout {
  return area.width > area.height && area.height < TALL ? buttonsBeside(area) : buttonsBelow(area);
}

/** On a narrow screen in two rows, otherwise in one. */
function buttonsBelow({ x, y, width, height }: Area): ChartLayout {
  const isNarrow = width < lengthOf(TABS) + lengthOf(MAX_STOREYS) + DONE.width + 2 * GAP;
  const inner = Math.min(width, isNarrow ? lengthOf(TABS) : width);
  const left = x + Math.floor((width - inner) / 2);
  const last = y + height - DONE.height;
  const first = isNarrow ? last - GAP - BUTTON : last + (DONE.height - BUTTON) / 2;
  const floors = last + (DONE.height - BUTTON) / 2;
  const floorsLeft = isNarrow ? left : left + inner - DONE.width - GAP - lengthOf(MAX_STOREYS);
  return {
    paper: { x, y, width, height: (isNarrow ? first : last) - GAP - y },
    tabs: buttons(TABS, (index) => [left + index * STEP, first]),
    storeys: buttons(MAX_STOREYS, (index) => [floorsLeft + index * STEP, floors]),
    done: { ...DONE, x: left + inner - DONE.width, y: last },
  };
}

/** Two columns of maps on the left, the floors on top of each other on the right as in the dungeon itself. */
function buttonsBeside({ x, y, width, height }: Area): ChartLayout {
  const side = lengthOf(2) + GAP;
  const right = x + width - DONE.width;
  return {
    paper: { x: x + side, y, width: width - side - DONE.width - GAP, height },
    tabs: buttons(TABS, (index) => [x + (index % 2) * STEP, y + Math.floor(index / 2) * STEP]),
    storeys: buttons(MAX_STOREYS, (index) => [right + (DONE.width - BUTTON) / 2, y + (MAX_STOREYS - 1 - index) * STEP]),
    done: { ...DONE, x: right, y: y + height - DONE.height },
  };
}

const FRAME = 4;
/** So many pixels a tile may take on the map in each direction, the largest that fits. A small cave is not blown up any further. */
const SCALES = [4, 3, 2, 1.5, 1] as const;

/**
 * Where a map of so many tiles lies on the paper, and how many pixels one of its tiles takes. The map is drawn in
 * exactly that size and never enlarged, so its pixels are as large as all the others.
 */
export function fitChart(paper: Area, { columns, rows }: { readonly columns: number; readonly rows: number }): Area & { readonly scale: number } {
  const scale = SCALES.find((pixels) => columns * pixels <= paper.width - 2 * FRAME && rows * pixels <= paper.height - 2 * FRAME) ?? 1;
  const [width, height] = [Math.floor(columns * scale), Math.floor(rows * scale)];
  return {
    x: paper.x + Math.floor((paper.width - width) / 2),
    y: paper.y + Math.floor((paper.height - height) / 2),
    width,
    height,
    scale,
  };
}
