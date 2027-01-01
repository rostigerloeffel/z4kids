import Phaser from 'phaser';
import { BALANCING, SCREEN } from './content/balancing';
import { storyIn } from './content/story';
import { MAPS, PLACES, spotInScene, START } from './content/world';
import { GamepadInput } from './game/input/GamepadInput';
import { BootScene } from './game/scenes/BootScene';
import { GameScene } from './game/scenes/GameScene';
import { OverlayScene } from './game/scenes/OverlayScene';
import { SCENE_KEYS } from './game/scenes/scene-keys';
import { TitleScene } from './game/scenes/TitleScene';
import { openSlots } from './platform/saves';

const options = new URLSearchParams(window.location.search);
// For reviewing: ?scene=farm skips the title, starts directly in that scene and never saves.
const requested = spotInScene(options.get('scene') ?? '');

const config = { ...BALANCING, places: PLACES, start: requested ?? START, story: storyIn(PLACES) };

const gamepad = new GamepadInput();

new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  width: SCREEN.width,
  height: SCREEN.height,
  backgroundColor: '#201729',
  pixelArt: true,
  scale: {
    // ScreenView sets size and zoom.
    mode: Phaser.Scale.NONE,
    autoCenter: Phaser.Scale.CENTER_BOTH,
  },
  scene: [
    new BootScene(requested ? SCENE_KEYS.game : SCENE_KEYS.title),
    new TitleScene(openSlots(), gamepad),
    new GameScene(config, MAPS, gamepad),
    new OverlayScene(SCENE_KEYS.overlay),
    new OverlayScene(SCENE_KEYS.menu),
  ],
});
