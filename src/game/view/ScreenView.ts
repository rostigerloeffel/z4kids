import type Phaser from 'phaser';
import { DEFAULT_FRAME, fixedFrame, menuFrame, type Frame } from './frame';

/** So many image pixels fit along the short side of a touch screen: buttons large enough for thumbs, 9 tiles of the world. */
const SHORT_SIDE = 144;
/** In CSS pixels, otherwise everything on a tablet would be huge. */
const PIXEL_MAX = 4;
/** Sizes in touch.css in image pixels: height of the row, width of a column. */
const BUTTON_ROW = 64;
const BUTTON_COLUMN = 56;

interface Size {
  readonly width: number;
  readonly height: number;
}

/** Fits the canvas to the window. The canvas has exactly as many pixels as the screen. */
export class ScreenView {
  private readonly scale: Phaser.Scale.ScaleManager;
  private readonly area: HTMLElement;
  private readonly listeners = new AbortController();
  private readonly observer: ResizeObserver;
  private shown?: string;
  private frame = DEFAULT_FRAME;

  constructor(scene: Phaser.Scene) {
    this.scale = scene.scale;
    const area = scene.game.canvas.parentElement;
    if (!area) throw new Error('The canvas is not part of the page.');
    this.area = area;
    // Measuring is slow, so it only happens after a change.
    const invalidate = () => {
      this.shown = undefined;
    };
    this.observer = new ResizeObserver(invalidate);
    this.observer.observe(area);
    this.observer.observe(document.body);
    window.addEventListener('resize', invalidate, { signal: this.listeners.signal });
  }

  /** `hasButtons`: the touch buttons cover a part. Returns the same object until something changes. */
  render(isFull: boolean, hasButtons: boolean): Frame {
    return this.fit(`game ${String(isFull)} ${String(hasButtons)}`, hasButtons, isFull ? undefined : fixedFrame);
  }

  /** The same without a world, for the main menu. */
  renderMenu(isFull: boolean): Frame {
    return this.fit(`menu ${String(isFull)}`, true, isFull ? undefined : menuFrame);
  }

  destroy(): void {
    this.listeners.abort();
    this.observer.disconnect();
  }

  /** Without `divide` the picture fills the screen and leaves room for the touch buttons. */
  private fit(key: string, hasButtons: boolean, divide?: (size: Size) => Frame): Frame {
    if (key === this.shown) return this.frame;
    this.shown = key;
    const density = window.devicePixelRatio;
    const pixel = this.touchPixel(density);
    document.documentElement.style.setProperty('--pixel', `${String(pixel / density)}px`);

    const { width, height } = this.area.getBoundingClientRect();
    const size = { width: Math.round(width * density), height: Math.round(height * density) };
    // Hidden pages have no size.
    if (size.width === 0 || size.height === 0) return this.frame;
    this.frame = divide?.(size) ?? this.full(size, density, pixel, hasButtons);
    this.scale.resize(this.frame.width, this.frame.height);
    this.scale.setZoom(1 / density);
    return this.frame;
  }

  /** On a touch screen the picture fills everything. */
  private full(size: Size, density: number, zoom: number, hasButtons: boolean): Frame {
    // The body ends where the browser starts, the area continues behind it.
    const body = document.body.getBoundingClientRect();
    const style = getComputedStyle(document.body);
    const inset = (side: string) => Math.round(parseFloat(style.getPropertyValue(`padding-${side}`)) * density);
    const insets = { top: inset('top'), right: inset('right'), bottom: inset('bottom'), left: inset('left') };
    const isPortrait = size.height > size.width;
    return {
      ...size,
      zoom,
      coveredBottom: Math.max(0, size.height - Math.round(body.bottom * density)),
      buttonsBottom: hasButtons && isPortrait ? BUTTON_ROW * zoom + insets.bottom : 0,
      buttonsSide: !hasButtons || isPortrait ? 0 : BUTTON_COLUMN,
      insets,
    };
  }

  /** Screen pixels per image pixel, for the buttons and for everything else. */
  private touchPixel(density: number): number {
    const shortSide = Math.min(window.innerWidth, window.innerHeight);
    return Math.max(1, Math.floor(Math.min(PIXEL_MAX, shortSide / SHORT_SIDE) * density));
  }
}
