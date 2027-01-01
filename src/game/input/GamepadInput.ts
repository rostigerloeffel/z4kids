import type { Direction } from '../../core/place';
import type { PlayerCommand } from '../../core/state';
import { movementFor, NO_MOVEMENT } from './pad';

/** The part of the `Gamepad` of the browser that counts here. */
export interface Pad {
  readonly index: number;
  readonly axes: readonly number[];
  readonly buttons: readonly { readonly pressed: boolean }[];
}

type Press = 'weapon' | 'item' | 'swap' | 'menu' | 'back' | 'mute' | Direction;

/**
 * Places in the standard layout of the browser. They stand for where a button is, not for what is written on it:
 * the lower button is A on one gamepad, a cross or B on another.
 */
const BUTTONS: readonly (readonly [number, Press])[] = [
  [0, 'weapon'],
  [1, 'back'],
  [2, 'item'],
  [3, 'swap'],
  [8, 'mute'],
  [9, 'menu'],
  [12, 'up'],
  [13, 'down'],
  [14, 'left'],
  [15, 'right'],
];

/** Worn sticks do not rest exactly in the middle. */
const STICK_REST = 0.3;
/** In menus the stick has to be pushed clearly and then let go before the next step. */
const STICK_STEP = 0.6;

interface Known {
  readonly held: ReadonlySet<Press>;
  /** False until the stick has been in the middle once. Some devices that are no gamepads report one that never is. */
  readonly hasRested: boolean;
  readonly canStep: boolean;
}

/** Every connected gamepad steers the hero. Lives as long as the game, so a button held during a change of scene counts once. */
export class GamepadInput {
  private readonly readPads: () => readonly (Pad | null)[];
  private known: ReadonlyMap<number, Known> = new Map();
  /** Remembered until somebody uses them up. */
  private readonly pending = new Set<Press>();
  private pendingStep?: Direction | undefined;
  private movement: PlayerCommand = NO_MOVEMENT;
  private isInUse = false;
  private isPressed = false;

  constructor(readPads: () => readonly (Pad | null)[] = connectedPads) {
    this.readPads = readPads;
  }

  /** True from the first press until another device is used or the gamepad is gone. */
  get isActive(): boolean {
    return this.isInUse;
  }

  /** True if a button went down since the last picture. */
  get hasPress(): boolean {
    return this.isPressed;
  }

  /** Call it once per picture: the browser does not report presses on its own. */
  poll(): void {
    this.isPressed = false;
    const pads = this.readPads().filter((pad) => pad !== null);
    const known = new Map<number, Known>();
    let movement: PlayerCommand = NO_MOVEMENT;
    for (const pad of pads) {
      const before = this.known.get(pad.index);
      const now = this.follow(pad, before);
      known.set(pad.index, now);
      if (isStill(movement)) movement = steering(pad, now);
    }
    if (!isStill(movement)) this.isInUse = true;
    if (pads.length === 0) this.isInUse = false;
    this.movement = movement;
    this.known = known;
  }

  /** Another device has taken over. */
  rest(): void {
    this.isInUse = false;
  }

  /** Forgets every press, for a new scene. */
  forget(): void {
    this.pending.clear();
    this.pendingStep = undefined;
  }

  /** Returns a press exactly once. */
  takeUse(): PlayerCommand['use'] {
    const isWeapon = this.take('weapon');
    const isItem = this.take('item');
    return isWeapon ? 'weapon' : isItem ? 'item' : undefined;
  }

  /** One step of the cursor per press. */
  takeStep(): Direction | undefined {
    const step = this.pendingStep;
    this.pendingStep = undefined;
    return step;
  }

  /** True exactly once per press. */
  take(press: 'swap' | 'menu' | 'back' | 'mute' | 'weapon' | 'item'): boolean {
    return this.pending.delete(press);
  }

  readCommand(): PlayerCommand {
    return this.movement;
  }

  private follow(pad: Pad, before: Known | undefined): Known {
    const held = new Set(BUTTONS.filter(([index]) => pad.buttons[index]?.pressed).map(([, press]) => press));
    const { x, y } = stickOf(pad);
    const distance = Math.hypot(x, y);
    const isResting = distance < STICK_REST;
    const hasRested = isResting || before?.hasRested === true;
    // Browsers hide a gamepad until its first press. That one only wakes it, so that no game starts by accident.
    if (!before) {
      if (held.size > 0) this.isInUse = true;
      return { held, hasRested, canStep: isResting };
    }
    for (const press of held) {
      if (!before.held.has(press)) this.press(press);
    }
    const isStep = before.canStep && distance >= STICK_STEP;
    if (isStep) this.press(Math.abs(x) > Math.abs(y) ? (x > 0 ? 'right' : 'left') : y > 0 ? 'down' : 'up');
    return { held, hasRested, canStep: isResting || (before.canStep && !isStep) };
  }

  private press(press: Press): void {
    this.isInUse = true;
    this.isPressed = true;
    if (isDirection(press)) this.pendingStep = press;
    else this.pending.add(press);
  }
}

function steering(pad: Pad, { held, hasRested }: Known): PlayerCommand {
  const cross = {
    moveX: Number(held.has('right')) - Number(held.has('left')),
    moveY: Number(held.has('down')) - Number(held.has('up')),
  };
  if (!isStill(cross) || !hasRested) return cross;
  const { x, y } = stickOf(pad);
  return movementFor(x, y, STICK_REST);
}

function stickOf({ axes: [x = 0, y = 0] }: Pad): { readonly x: number; readonly y: number } {
  return { x, y };
}

function isStill({ moveX, moveY }: PlayerCommand): boolean {
  return moveX === 0 && moveY === 0;
}

function isDirection(press: Press): press is Direction {
  return press === 'up' || press === 'down' || press === 'left' || press === 'right';
}

/** Nothing where the browser knows no gamepads or the surrounding page forbids them. */
function connectedPads(): readonly (Pad | null)[] {
  if (!('getGamepads' in navigator)) return [];
  try {
    return navigator.getGamepads();
  } catch {
    return [];
  }
}
