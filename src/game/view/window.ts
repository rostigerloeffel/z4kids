import type { Area, Point } from '../../core/place';
import type { Frame } from './frame';

/** Section of a scene and its place on the screen, everything in image pixels. */
export interface Window {
  /** Its corner in the world. */
  readonly x: number;
  readonly y: number;
  /** Its corner on the screen. */
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  /** How far up and down `y` can be without leaving the scene. */
  readonly least: number;
  readonly most: number;
}

/** The section of a scene around a point. A scene smaller than the screen is visible as a whole. */
export function windowOn(scene: Area, focus: Point, frame: Frame): Window {
  const { zoom, insets } = frame;
  const width = Math.ceil(frame.width / zoom);
  // Below that the browser covers the picture. It may scroll further so that nothing stays hidden.
  const height = Math.ceil((frame.height - frame.coveredBottom) / zoom);
  // The player walks in the middle of the part above the buttons.
  const above = height - frame.buttonsBottom / zoom;
  const isNarrow = scene.width < width;
  const isLow = scene.height < height;
  const most = Math.max(scene.y, scene.y + scene.height - height);
  const upper = insets.top / zoom;
  return {
    x: isNarrow ? scene.x : clamp(focus.x - width / 2, scene.x, scene.x + scene.width - width),
    y: isLow ? scene.y : clamp(focus.y - above / 2, scene.y, most),
    left: isNarrow ? Math.floor((width - scene.width) / 2) : 0,
    top: isLow ? Math.floor(clamp(upper + (above - upper - scene.height) / 2, 0, height - scene.height)) : 0,
    width: Math.min(scene.width, width),
    // Behind the bar of the browser the picture goes on.
    height: isLow ? scene.height : Math.ceil(frame.height / zoom),
    least: scene.y,
    most,
  };
}

/** On the way from one section to another. */
export function mix(from: Window, to: Window, share: number): Window {
  const between = (part: keyof Window): number => from[part] + (to[part] - from[part]) * share;
  return {
    x: between('x'),
    y: between('y'),
    left: between('left'),
    top: between('top'),
    width: between('width'),
    height: between('height'),
    least: between('least'),
    most: between('most'),
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}
