import type Phaser from 'phaser';
import type { PlayerCommand, Weapon } from '../../core/state';

type MoveKeys = Record<'up' | 'down' | 'left' | 'right', Phaser.Input.Keyboard.Key>;

/** Übersetzt Tasten in Befehle: WASD oder Pfeile laufen, Leertaste schlägt, X schießt, M schaltet den Ton. */
export class KeyboardInput {
  private readonly keySets: readonly MoveKeys[];
  /** Bleibt gemerkt, bis ein Rechenschritt sie verbraucht. */
  private pendingAttack?: Weapon;
  private pendingMute = false;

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
    keyboard.addKey('M').on('down', () => {
      this.pendingMute = !this.pendingMute;
    });
  }

  /** Liefert einen Tastendruck genau einmal. */
  takeAttack(): Weapon | undefined {
    const attack = this.pendingAttack;
    this.pendingAttack = undefined;
    return attack;
  }

  /** Wahr, wenn der Ton umgeschaltet werden soll. */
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
