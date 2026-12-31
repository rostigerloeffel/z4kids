import Phaser from 'phaser';
import { BALANCING, SCREEN } from './content/balancing';
import { MAPS, PLACES, spotInScene, START } from './content/world';
import { BootScene } from './game/scenes/BootScene';
import { GameScene } from './game/scenes/GameScene';

// For reviewing: ?scene=farm starts directly in that scene.
const requested = new URLSearchParams(window.location.search).get('scene');
const start = spotInScene(requested ?? '') ?? START;

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: SCREEN.width,
  height: SCREEN.height,
  backgroundColor: '#1d2130',
  pixelArt: true,
  scale: {
    // Integer scaling only, otherwise the pixels differ in size.
    mode: Phaser.Scale.NONE,
    zoom: Phaser.Scale.MAX_ZOOM,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [new BootScene(), new GameScene({ ...BALANCING, places: PLACES, start }, MAPS)],
});

// MAX_ZOOM only applies at the start. setMaxZoom() triggers RESIZE itself, hence the comparison.
game.scale.on(Phaser.Scale.Events.RESIZE, () => {
  if (game.scale.getMaxZoom() !== game.scale.zoom) {
    game.scale.setMaxZoom();
  }
});
