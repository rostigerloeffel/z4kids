import { TOUCH_IMAGES } from '../../content/tilesets/z4kids';
import type { StaffKind } from '../../core/place';
import type { PlayerCommand, Weapon } from '../../core/state';
import { movementFor, NO_MOVEMENT } from './pad';
import './touch.css';

/** Set on the page while the buttons are visible, see touch.css. */
const TOUCH_CLASS = 'touch';
/** Share of the pad in the middle that does nothing. */
const DEAD_ZONE = 0.12;

/**
 * Buttons on the screen for phones and tablets: a pad on the left, sword, bow and staff on the right. They lie above the world.
 * They appear on devices operated by finger and on the first touch, and vanish on a key press.
 */
export class TouchInput {
  private readonly pad = button('pad', 'Laufen', TOUCH_IMAGES.pad);
  private readonly sound = button('sound', 'Ton', TOUCH_IMAGES.sound);
  private readonly staff = button('staff', 'Zauberstab', TOUCH_IMAGES.staffs.fire);
  private readonly swap = button('swap', 'Stab tauschen', TOUCH_IMAGES.swaps.fire);
  private readonly listeners = new AbortController();
  private movement = NO_MOVEMENT;
  /** Remembered until a simulation step uses it up. */
  private pendingAttack?: Weapon;
  private pendingTap = false;
  private pendingSwap = false;
  private pendingMute = false;
  private isMuted = false;
  private shownStaffs?: string;

  constructor(picture: HTMLElement) {
    const { signal } = this.listeners;
    const sword = button('sword', 'Schwert und reden', TOUCH_IMAGES.sword);
    const bow = button('bow', 'Bogen', TOUCH_IMAGES.bow);
    const elements = [this.pad, this.sound, sword, bow, this.staff, this.swap];
    document.body.append(...elements);
    signal.addEventListener('abort', () => {
      elements.forEach((element) => {
        element.remove();
      });
      this.show(false);
    });

    this.listenToPad();
    this.onPress(sword, () => (this.pendingAttack = 'sword'));
    this.onPress(bow, () => (this.pendingAttack = 'bow'));
    this.onPress(this.staff, () => (this.pendingAttack = 'staff'));
    this.onPress(this.swap, () => (this.pendingSwap = true));
    this.onPress(this.sound, () => (this.pendingMute = !this.pendingMute));
    picture.addEventListener(
      'pointerdown',
      ({ pointerType }) => {
        if (pointerType === 'touch') this.pendingTap = true;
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

  get isVisible(): boolean {
    return document.documentElement.classList.contains(TOUCH_CLASS);
  }

  /** Returns a press exactly once. */
  takeAttack(): Weapon | undefined {
    const attack = this.pendingAttack;
    this.pendingAttack = undefined;
    return attack;
  }

  /** True after a tap on the picture itself. */
  takeTap(): boolean {
    const tap = this.pendingTap;
    this.pendingTap = false;
    return tap;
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

  /** The buttons appear with the first staff, and with the second one that for swapping. */
  showStaffs(staff: StaffKind | undefined, next: StaffKind | undefined): void {
    const shown = `${staff ?? ''} ${next ?? ''}`;
    if (shown === this.shownStaffs) return;
    this.shownStaffs = shown;
    this.staff.hidden = staff === undefined;
    this.swap.hidden = next === undefined;
    if (staff) setImage(this.staff, TOUCH_IMAGES.staffs[staff]);
    if (next) setImage(this.swap, TOUCH_IMAGES.swaps[next]);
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
