import type Phaser from 'phaser';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { HERO_WALK_FRAMES } from '../../content/tilesets/armm1998';
import { PANORAMA } from '../../content/tilesets/z4kids';
import type { Frame } from './frame';
import type { TitleLayout } from './title-layout';
import { play } from './sprites';

/** The clouds move on by this many pixels per second. */
const CLOUD_SPEED = 3;
/** Distance of the clouds from the top of the picture, as a share of the sky. */
const CLOUD_TOP = 0.12;
const FLAG_FPS = 5;
/** From the ridge to the feet of the hero and to the foot of the flag on the castle. */
const HERO = { x: -36, y: 12 };
const FLAG = { x: 23, y: -78 };

/** The picture behind the main menu. It fills every screen: sky and land repeat sideways. */
export class PanoramaView {
  private readonly scene: Phaser.Scene;
  private readonly parts: Phaser.GameObjects.GameObject[] = [];
  private clouds?: Phaser.GameObjects.TileSprite;
  private seconds = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  setFrame({ width, height, menuZoom }: Frame, { ridge, hasView }: TitleLayout): void {
    this.parts.splice(0).forEach((part) => {
      part.destroy();
    });
    this.scene.cameras.main.setSize(width, height).setOrigin(0, 0).setZoom(menuZoom);
    const size = { width: Math.ceil(width / menuZoom), height: Math.ceil(height / menuZoom) };
    const { land, sky, clouds } = { land: SHEETS.titleLand, sky: SHEETS.titleSky, clouds: SHEETS.titleClouds };

    this.fill(0, ridge.y, size.width, PANORAMA.skyColor);
    this.addStrip('titleSky', ridge.y - sky.frameHeight, size.width);
    this.clouds = this.addStrip('titleClouds', Math.round(Math.max(0, ridge.y - clouds.frameHeight) * CLOUD_TOP), size.width);
    const top = ridge.y - PANORAMA.ridge;
    this.fill(top + land.frameHeight, size.height, size.width, PANORAMA.grassColor);
    // The castle stays beside the middle of the screen. Without a view of it, there is only the wood behind the cards.
    this.addStrip('titleLand', top, size.width).setTilePosition((hasView ? land.frameWidth / 2 : 0) - ridge.x, 0);
    if (!hasView) return;

    const flag = this.scene.add.sprite(ridge.x + FLAG.x, ridge.y + FLAG.y, SHEETS.titleFlag.key).setOrigin(0, 1);
    play(flag, 'titleFlag', [0, 1, 2, 3], FLAG_FPS);
    this.parts.push(flag);
    const hero = this.scene.add.image(ridge.x + HERO.x, ridge.y + HERO.y, SHEETS.hero.key, HERO_WALK_FRAMES.up[0]);
    this.parts.push(hero.setOrigin(0, 1));
  }

  render(seconds: number): void {
    this.seconds += seconds;
    this.clouds?.setTilePosition(Math.floor(this.seconds * CLOUD_SPEED), 0);
  }

  private addStrip(sheet: SheetName, y: number, width: number): Phaser.GameObjects.TileSprite {
    const { key, frameHeight } = SHEETS[sheet];
    const strip = this.scene.add.tileSprite(0, y, width, frameHeight, key, 0).setOrigin(0);
    this.parts.push(strip);
    return strip;
  }

  /** Above the sky and below the meadow on very tall screens. */
  private fill(top: number, bottom: number, width: number, color: number): void {
    if (bottom > top) this.parts.push(this.scene.add.rectangle(0, top, width, bottom - top, color).setOrigin(0));
  }
}
