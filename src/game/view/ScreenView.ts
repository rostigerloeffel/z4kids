import type Phaser from 'phaser';
import type { Place } from '../../core/place';
import { DEFAULT_FRAME, fixedFrame, fullFrame, menuFrame, type Frame } from './frame';

/** Buttons follow the short side of the screen: large enough for thumbs, never in the way. */
const BUTTON_SHORT_SIDE = 120;
const BUTTON_MAX = 4;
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
  private readonly places: Readonly<Partial<Record<string, Place>>>;
  private readonly listeners = new AbortController();
  private readonly observer: ResizeObserver;
  private shown?: string;
  private frame = DEFAULT_FRAME;

  constructor(scene: Phaser.Scene, places: Readonly<Partial<Record<string, Place>>>) {
    this.scale = scene.scale;
    this.places = places;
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

  /** Returns the same object until something changes. */
  render(place: string, isTouch: boolean): Frame {
    return this.fit(`${place} ${String(isTouch)}`, (size, density, pixel) =>
      isTouch ? this.full(size, place, density, pixel) : fixedFrame(size),
    );
  }

  /** The same without a world, for the main menu. */
  renderMenu(isTouch: boolean): Frame {
    return this.fit(`menu ${String(isTouch)}`, (size, density, pixel) =>
      isTouch ? this.full(size, '', density, pixel) : menuFrame(size),
    );
  }

  destroy(): void {
    this.listeners.abort();
    this.observer.disconnect();
  }

  private fit(key: string, divide: (size: Size, density: number, pixel: number) => Frame): Frame {
    if (key === this.shown) return this.frame;
    this.shown = key;
    const density = window.devicePixelRatio;
    const pixel = this.buttonPixel(density);
    document.documentElement.style.setProperty('--pixel', `${String(pixel / density)}px`);

    const { width, height } = this.area.getBoundingClientRect();
    const size = { width: Math.round(width * density), height: Math.round(height * density) };
    // Hidden pages have no size.
    if (size.width === 0 || size.height === 0) return this.frame;
    this.frame = divide(size, density, pixel);
    this.scale.resize(this.frame.width, this.frame.height);
    this.scale.setZoom(1 / density);
    return this.frame;
  }

  private full(size: Size, place: string, density: number, pixel: number): Frame {
    const scenes = this.places[place]?.scenes ?? [];
    const smallest = {
      width: Math.min(...scenes.map((scene) => scene.width)),
      height: Math.min(...scenes.map((scene) => scene.height)),
    };
    // The body ends where the browser starts, the area continues behind it.
    const body = document.body.getBoundingClientRect();
    const style = getComputedStyle(document.body);
    const inset = (side: string) => Math.round(parseFloat(style.getPropertyValue(`padding-${side}`)) * density);
    const insets = { top: inset('top'), right: inset('right'), bottom: inset('bottom'), left: inset('left') };
    const isPortrait = size.height > size.width;
    return fullFrame(
      size,
      smallest,
      {
        bottom: Math.max(0, size.height - Math.round(body.bottom * density)),
        buttonsBottom: isPortrait ? BUTTON_ROW * pixel + insets.bottom : 0,
        buttonsSide: isPortrait ? 0 : BUTTON_COLUMN * pixel,
        buttonZoom: pixel,
      },
      insets,
    );
  }

  /** Screen pixels per image pixel of a button. */
  private buttonPixel(density: number): number {
    const shortSide = Math.min(window.innerWidth, window.innerHeight);
    return Math.max(1, Math.floor(Math.min(BUTTON_MAX, shortSide / BUTTON_SHORT_SIDE) * density));
  }
}
