import Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { bossShotFrame, GEAR_FRAMES, ITEM_FRAMES, MAGIC_FRAMES } from '../../content/tilesets/z4kids';
import type { Point } from '../../core/place';
import type { GameState } from '../../core/state';
import { figureDepth } from './depth';
import { addItem, play, showEffect, syncSprites } from './sprites';
import { pointTo } from './upright';

const LOOT_FPS = 6;
const GLOW_MS = 110;
const SPIN_MS = 55;
/** The bomb swells up and glows shortly before it bursts. */
const HOT_SECONDS = 0.6;
/** Puffs around the middle of a blast. */
const PUFFS = 6;
const MAX_LINKS = 24;
const LINK_SPACING = 6;
/** Distance of the glints around a flaring lantern. */
const FLASH_RADIUS = 26;

/** Flying arrows and shots, and what lies around: hearts, coins and shields. */
export class ItemsView {
  private readonly scene: Phaser.Scene;
  private readonly arrows = new Map<number, Phaser.GameObjects.Image>();
  private readonly shots = new Map<number, Phaser.GameObjects.Image>();
  private readonly loot = new Map<number, Phaser.GameObjects.Sprite>();
  private readonly bomb: Phaser.GameObjects.Image;
  private readonly boomerang: Phaser.GameObjects.Image;
  private readonly hook: Phaser.GameObjects.Image;
  private readonly links: readonly Phaser.GameObjects.Image[];

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.links = Array.from({ length: MAX_LINKS }, () =>
      scene.add.image(0, 0, SHEETS.gear.key, GEAR_FRAMES.link).setVisible(false),
    );
    this.hook = scene.add.image(0, 0, SHEETS.gear.key, GEAR_FRAMES.hookHead).setVisible(false);
    this.boomerang = scene.add.image(0, 0, SHEETS.gear.key).setVisible(false);
    this.bomb = scene.add.image(0, 0, SHEETS.gear.key).setVisible(false);
  }

  render(
    previous: Pick<GameState, 'arrows' | 'shots'>,
    current: Pick<GameState, 'arrows' | 'shots' | 'loot' | 'bomb' | 'boomerang' | 'hook'> & { readonly player: Point },
    alpha: number,
  ): void {
    const before = new Map(previous.arrows.map((arrow) => [arrow.id, arrow]));
    syncSprites(
      this.arrows,
      current.arrows,
      (arrow) => pointTo(addItem(this.scene, arrow, 'arrow'), 'items', ITEM_FRAMES.arrow, arrow.direction),
      (sprite, arrow) => {
        const from = before.get(arrow.id) ?? arrow;
        sprite
          .setPosition(
            Math.round(Phaser.Math.Linear(from.x, arrow.x, alpha)),
            Math.round(Phaser.Math.Linear(from.y, arrow.y, alpha)),
          )
          .setDepth(figureDepth(arrow.y));
      },
    );
    const shotsBefore = new Map(previous.shots.map((shot) => [shot.id, shot]));
    syncSprites(
      this.shots,
      current.shots,
      () => this.scene.add.image(0, 0, SHEETS.items.key),
      (image, shot) => {
        const from = shotsBefore.get(shot.id) ?? shot;
        image
          .setPosition(
            Math.round(Phaser.Math.Linear(from.x, shot.x, alpha)),
            Math.round(Phaser.Math.Linear(from.y, shot.y, alpha)),
          )
          .setDepth(figureDepth(shot.y) + 1);
        const frame = bossShotFrame(shot.from);
        if (frame === undefined) this.animateShot(image, shot.isHot);
        else image.setTexture(SHEETS.shots.key, frame);
      },
    );
    syncSprites(
      this.loot,
      current.loot,
      ({ kind, x, y }) => {
        const sprite = this.scene.add.sprite(Math.round(x), Math.round(y), SHEETS.objects.key).setDepth(y);
        if (kind === 'shield') sprite.setTexture(SHEETS.items.key, ITEM_FRAMES.woodShield);
        else play(sprite, 'objects', OBJECT_FRAMES[kind], LOOT_FPS);
        return sprite;
      },
      // Only what rolls to a pirate moves.
      (sprite, { x, y }) => {
        sprite.setPosition(Math.round(x), Math.round(y)).setDepth(y);
      },
    );
    this.renderBomb(current.bomb);
    this.renderBoomerang(current.boomerang);
    this.renderHook(current.hook, current.player);
  }

  /** Smoke all around, the flame only in the middle: no flash that fills the picture. */
  showBlast({ x, y }: Point, radius: number): void {
    showEffect(this.scene, { x, y }, 'magic', MAGIC_FRAMES.burst.fire);
    for (let index = 0; index < PUFFS; index++) {
      const angle = (index / PUFFS) * 2 * Math.PI;
      const [dx, dy] = [Math.cos(angle), Math.sin(angle)].map((part) => Math.round(part * radius * 0.7));
      showEffect(this.scene, { x: x + (dx ?? 0), y: y + (dy ?? 0) }, 'items', ITEM_FRAMES.poof);
    }
  }

  /** Glints all around instead of a flash that fills the picture. */
  showFlash({ x, y }: Point, radius = FLASH_RADIUS): void {
    for (let index = 0; index < PUFFS; index++) {
      const angle = (index / PUFFS) * 2 * Math.PI;
      const at = { x: x + Math.round(Math.cos(angle) * radius), y: y - 4 + Math.round(Math.sin(angle) * radius) };
      showEffect(this.scene, at, 'objects', OBJECT_FRAMES.sparkle);
    }
  }

  /** The chain runs from the hand to the hook. */
  private renderHook(hook: GameState['hook'], hand: Point): void {
    this.hook.setVisible(hook !== undefined);
    const way = hook ? { x: hook.x - hand.x, y: hook.y - hand.y } : { x: 0, y: 0 };
    const length = Math.hypot(way.x, way.y);
    this.links.forEach((link, index) => {
      const distance = (index + 1) * LINK_SPACING;
      link.setVisible(hook !== undefined && distance < length - LINK_SPACING);
      if (!hook || !link.visible) return;
      const share = distance / length;
      pointTo(link, 'gear', GEAR_FRAMES.link, way.x === 0 ? 'down' : 'right')
        .setPosition(Math.round(hand.x + way.x * share), Math.round(hand.y + way.y * share))
        .setDepth(figureDepth(Math.max(hand.y, hook.y)) + 1);
    });
    if (!hook) return;
    pointTo(this.hook, 'gear', GEAR_FRAMES.hookHead, hook.direction)
      .setPosition(Math.round(hook.x), Math.round(hook.y))
      .setDepth(figureDepth(Math.max(hand.y, hook.y)) + 2);
  }

  private renderBoomerang(boomerang: GameState['boomerang']): void {
    this.boomerang.setVisible(boomerang !== undefined);
    if (!boomerang) return;
    const { spinning } = GEAR_FRAMES;
    this.boomerang
      .setPosition(Math.round(boomerang.x), Math.round(boomerang.y))
      .setFrame(spinning[Math.floor(this.scene.time.now / SPIN_MS) % spinning.length] ?? spinning[0])
      .setDepth(boomerang.y + 12);
  }

  private renderBomb(bomb: GameState['bomb']): void {
    this.bomb.setVisible(bomb !== undefined);
    if (!bomb) return;
    const beat = Math.floor(this.scene.time.now / GLOW_MS) % 2;
    const isHot = bomb.remaining < HOT_SECONDS && beat === 1;
    this.bomb
      .setPosition(Math.round(bomb.x), Math.round(bomb.y))
      .setFrame(isHot ? GEAR_FRAMES.hotBomb : GEAR_FRAMES.fuse[beat === 1 ? 1 : 0])
      // At the feet it lies in front of the player, otherwise nobody sees it.
      .setDepth(bomb.y + 12);
  }

  /** Coal glows, mallets turn over and over. */
  private animateShot(image: Phaser.GameObjects.Image, isHot: boolean): void {
    const beat = Math.floor(this.scene.time.now / GLOW_MS);
    if (isHot) {
      const { coal } = ITEM_FRAMES;
      image.setTexture(SHEETS.items.key, coal[beat % coal.length]);
      return;
    }
    const [lying, upright] = GEAR_FRAMES.mallet;
    image
      .setTexture(SHEETS.gear.key, beat % 2 === 0 ? lying : upright)
      .setFlip(beat % 4 >= 2, beat % 4 >= 2);
  }

  destroy(): void {
    this.render({ arrows: [], shots: [] }, { arrows: [], shots: [], loot: [], player: { x: 0, y: 0 } }, 1);
  }
}
