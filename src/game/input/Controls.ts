import type Phaser from 'phaser';
import type { Direction, Point } from '../../core/place';
import type { Gear, PlayerCommand } from '../../core/state';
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
  takeUse(isTalking: boolean): PlayerCommand['use'] {
    const tapped = this.touch.takeTap()?.isFinger && isTalking ? 'weapon' : undefined;
    const touched = this.touch.takeUse() ?? tapped;
    return this.keyboard.takeUse() ?? touched;
  }

  /** True if the inventory should be opened or closed. */
  takeMenu(): boolean {
    const touched = this.touch.takeMenu();
    return this.keyboard.takeMenu() || touched;
  }

  /** What happened in the open inventory since the last picture. */
  takeChoice(): { readonly step?: Direction | undefined; readonly isConfirmed: boolean; readonly tap?: Point | undefined } {
    this.touch.takeUse();
    return { step: this.keyboard.takeStep(), isConfirmed: this.keyboard.takeUse() === 'weapon', tap: this.touch.takeTap() };
  }

  /** Forgets every press, so that nothing from the game reaches the inventory or the other way round. */
  forget(): void {
    this.takeChoice();
    this.takeSwap();
  }

  /** True if the previous item is wanted. */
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

  showGear(gear: Gear): void {
    this.touch.showGear(gear);
  }

  showMenu(isOpen: boolean): void {
    this.touch.showMenu(isOpen);
  }

  showTalk(isTalking: boolean): void {
    this.touch.showTalk(isTalking);
  }

  showMuted(isMuted: boolean): void {
    this.touch.showMuted(isMuted);
  }
}
