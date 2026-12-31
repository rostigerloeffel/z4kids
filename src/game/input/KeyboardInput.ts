import type Phaser from 'phaser';
import type { PlayerCommand, Weapon } from '../../core/state';

type MoveKeys = Record<'up' | 'down' | 'left' | 'right', Phaser.Input.Keyboard.Key>;

/** Turns keys into commands: WASD or arrows walk, space strikes or talks, X shoots, C casts, V swaps the staff, M toggles the sound. */
export class KeyboardInput {
  private readonly keySets: readonly MoveKeys[];
  /** Remembered until a simulation step uses it up. */
  private pendingAttack?: Weapon;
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
      this.pendingAttack = 'sword';
    });
    keyboard.addKey('X').on('down', () => {
      this.pendingAttack = 'bow';
    });
    keyboard.addKey('C').on('down', () => {
      this.pendingAttack = 'staff';
    });
    keyboard.addKey('V').on('down', () => {
      this.pendingSwap = true;
    });
    keyboard.addKey('M').on('down', () => {
      this.pendingMute = !this.pendingMute;
    });
  }

  /** Returns a key press exactly once. */
  takeAttack(): Weapon | undefined {
    const attack = this.pendingAttack;
    this.pendingAttack = undefined;
    return attack;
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
