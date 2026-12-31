import Phaser from 'phaser';
import { BALANCING, SCREEN } from './content/balancing';
import { storyIn } from './content/story';
import { MAPS, PLACES, spotInScene, START } from './content/world';
import { BootScene } from './game/scenes/BootScene';
import { GameScene } from './game/scenes/GameScene';
import { OverlayScene } from './game/scenes/OverlayScene';
import { SCENE_KEYS } from './game/scenes/scene-keys';
import { BrowserSaves } from './platform/saves';

const options = new URLSearchParams(window.location.search);
// For reviewing: ?scene=farm starts directly in that scene and leaves the saved game alone.
const requested = spotInScene(options.get('scene') ?? '');
const saves = requested ? undefined : new BrowserSaves();
// ?new starts over. The address is cleaned up, otherwise every reload would do so again.
if (saves && options.has('new')) {
  saves.clear();
  window.history.replaceState(null, '', window.location.pathname);
}

const config = { ...BALANCING, places: PLACES, start: requested ?? START, story: storyIn(PLACES) };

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
  scene: [new BootScene(), new GameScene(config, MAPS, saves), new OverlayScene(SCENE_KEYS.overlay), new OverlayScene(SCENE_KEYS.menu)],
});
