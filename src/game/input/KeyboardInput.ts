import type Phaser from 'phaser';
import type { PlayerCommand } from '../../core/simulation';

type MoveKeys = Record<'up' | 'down' | 'left' | 'right', Phaser.Input.Keyboard.Key>;

/** Übersetzt WASD und Pfeiltasten in einen Befehl für den Kern. */
export class KeyboardInput {
  private readonly keySets: readonly MoveKeys[];

  constructor(scene: Phaser.Scene) {
    const keyboard = scene.input.keyboard;
    if (!keyboard) {
      throw new Error('Tastatureingabe ist in der Spielkonfiguration deaktiviert.');
    }
    this.keySets = [
      keyboard.addKeys({ up: 'UP', down: 'DOWN', left: 'LEFT', right: 'RIGHT' }) as MoveKeys,
      keyboard.addKeys({ up: 'W', down: 'S', left: 'A', right: 'D' }) as MoveKeys,
    ];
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
