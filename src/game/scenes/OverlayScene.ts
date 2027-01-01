import Phaser from 'phaser';
import type { Frame } from '../view/frame';

/** A layer above the world with a camera of its own, for the HUD or the inventory. GameScene fills it. */
export class OverlayScene extends Phaser.Scene {
  constructor(key: string) {
    super({ key, active: true });
  }

  /** Nothing of it stays when the scene below ends. */
  clear(): void {
    [...this.children.list].forEach((child) => {
      child.destroy();
    });
  }

  setFrame({ width, height, zoom }: Frame): void {
    this.cameras.main.setSize(width, height).setOrigin(0, 0).setZoom(zoom);
  }
}
