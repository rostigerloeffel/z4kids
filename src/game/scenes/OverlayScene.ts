import Phaser from 'phaser';
import type { Frame } from '../view/frame';
import { SCENE_KEYS } from './scene-keys';

/** Hearts, coins and dialogs above the world, with a camera of their own. GameScene fills it. */
export class OverlayScene extends Phaser.Scene {
  constructor() {
    super({ key: SCENE_KEYS.overlay, active: true });
  }

  setFrame({ width, height, overlayZoom }: Frame): void {
    this.cameras.main.setSize(width, height).setOrigin(0, 0).setZoom(overlayZoom);
  }
}
