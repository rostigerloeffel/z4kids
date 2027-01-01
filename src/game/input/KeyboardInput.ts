import type Phaser from 'phaser';
import type { Direction } from '../../core/place';
import type { PlayerCommand } from '../../core/state';

type MoveKeys = Record<'up' | 'down' | 'left' | 'right', Phaser.Input.Keyboard.Key>;

/** Turns keys into commands: WASD or arrows walk, space uses the weapon or talks, X uses the item, V swaps it, enter or escape opens the inventory, M toggles the sound. */
export class KeyboardInput {
  private readonly keySets: readonly MoveKeys[];
  /** Remembered until a simulation step uses it up. */
  private pendingUse?: PlayerCommand['use'];
  private pendingStep?: Direction | undefined;
  private pendingMenu = false;
  private pendingEscape = false;
  private pendingSwap = false;
  private pendingMute = false;

  constructor(scene: Phaser.Scene) {
    const keyboard = scene.input.keyboard;
    if (!keyboard) {
      throw new Error('Keyboard input is disabled in the game config.');
    }
    this.keySets = [
      keyboard.addKeys({ up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT' }) as MoveKeys,
      keyboard.addKeys({ up: 'W', down: 'S', left: 'A', right: 'D' }) as MoveKeys,
    ];
    keyboard.addKey('SPACE').on('down', () => {
      this.pendingUse = 'weapon';
    });
    keyboard.addKey('X').on('down', () => {
      this.pendingUse = 'item';
    });
    keyboard.addKey('ENTER').on('down', () => {
      this.pendingMenu = true;
    });
    keyboard.addKey('ESC').on('down', () => {
      this.pendingEscape = true;
    });
    for (const keys of this.keySets) {
      for (const direction of ['up', 'down', 'left', 'right'] as const) {
        keys[direction].on('down', () => {
          this.pendingStep = direction;
        });
      }
    }
    keyboard.addKey('V').on('down', () => {
      this.pendingSwap = true;
    });
    keyboard.addKey('M').on('down', () => {
      this.pendingMute = !this.pendingMute;
    });
  }

  /** Returns a key press exactly once. */
  takeUse(): PlayerCommand['use'] {
    const use = this.pendingUse;
    this.pendingUse = undefined;
    return use;
  }

  /** One step of the cursor per key press. */
  takeStep(): Direction | undefined {
    const step = this.pendingStep;
    this.pendingStep = undefined;
    return step;
  }

  /** True exactly once per key press. */
  takeMenu(): boolean {
    const menu = this.pendingMenu;
    this.pendingMenu = false;
    return menu;
  }

  /** True exactly once per key press. */
  takeEscape(): boolean {
    const escape = this.pendingEscape;
    this.pendingEscape = false;
    return escape;
  }

  /** True exactly once per key press. */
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
    return {
      moveX: this.pressed('right') - this.pressed('left'),
      moveY: this.pressed('down') - this.pressed('up'),
    };
  }

  private pressed(key: keyof MoveKeys): number {
    return Number(this.keySets.some((keys) => keys[key].isDown));
  }
}
