import Phaser from 'phaser';
import { SOUNDS, type AudioClip, type SoundName } from '../../content/audio';
import type { GameEvent } from '../../core/state';
import { soundsFor } from './event-sounds';

/** Several recordings of the same sound so that it does not tire when repeated. */
const VARIANTS: Readonly<Partial<Record<SoundName, readonly SoundName[]>>> = {
  sword1: ['sword1', 'sword2', 'sword3'],
  cluck1: ['cluck1', 'cluck2'],
};

/** Plays sounds for events. The same sound plays at most once per frame. */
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

  /** For menus, where nothing happens in the world. */
  play(name: SoundName): void {
    this.waiting.add(name);
  }

  /**
   * Browsers keep the sound off until the page is used. Phaser only waits for fingers, mouse and keys. Whether a
   * gamepad counts as well is up to the browser.
   */
  unlock(): void {
    const { sound } = this;
    if (!sound.locked || !(sound instanceof Phaser.Sound.WebAudioSoundManager)) return;
    void sound.context.resume().then(() => {
      // Phaser notices it from here on, its types do not know the field.
      Object.assign(sound, { unlocked: true });
    });
  }

  render(): void {
    for (const name of this.waiting) {
      const variants = VARIANTS[name] ?? [name];
      const variant = variants[this.turn++ % variants.length] ?? name;
      const key = soundKey(variant);
      // Older iPhones cannot decode Ogg. The game goes on without those sounds.
      if (this.sound.game.cache.audio.exists(key)) {
        const { volume, delay = 0 }: AudioClip = SOUNDS[variant];
        this.sound.play(key, { volume, delay });
      }
    }
    this.waiting.clear();
  }
}

export function soundKey(name: SoundName): string {
  return `sound-${name}`;
}
