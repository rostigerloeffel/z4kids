import { SCREEN } from '../../content/balancing';
import type { Area } from '../../core/place';

/**
 * How the picture is divided. Lengths are in screen pixels. There is a single zoom for world, overlay, menus and
 * touch buttons, so an image pixel has the same size everywhere.
 */
export interface Frame {
  readonly width: number;
  readonly height: number;
  /** So many screen pixels does an image pixel cover in each direction. */
  readonly zoom: number;
  /** Strip at the bottom that the browser covers with its own bar. */
  readonly coveredBottom: number;
  /** Height of the touch buttons at the bottom, 0 when they are at the sides. */
  readonly buttonsBottom: number;
  /** Width of the columns with touch buttons at both sides in image pixels, 0 when they are at the bottom. */
  readonly buttonsSide: number;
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

export const DEFAULT_FRAME: Frame = {
  ...SCREEN,
  zoom: 1,
  coveredBottom: 0,
  buttonsBottom: 0,
  buttonsSide: 0,
  insets: NO_INSETS,
};

/** What a menu may use, in its own pixels. Nothing hides behind the camera of a phone or the bar of the browser. */
export function menuArea({ width, height, zoom, insets, coveredBottom }: Frame): Area {
  const [x, y] = [Math.ceil(insets.left / zoom), Math.ceil(insets.top / zoom)];
  return {
    x,
    y,
    width: Math.floor((width - insets.right) / zoom) - x,
    height: Math.floor((height - Math.max(insets.bottom, coveredBottom)) / zoom) - y,
  };
}

/** With a keyboard: always the same section of the world, as large as whole steps allow. */
export function fixedFrame(size: Size): Frame {
  const zoom = zoomFor(size);
  return { ...DEFAULT_FRAME, width: SCREEN.width * zoom, height: SCREEN.height * zoom, zoom };
}

/** The main menu with a keyboard: as large as the game itself, but nothing of the window stays empty. */
export function menuFrame({ width, height }: Size): Frame {
  return { ...DEFAULT_FRAME, width, height, zoom: zoomFor({ width, height }) };
}

function zoomFor({ width, height }: Size): number {
  return Math.max(1, Math.floor(Math.min(width / SCREEN.width, height / SCREEN.height)));
}
