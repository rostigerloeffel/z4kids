import type Phaser from 'phaser';
import type { SheetName } from '../../content/tilesets';
import { HERO_WALK_FRAMES, LOG_SLEEP_FRAMES, OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { insectFrames, ITEM_FRAMES, MAGIC_FRAMES, MONSTER_FRAMES } from '../../content/tilesets/z4kids';
import type { Area, CostumeKind, Direction } from '../../core/place';
import { dressedKey } from './outfit';

const TILE = 16;
/** Edge of the stage. */
const BORDER = 3;
const GRASS = 0;
/** Here everything is twice as large, so that a child sees every detail of the clothes. Very low stages have no room for it. */
const CLOSE = 2;
const CLOSE_HEIGHT = 48;
/** From the middle of the picture down to the middle of the figure with a hat. */
const HALF_HERO = 1;

/** Walking on the spot, seen from all sides. */
const PARADE: readonly Direction[] = ['down', 'right', 'up', 'left'];
const TURN_SECONDS = 1.5;
const STRIDE_SECONDS = 0.5;

/** What a complete costume does, over and over. */
const CYCLE = 3;
const ACT_AT = 0.8;
const ROLL_SECONDS = 0.7;
const BURST_SECONDS = 0.35;
const BEAT_SECONDS = 0.25;
/** Distance of everybody else from the hero. */
const BESIDE = 16;
/** Glints around the hero when a wizard casts a spell. */
const RING = [[-20, -14], [-9, -20], [9, -20], [20, -14], [-20, 6], [20, 6]] as const;

const HERO_DEPTH = 1;

type Picture = readonly [sheet: SheetName, frame: number];
/** Counted from the middle of the hero, in pixels of the picture. */
type Actor = readonly [picture: Picture, x: number, y: number];

const SLIME = MONSTER_FRAMES.slime;
const COIN = OBJECT_FRAMES.coin;
const HEART = OBJECT_FRAMES.heart;
const WINGS = insectFrames('brimstone').wings;

/** What is to be seen around the hero at a time of the cycle. */
const BONUS: Readonly<Record<CostumeKind, (time: number) => readonly Actor[]>> = {
  // A coin and a heart roll to the hero.
  pirate: (time) => {
    const way = (time - ACT_AT) / ROLL_SECONDS;
    if (way >= 1) return burst(OBJECT_FRAMES.sparkle, 'objects', time - ACT_AT - ROLL_SECONDS, 0, -4);
    const x = Math.round(BESIDE * (1 - Math.max(0, way)));
    return [[['objects', beat(COIN, time)], -x, 0], [['objects', beat(HEART, time)], x, 0]];
  },
  // A slime jumps at the hero and bounces off.
  knight: (time) => {
    const way = Math.max(0, (time - ACT_AT) / ROLL_SECONDS);
    const x = BESIDE - Math.round(8 * Math.max(0, 1 - Math.abs(1 - way)));
    return [
      [['monsters', beat(SLIME, time)], x, 0],
      ...burst(OBJECT_FRAMES.sparkle, 'objects', time - ACT_AT - ROLL_SECONDS, 8, -6),
    ];
  },
  // Somebody sleeps and a butterfly rests, although the hero is so close.
  ranger: (time) => [
    [['monsters', beat(LOG_SLEEP_FRAMES, time / 2)], BESIDE - 2, 0],
    [['insects', WINGS[time % 1 < 0.15 ? 1 : 0]], -BESIDE, -2],
  ],
  // One spell gets everybody around.
  wizard: (time) => {
    const since = time - ACT_AT;
    if (since < 0) return [-BESIDE, BESIDE].map((x): Actor => [['monsters', beat(SLIME, time)], x, 0]);
    return [
      ...RING.flatMap(([x, y]) => burst(OBJECT_FRAMES.sparkle, 'objects', since, x, y)),
      ...burst(MAGIC_FRAMES.burst.fire, 'magic', since, BESIDE, 0),
      ...burst(ITEM_FRAMES.poof, 'items', since, -BESIDE, 0),
    ];
  },
};

/** Stage above the costumes: the hero in the middle turns around in what is worn. A complete costume shows what it does. */
export class CostumeStage {
  private readonly scene: Phaser.Scene;
  private readonly kind: CostumeKind | undefined;
  private readonly images: Phaser.GameObjects.Image[] = [];
  private readonly actors: Phaser.GameObjects.Image[] = [];
  private readonly hero: Phaser.GameObjects.Image;
  private readonly textures = new Set<string>();
  private readonly size: number;
  private readonly middle: { readonly x: number; readonly y: number };

  constructor(scene: Phaser.Scene, stage: Area, kind: CostumeKind | undefined) {
    this.scene = scene;
    this.kind = kind;
    const [width, height] = [stage.width - 2 * BORDER, stage.height - 2 * BORDER];
    this.size = height < CLOSE_HEIGHT ? 1 : CLOSE;
    const [left, top] = [stage.x + BORDER, stage.y + BORDER];
    this.middle = { x: left + Math.round(width / 2), y: top + Math.round(height / 2) + HALF_HERO * this.size };
    this.addGround(left, top, width, height);
    this.hero = this.add(['hero', HERO_WALK_FRAMES.down[0]]).setDepth(HERO_DEPTH);
    this.render(0);
  }

  render(seconds: number): void {
    const turn = PARADE[Math.floor(seconds / TURN_SECONDS) % PARADE.length] ?? 'down';
    const frames = HERO_WALK_FRAMES[turn];
    this.show(this.hero, ['hero', frames[Math.floor((seconds % STRIDE_SECONDS) / STRIDE_SECONDS * frames.length)] ?? frames[0]], 0, 0);
    const actors = this.kind ? BONUS[this.kind](seconds % CYCLE) : [];
    actors.forEach(([picture, x, y], index) => {
      const image = this.actors[index] ?? this.add(picture);
      this.actors[index] = image;
      this.show(image.setDepth(isBehind(picture) ? 0 : HERO_DEPTH + 1), picture, x, y);
    });
    this.actors.slice(actors.length).forEach((image) => image.setVisible(false));
  }

  destroy(): void {
    this.images.forEach((image) => {
      image.destroy();
    });
    this.textures.forEach((key) => {
      this.scene.textures.remove(key);
    });
  }

  private addGround(left: number, top: number, width: number, height: number): void {
    const step = TILE * this.size;
    for (let y = 0; y < height; y += step) {
      for (let x = 0; x < width; x += step) {
        this.add(['overworld', GRASS])
          .setOrigin(0)
          .setPosition(left + x, top + y)
          .setCrop(0, 0, Math.min(step, width - x), Math.min(step, height - y));
      }
    }
  }

  private add(picture: Picture): Phaser.GameObjects.Image {
    const image = this.scene.add.image(0, 0, this.textureOf(picture));
    this.images.push(image);
    return image;
  }

  private show(image: Phaser.GameObjects.Image, picture: Picture, x: number, y: number): void {
    image
      .setVisible(true)
      .setTexture(this.textureOf(picture))
      .setPosition(this.middle.x + x * this.size, this.middle.y + y * this.size);
  }

  /** A single picture drawn in the size of this stage, one pixel becomes a square of them. */
  private textureOf([sheet, frame]: Picture): string {
    const key = `costume-stage-${sheet}-${String(frame)}`;
    if (this.textures.has(key)) return key;
    const { cutX, cutY, cutWidth, cutHeight, source } = this.scene.textures.getFrame(dressedKey(sheet), frame);
    const [width, height] = [cutWidth * this.size, cutHeight * this.size];
    const texture = this.scene.textures.createCanvas(key, width, height);
    if (texture) {
      texture.context.imageSmoothingEnabled = false;
      texture.context.drawImage(source.image as HTMLImageElement, cutX, cutY, cutWidth, cutHeight, 0, 0, width, height);
      texture.refresh();
    }
    this.textures.add(key);
    return key;
  }
}

/** Monsters keep behind the hero, effects are in front. */
function isBehind([sheet]: Picture): boolean {
  return sheet === 'monsters';
}

/** Short effect, nothing before and after it. */
function burst(frames: readonly number[], sheet: SheetName, since: number, x: number, y: number): readonly Actor[] {
  const frame = since < 0 ? undefined : frames[Math.floor((since / BURST_SECONDS) * frames.length)];
  return frame === undefined ? [] : [[[sheet, frame], x, y]];
}

function beat(frames: readonly number[], time: number): number {
  return frames[Math.floor(time / BEAT_SECONDS) % frames.length] ?? 0;
}
