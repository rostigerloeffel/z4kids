import Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets/armm1998';
import { SCENE_KEYS } from './scene-keys';

/** Lädt Assets und startet danach das Spiel. */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENE_KEYS.boot);
  }

  preload(): void {
    Object.values(SHEETS).forEach(({ key, url, frameWidth, frameHeight }) => {
      this.load.spritesheet(key, url, { frameWidth, frameHeight });
    });
  }

  create(): void {
    this.scene.start(SCENE_KEYS.game);
  }
}
