import type Phaser from 'phaser';
import { SOUNDS, type SoundName } from '../../content/audio';
import type { GameEvent } from '../../core/state';
import { soundsFor } from './event-sounds';

/** Mehrere Aufnahmen desselben Klangs, damit er beim Wiederholen nicht ermüdet. */
const VARIANTS: Readonly<Partial<Record<SoundName, readonly SoundName[]>>> = {
  sword1: ['sword1', 'sword2', 'sword3'],
};

/** Spielt Klänge zu Ereignissen. Gleiches klingt je Bild höchstens einmal. */
export class SoundPlayer {
  private readonly sound: Phaser.Sound.BaseSoundManager;
  private readonly waiting = new Set<SoundName>();
  private turn = 0;

  constructor(sound: Phaser.Sound.BaseSoundManager) {
    this.sound = sound;
  }

  present(event: GameEvent): void {
    soundsFor(event).forEach((name) => this.waiting.add(name));
  }

  render(): void {
    for (const name of this.waiting) {
      const variants = VARIANTS[name] ?? [name];
      const variant = variants[this.turn++ % variants.length] ?? name;
      this.sound.play(soundKey(variant), { volume: SOUNDS[variant].volume });
    }
    this.waiting.clear();
  }
}

export function soundKey(name: SoundName): string {
  return `sound-${name}`;
}
