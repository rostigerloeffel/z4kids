import { TOUCH_IMAGES } from '../../content/tilesets/z4kids';
import type { Point } from '../../core/place';
import type { Gear, PlayerCommand } from '../../core/state';
import { movementFor, NO_MOVEMENT } from './pad';
import './touch.css';

/** Position in pixels of the picture. */
export interface Tap extends Point {
  readonly isFinger: boolean;
}

/** Set on the page while the buttons are visible, see touch.css. */
const TOUCH_CLASS = 'touch';
/** Set while the inventory is open and the buttons make room for it. */
const MENU_CLASS = 'menu';
/** Set while a dialog is open, its panel may lie where the sound button is. */
const TALK_CLASS = 'talking';
/** Set while a gamepad is in use and the buttons are not needed. */
const PAD_CLASS = 'gamepad';
/** Share of the pad in the middle that does nothing. */
const DEAD_ZONE = 0.12;

/**
 * Buttons on the screen for phones and tablets: a pad on the left, weapon, item and bag on the right. They lie above the world.
 * They appear on devices operated by finger and on the first touch, and vanish on a key press.
 */
export class TouchInput {
  private readonly pad = button('pad', 'Laufen', TOUCH_IMAGES.pad);
  private readonly sound = button('sound', 'Ton', TOUCH_IMAGES.sound);
  private readonly weapon = button('weapon', 'Waffe und reden', TOUCH_IMAGES.weapons.sword);
  private readonly item = button('item', 'Gegenstand', TOUCH_IMAGES.items.bow);
  private readonly bag = button('bag', 'Rucksack', TOUCH_IMAGES.bag);
  private readonly swap = button('swap', 'Tauschen', TOUCH_IMAGES.swaps.bow);
  private readonly listeners = new AbortController();
  private movement = NO_MOVEMENT;
  /** Remembered until a simulation step uses it up. */
  private pendingUse?: PlayerCommand['use'];
  private pendingTap?: Tap | undefined;
  private pendingMenu = false;
  private pendingSwap = false;
  private pendingMute = false;
  private isMuted = false;
  private shownGear?: Gear;

  constructor(picture: HTMLCanvasElement) {
    const { signal } = this.listeners;
    const elements = [this.pad, this.sound, this.weapon, this.item, this.bag, this.swap];
    document.body.append(...elements);
    signal.addEventListener('abort', () => {
      elements.forEach((element) => {
        element.remove();
      });
      this.show(false);
      this.showMenu(false);
      this.showTalk(false);
    });

    this.listenToPad();
    this.onPress(this.weapon, () => (this.pendingUse = 'weapon'));
    this.onPress(this.item, () => (this.pendingUse = 'item'));
    this.onPress(this.bag, () => (this.pendingMenu = true));
    this.onPress(this.swap, () => (this.pendingSwap = true));
    this.onPress(this.sound, () => (this.pendingMute = !this.pendingMute));
    picture.addEventListener(
      'pointerdown',
      ({ pointerType, offsetX, offsetY }) => {
        const scale = picture.width / picture.clientWidth;
        this.pendingTap = { x: offsetX * scale, y: offsetY * scale, isFinger: pointerType === 'touch' };
      },
      { signal },
    );

    for (const element of [...elements, picture]) {
      // Keeps the browser from selecting, magnifying or opening a menu on a long press.
      element.addEventListener('touchstart', preventDefault, { signal, passive: false });
      element.addEventListener('contextmenu', preventDefault, { signal });
    }

    this.show(window.matchMedia('(pointer: coarse)').matches);
    window.addEventListener(
      'pointerdown',
      ({ pointerType }) => {
        if (pointerType === 'touch') this.show(true);
      },
      { signal },
    );
    window.addEventListener(
      'keydown',
      () => {
        this.show(false);
      },
      { signal },
    );
    // The browser does not always report a finger that is lifted while the page is hidden.
    window.addEventListener('blur', this.release, { signal });
    document.addEventListener('visibilitychange', this.release, { signal });
  }

  /** With a gamepad only the buttons go, the picture goes on filling the screen. */
  showButtons(areShown: boolean): void {
    if (document.documentElement.classList.contains(PAD_CLASS) !== areShown) return;
    document.documentElement.classList.toggle(PAD_CLASS, !areShown);
    if (!areShown) this.release();
  }

  /** True while the page is laid out for fingers. */
  get isVisible(): boolean {
    return document.documentElement.classList.contains(TOUCH_CLASS);
  }

