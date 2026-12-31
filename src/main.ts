import Phaser from 'phaser';
import { BALANCING, SCREEN } from './content/balancing';
import { MAPS, PLACES, spotInScene, START } from './content/world';
import { BootScene } from './game/scenes/BootScene';
import { GameScene } from './game/scenes/GameScene';
import { OverlayScene } from './game/scenes/OverlayScene';
import { SCENE_KEYS } from './game/scenes/scene-keys';

// For reviewing: ?scene=farm starts directly in that scene.
const requested = new URLSearchParams(window.location.search).get('scene');
const start = spotInScene(requested ?? '') ?? START;

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: SCREEN.width,
  height: SCREEN.height,
  backgroundColor: '#1d2130',
  pixelArt: true,
  scale: {
    // ScreenView sets size and zoom.
    mode: Phaser.Scale.NONE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [new BootScene(), new GameScene({ ...BALANCING, places: PLACES, start }, MAPS), new OverlayScene(SCENE_KEYS.overlay), new OverlayScene(SCENE_KEYS.menu)],
});
