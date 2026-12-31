import { SCREEN } from '../../content/balancing';

/** From this density on single screen pixels are too small to notice uneven image pixels. */
const DENSE = 2;
/** Below this share of the possible size, a dense screen gives up whole steps. */
const MIN_FILL = 0.85;

/**
 * Size of an image pixel in CSS pixels so that the picture fits into the area. Every image pixel
 * covers a whole number of screen pixels. Phones with few steps would waste a third of the
 * screen that way, they fill the area instead.
 */
export function fitZoom(width: number, height: number, density: number): number {
  const largest = Math.min(width / SCREEN.width, height / SCREEN.height) * density;
  const whole = Math.floor(largest);
  const isWasteful = whole < 1 || (density >= DENSE && whole / largest < MIN_FILL);
  return (isWasteful ? largest : whole) / density;
}