  /** Returns a press exactly once. */
  takeUse(): PlayerCommand['use'] {
    const use = this.pendingUse;
    this.pendingUse = undefined;
    return use;
  }

  /** A tap or click on the picture itself. */
  takeTap(): Tap | undefined {
    const tap = this.pendingTap;
    this.pendingTap = undefined;
    return tap;
  }

  /** True exactly once per press. */
  takeMenu(): boolean {
    const menu = this.pendingMenu;
    this.pendingMenu = false;
    return menu;
  }

  /** True exactly once per press. */
  takeSwap(): boolean {
    const swap = this.pendingSwap;
    this.pendingSwap = false;
    return swap;
  }

  /** True if the sound should be toggled. */
  takeMute(): boolean {
    const mute = this.pendingMute;
    this.pendingMute = false;
    return mute;
  }

  readCommand(): PlayerCommand {
    return this.movement;
  }

  showTalk(isTalking: boolean): void {
    document.documentElement.classList.toggle(TALK_CLASS, isTalking);
  }

  /** The buttons for items appear as soon as they do something, and shows what that is. */
  showGear(gear: Gear): void {
    if (gear === this.shownGear) return;
    this.shownGear = gear;
    const { weapon, item, previousItem } = gear;
    setImage(this.weapon, TOUCH_IMAGES.weapons[weapon]);
    this.item.hidden = item === undefined;
    this.swap.hidden = previousItem === undefined;
    if (item) setImage(this.item, TOUCH_IMAGES.items[item]);
    if (previousItem) setImage(this.swap, TOUCH_IMAGES.swaps[previousItem]);
  }

  /** The buttons vanish while the inventory is open. */
  showMenu(isOpen: boolean): void {
    if (document.documentElement.classList.toggle(MENU_CLASS, isOpen)) this.release();
  }

  showMuted(isMuted: boolean): void {
    if (isMuted === this.isMuted) return;
    this.isMuted = isMuted;
    setImage(this.sound, isMuted ? TOUCH_IMAGES.muted : TOUCH_IMAGES.sound);
  }

  destroy(): void {
    this.listeners.abort();
  }

  private show(isVisible: boolean): void {
    document.documentElement.classList.toggle(TOUCH_CLASS, isVisible);
    if (!isVisible) this.release();
  }

  /** One surface instead of four buttons so that the thumb can slide from one direction to the next. */
  private listenToPad(): void {
    const { pad } = this;
    const { signal } = this.listeners;
    let finger: number | undefined;
    const steer = ({ clientX, clientY }: PointerEvent) => {
      const { left, top, width, height } = image(pad).getBoundingClientRect();
      this.steer(movementFor(clientX - left - width / 2, clientY - top - height / 2, width * DEAD_ZONE));
    };
    pad.addEventListener(
      'pointerdown',
      (event) => {
        finger = event.pointerId;
        pad.setPointerCapture(finger);
        steer(event);
      },
      { signal },
    );
    pad.addEventListener(
      'pointermove',
      (event) => {
        if (event.pointerId === finger) steer(event);
      },
      { signal },
    );
    // Also fires after pointerup and pointercancel.
    pad.addEventListener(
      'lostpointercapture',
      ({ pointerId }) => {
        if (pointerId !== finger) return;
        finger = undefined;
        this.release();
      },
      { signal },
    );
  }

  private readonly release = (): void => {
    this.steer(NO_MOVEMENT);
  };

  private steer(movement: PlayerCommand): void {
    this.movement = movement;
    // The pad tilts towards the thumb.
    this.pad.style.setProperty('--x', String(movement.moveX));
    this.pad.style.setProperty('--y', String(movement.moveY));
  }

  private onPress(element: HTMLElement, action: () => void): void {
    element.addEventListener('pointerdown', action, { signal: this.listeners.signal });
  }
}

function button(name: string, label: string, url: string): HTMLButtonElement {
  const element = document.createElement('button');
  element.type = 'button';
  element.tabIndex = -1;
  element.className = `touch-button touch-${name}`;
  element.setAttribute('aria-label', label);
  const picture = document.createElement('img');
  picture.alt = '';
  picture.draggable = false;
  element.append(picture);
  setImage(element, url);
  return element;
}

function image(element: HTMLElement): HTMLImageElement {
  const found = element.querySelector('img');
  if (!found) throw new Error('A touch button has no image.');
  return found;
}

function setImage(element: HTMLElement, url: string): void {
  image(element).src = url;
}

function preventDefault(event: Event): void {
  event.preventDefault();
}
