import Phaser from 'phaser';
import { DRUMS, SOUNDS, type SoundName } from '../../content/audio';
import { SHEETS } from '../../content/tilesets';
import { drumsKeyFor } from '../audio/MusicPlayer';
import { soundKey } from '../audio/SoundPlayer';
import { SCENE_KEYS } from './scene-keys';

/** Loads images and sounds, then starts the game. */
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
    ([3, 4] as const).forEach((bar) => {
      this.load.audio(drumsKeyFor(bar), DRUMS[bar].url);
    });
  }

  create(): void {
    this.scene.start(SCENE_KEYS.game);
  }
}
