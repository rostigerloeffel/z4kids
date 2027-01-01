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
/** In pixels of the menu. A small cave is not blown up any further. */
const MAX_ZOOM = 2;

/**
 * Where a picture of this size lies on the paper, and how many pixels of the menu one of its pixels takes. On the
 * screen that is always a whole number, `menuZoom` says how many of its pixels one of the menu takes.
 */
export function fitChart(paper: Area, size: Pick<Area, 'width' | 'height'>, menuZoom: number): Area & { readonly zoom: number } {
  const [width, height] = [paper.width - 2 * FRAME, paper.height - 2 * FRAME];
  const pixels = Math.min(MAX_ZOOM * menuZoom, (width * menuZoom) / size.width, (height * menuZoom) / size.height);
  const zoom = Math.max(1, Math.floor(pixels)) / menuZoom;
  const center = (start: number, whole: number, length: number): number =>
    Math.round((start + (whole - length) / 2) * menuZoom) / menuZoom;
  return {
    x: center(paper.x, paper.width, size.width * zoom),
    y: center(paper.y, paper.height, size.height * zoom),
    width: size.width * zoom,
    height: size.height * zoom,
    zoom,
  };
}
