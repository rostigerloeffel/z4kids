import Phaser from 'phaser';
import { BALANCING, SCREEN } from './content/balancing';
import { MAPS, PLACES, spotInScene, START } from './content/world';
import { BootScene } from './game/scenes/BootScene';
import { GameScene } from './game/scenes/GameScene';

// Zum Begutachten: ?scene=farm startet direkt in dieser Szene.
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
    // Nur ganzzahlige Vergrößerung, sonst werden die Pixel ungleich groß.
    mode: Phaser.Scale.NONE,
    zoom: Phaser.Scale.MAX_ZOOM,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [new BootScene(), new GameScene({ ...BALANCING, places: PLACES, start }, MAPS)],
});

// MAX_ZOOM gilt nur beim Start. setMaxZoom() löst selbst RESIZE aus, daher der Vergleich.
game.scale.on(Phaser.Scale.Events.RESIZE, () => {
  if (game.scale.getMaxZoom() !== game.scale.zoom) {
    game.scale.setMaxZoom();
  }
});
