import Phaser from 'phaser';
import { BALANCING, SCREEN } from './content/balancing';
import { MAPS, PLACES, spotInScene, START } from './content/world';
import { BootScene } from './game/scenes/BootScene';
import { GameScene } from './game/scenes/GameScene';
import { fitZoom } from './game/view/zoom';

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
    // The zoom is set below.
    mode: Phaser.Scale.NONE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [new BootScene(), new GameScene({ ...BALANCING, places: PLACES, start }, MAPS)],
});

/** The touch buttons follow the short side of the screen: large enough for thumbs, never in the way. */
const BUTTON_SCALE = { shortSide: 120, max: 4 } as const;

function fit(area: HTMLElement): void {
  const { innerWidth, innerHeight, devicePixelRatio } = window;
  const pixel = Math.min(BUTTON_SCALE.max, Math.min(innerWidth, innerHeight) / BUTTON_SCALE.shortSide);
  const rounded = Math.max(1, Math.floor(pixel * devicePixelRatio)) / devicePixelRatio;
  document.documentElement.style.setProperty('--pixel', `${String(rounded)}px`);

  const { width, height } = area.getBoundingClientRect();
  if (width > 0 && height > 0) game.scale.setZoom(fitZoom(width, height, devicePixelRatio));
}

game.events.once(Phaser.Core.Events.READY, () => {
  const area = game.canvas.parentElement;
  if (!area) return;
  const update = () => {
    fit(area);
  };
  // The area changes when a phone is turned and when the touch buttons appear.
  new ResizeObserver(update).observe(area);
  // Zooming the page changes the pixel density.
  window.addEventListener('resize', update);
});
