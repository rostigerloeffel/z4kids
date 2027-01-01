import { SCREEN } from '../../content/balancing';
import { PANEL } from '../../content/tilesets/armm1998';
import type { Area } from '../../core/place';

/** How the picture is divided. Lengths are in screen pixels, zooms say how many of them an image pixel covers. */
export interface Frame {
  readonly width: number;
  readonly height: number;
  readonly worldZoom: number;
  /** Hearts, coins and dialogs have their own size, otherwise text would not fit on a narrow phone. */
  readonly overlayZoom: number;
  /** The inventory is as large as the touch buttons, so that a thumb hits every place. */
  readonly menuZoom: number;
  /** Strip at the bottom that the browser covers with its own bar. */
  readonly coveredBottom: number;
  /** Height of the touch buttons at the bottom, 0 when they are at the sides. */
  readonly buttonsBottom: number;
  readonly insets: Insets;
}

/** Edges the overlay keeps clear of, such as the camera of a phone. */
export interface Insets {
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly left: number;
}

interface Size {
  readonly width: number;
  readonly height: number;
}

const NO_INSETS: Insets = { top: 0, right: 0, bottom: 0, left: 0 };
/** At least this much of the world is visible along the short side: 11 tiles. */
const MIN_VISIBLE = 176;

export const DEFAULT_FRAME: Frame = {
  ...SCREEN,
  worldZoom: 1,
  overlayZoom: 1,
  menuZoom: 1,
  coveredBottom: 0,
  buttonsBottom: 0,
  insets: NO_INSETS,
};

/** What a menu may use, in its own pixels. Nothing hides behind the camera of a phone or the bar of the browser. */
export function menuArea({ width, height, menuZoom, insets, coveredBottom }: Frame): Area {
  const [x, y] = [Math.ceil(insets.left / menuZoom), Math.ceil(insets.top / menuZoom)];
  return {
    x,
    y,
    width: Math.floor((width - insets.right) / menuZoom) - x,
    height: Math.floor((height - Math.max(insets.bottom, coveredBottom)) / menuZoom) - y,
  };
}

/** With a keyboard: always the same section of the world, as large as whole steps allow. */
export function fixedFrame({ width, height }: Size): Frame {
  const zoom = Math.max(1, Math.floor(Math.min(width / SCREEN.width, height / SCREEN.height)));
  return {
    ...DEFAULT_FRAME,
    width: SCREEN.width * zoom,
    height: SCREEN.height * zoom,
    worldZoom: zoom,
    overlayZoom: zoom,
    menuZoom: zoom,
  };
}

/** Smallest picture of the main menu, in its own pixels. */
const MENU = { width: 300, height: 256 };

/** The main menu with a keyboard: nothing of the window stays empty. */
export function menuFrame({ width, height }: Size): Frame {
  const zoom = Math.max(1, Math.floor(Math.min(width / MENU.width, height / MENU.height)));
  return { ...DEFAULT_FRAME, width, height, worldZoom: zoom, overlayZoom: zoom, menuZoom: zoom };
}

/**
 * On a touch screen: the world fills everything. `smallest` is the smallest scene of the place,
 * the zoom is large enough that nothing beside it becomes visible. A room of a dungeon is as large
 * as `SCREEN` and sets the zoom everywhere, so the world looks equally close outdoors.
 */
export function fullFrame(
  { width, height }: Size,
  smallest: Size,
  covered: { readonly bottom: number; readonly buttonsBottom: number; readonly buttonsSide: number; readonly buttonZoom: number },
  insets: Insets,
): Frame {
  const comfortable = Math.floor(Math.min(width, height) / MIN_VISIBLE);
  const filling = Math.ceil(
    Math.max(
      width / Math.min(smallest.width, SCREEN.width),
      height / Math.min(smallest.height, SCREEN.height),
    ),
  );
  const free = width - 2 * covered.buttonsSide - insets.left - insets.right;
  const overlay = Math.floor(Math.min(free / (PANEL.width + 4), height / SCREEN.height));
  return {
    width,
    height,
    worldZoom: Math.max(1, comfortable, filling),
    overlayZoom: Math.max(1, overlay),
    menuZoom: covered.buttonZoom,
    coveredBottom: covered.bottom,
    buttonsBottom: covered.buttonsBottom,
    insets,
  };
}
