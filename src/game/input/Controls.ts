import type Phaser from 'phaser';
import type { StaffKind } from '../../core/place';
import type { PlayerCommand, Weapon } from '../../core/state';
import { KeyboardInput } from './KeyboardInput';
import { TouchInput } from './TouchInput';

/** Keyboard and touch buttons together. Both work at any time. */
export class Controls {
  private readonly keyboard: KeyboardInput;
  private readonly touch: TouchInput;

  constructor(scene: Phaser.Scene) {
    this.keyboard = new KeyboardInput(scene);
    this.touch = new TouchInput(scene.game.canvas);
    scene.events.once('shutdown', () => {
      this.touch.destroy();
    });
  }

  /** Decides which buttons the hints in the picture show. */
  get isTouch(): boolean {
    return this.touch.isVisible;
  }

  /** Returns a press exactly once. While someone is talking, a tap anywhere continues. */
  takeAttack(isTalking: boolean): Weapon | undefined {
    const tapped = this.touch.takeTap() && isTalking ? 'sword' : undefined;
    const touched = this.touch.takeAttack() ?? tapped;
    return this.keyboard.takeAttack() ?? touched;
  }

  /** True if the next staff is wanted. */
  takeSwap(): boolean {
    const touched = this.touch.takeSwap();
    return this.keyboard.takeSwap() || touched;
  }

  /** True if the sound should be toggled. */
  takeMute(): boolean {
    const touched = this.touch.takeMute();
    return this.keyboard.takeMute() !== touched;
  }

  readCommand(): PlayerCommand {
    const keys = this.keyboard.readCommand();
    return keys.moveX === 0 && keys.moveY === 0 ? this.touch.readCommand() : keys;
  }

  showStaffs(staff: StaffKind | undefined, next: StaffKind | undefined): void {
    this.touch.showStaffs(staff, next);
  }

  showMuted(isMuted: boolean): void {
    this.touch.showMuted(isMuted);
  }
}
