import Phaser from 'phaser';
import { SOUNDS, type SoundName } from '../../content/audio';
import { SHEETS } from '../../content/tilesets';
import { soundKey } from '../audio/SoundPlayer';
import { SCENE_KEYS } from './scene-keys';

/** Lädt Bilder und Klänge und startet danach das Spiel. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.boot);
  }

  preload(): void {
    Object.values(SHEETS).forEach(({ key, url, frameWidth, frameHeight }) => {
      this.load.spritesheet(key, url, { frameWidth, frameHeight });
    });
    (Object.keys(SOUNDS) as SoundName[]).forEach((name) => {
      this.load.audio(soundKey(name), SOUNDS[name].url);
    });
  }

  create(): void {
    this.scene.start(SCENE_KEYS.game);
  }
}
