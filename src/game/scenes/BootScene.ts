import Phaser from 'phaser';
import { SHAKERS, SOUNDS, type ShakerName, type SoundName } from '../../content/audio';
import { SHEETS } from '../../content/tilesets';
import { shakerKey } from '../audio/MusicPlayer';
import { soundKey } from '../audio/SoundPlayer';
import { createOutfit } from '../view/outfit';
import { createUprightTextures } from '../view/upright';
import { createSwayTextures } from '../view/wind';
import { SCENE_KEYS } from './scene-keys';

/** Loads images and sounds, then goes on to the title or straight into the game. */
export class BootScene extends Phaser.Scene {
  private readonly next: string;

  constructor(next: typeof SCENE_KEYS.title | typeof SCENE_KEYS.game) {
    super(SCENE_KEYS.boot);
    this.next = next;
  }

  preload(): void {
    Object.values(SHEETS).forEach(({ key, url, frameWidth, frameHeight }) => {
      this.load.spritesheet(key, url, { frameWidth, frameHeight });
    });
    (Object.keys(SOUNDS) as SoundName[]).forEach((name) => {
      this.load.audio(soundKey(name), SOUNDS[name].url);
    });
    (Object.keys(SHAKERS) as ShakerName[]).forEach((name) => {
      this.load.audio(shakerKey(name), SHAKERS[name].url);
    });
  }

  create(): void {
    createSwayTextures(this);
    createUprightTextures(this);
    createOutfit(this);
    this.scene.start(this.next);
  }
}
