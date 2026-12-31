import type Phaser from 'phaser';
import type { PlayerCommand, Weapon } from '../../core/state';

type MoveKeys = Record<'up' | 'down' | 'left' | 'right', Phaser.Input.Keyboard.Key>;

/** Übersetzt Tasten in Befehle: WASD oder Pfeile laufen, Leertaste schlägt, X schießt. */
export class KeyboardInput {
  private readonly keySets: readonly MoveKeys[];
  /** Bleibt gemerkt, bis ein Rechenschritt sie verbraucht. */
  private pendingAttack?: Weapon;

  constructor(scene: Phaser.Scene) {
    const keyboard = scene.input.keyboard;
    if (!keyboard) {
      throw new Error('Tastatureingabe ist in der Spielkonfiguration deaktiviert.');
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
  }

  /** Liefert einen Tastendruck genau einmal. */
  takeAttack(): Weapon | undefined {
    const attack = this.pendingAttack;
    this.pendingAttack = undefined;
    return attack;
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
