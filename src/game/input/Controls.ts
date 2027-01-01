import type Phaser from 'phaser';
import type { Direction, Point } from '../../core/place';
import type { Gear, PlayerCommand } from '../../core/state';
import type { Device } from './device';
import type { GamepadInput } from './GamepadInput';
import { KeyboardInput } from './KeyboardInput';
import { NO_MOVEMENT } from './pad';
import { TouchInput } from './TouchInput';

/** Keyboard, gamepad and touch buttons together. All of them work at any time. */
export class Controls {
  private readonly keyboard: KeyboardInput;
  private readonly gamepad: GamepadInput;
  private readonly touch: TouchInput;

  constructor(scene: Phaser.Scene, gamepad: GamepadInput) {
    this.gamepad = gamepad;
    gamepad.forget();
    this.keyboard = new KeyboardInput(scene);
    this.touch = new TouchInput(scene.game.canvas);
    const listeners = new AbortController();
    const { signal } = listeners;
    window.addEventListener(
      'keydown',
      () => {
        gamepad.rest();
      },
      { signal },
    );
    window.addEventListener(
      'pointerdown',
      ({ pointerType }) => {
        if (pointerType === 'touch') gamepad.rest();
      },
      { signal },
    );
    scene.events.once('shutdown', () => {
      listeners.abort();
      this.touch.destroy();
    });
  }

  /** Call it at the start of every picture. */
  update(): void {
    this.gamepad.poll();
    this.touch.showButtons(!this.gamepad.isActive);
  }

  /** Decides which buttons the hints in the picture show. */
  get device(): Device {
    if (this.gamepad.isActive) return 'gamepad';
    return this.touch.isVisible ? 'touch' : 'keyboard';
  }

  /** On a phone or tablet the picture fills the screen, with a gamepad as well. */
  get isFullScreen(): boolean {
    return this.touch.isVisible;
  }

  /** True if a button of the gamepad went down since the last picture. */
  get hasPadPress(): boolean {
    return this.gamepad.hasPress;
  }

  /** Returns a press exactly once. While someone is talking, a tap anywhere continues. */
  takeUse(isTalking: boolean): PlayerCommand['use'] {
    const tapped = this.touch.takeTap()?.isFinger && isTalking ? 'weapon' : undefined;
    const touched = this.touch.takeUse() ?? tapped;
    const pressed = this.gamepad.takeUse();
    return this.keyboard.takeUse() ?? pressed ?? touched;
  }

  /** True if the inventory should be opened or closed. */
  takeMenu(): boolean {
    const touched = this.touch.takeMenu();
    const pressed = this.gamepad.take('menu');
    return this.keyboard.takeMenu() || pressed || touched;
  }

  /** True if a menu should be left. Only the gamepad has a button of its own for that. */
  takeBack(): boolean {
    return this.gamepad.take('back');
  }

  /** True if escape went down. It opens and closes the inventory, but never confirms anything. */
  takeEscape(): boolean {
    return this.keyboard.takeEscape();
  }

  /** What happened in the open inventory since the last picture. */
  takeChoice(): { readonly step?: Direction | undefined; readonly isConfirmed: boolean; readonly tap?: Point | undefined } {
    this.touch.takeUse();
    const step = this.gamepad.takeStep();
    const isPressed = this.gamepad.takeUse() === 'weapon';
    return { step: this.keyboard.takeStep() ?? step, isConfirmed: this.keyboard.takeUse() === 'weapon' || isPressed, tap: this.touch.takeTap() };
  }

  /** Forgets every press, so that nothing from the game reaches the inventory or the other way round. */
  forget(): void {
    this.takeChoice();
    this.takeSwap();
  }

  /** True if the previous item is wanted. */
  takeSwap(): boolean {
    const touched = this.touch.takeSwap();
    const pressed = this.gamepad.take('swap');
    return this.keyboard.takeSwap() || pressed || touched;
  }

  /** True if the sound should be toggled. */
  takeMute(): boolean {
    const touched = this.touch.takeMute();
    const pressed = this.gamepad.take('mute');
    return (this.keyboard.takeMute() !== touched) !== pressed;
  }

  readCommand(): PlayerCommand {
    const commands = [this.keyboard, this.gamepad, this.touch].map((input) => input.readCommand());
    return commands.find(({ moveX, moveY }) => moveX !== 0 || moveY !== 0) ?? NO_MOVEMENT;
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
