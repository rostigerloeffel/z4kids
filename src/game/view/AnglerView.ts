import type Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { FISHING_FRAMES, HELD_RODS } from '../../content/tilesets/z4kids';
import { DIRECTIONS, type Direction, type Point } from '../../core/place';
import { figureDepth } from './depth';
import { FLOAT_TOP, floatDip, holdRod, SLACK, type Holder } from './rod';
import { drawLine } from './sprites';

/** Closer than that to the line, the hero would have it across the face. */
const LINE_CLEARANCE = 10;
const RINGS_PER_SECOND = 2;
/** Where the rings are, below the middle of their picture. */
const WATER_LINE = 1;

/** The rod in the hand of a villager, with the line in the water. */
export class AnglerView {
  private readonly scene: Phaser.Scene;
  /** Where the water is. */
  private readonly facing: Direction;
  /** From the villager to the float, in pixels. */
  private readonly reach: number;
  private readonly rod: Phaser.GameObjects.Image;
  private readonly line: Phaser.GameObjects.Graphics;
  private readonly float: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, facing: Direction, reach: number) {
    this.scene = scene;
    this.facing = facing;
    this.reach = reach;
    this.rod = scene.add.image(0, 0, SHEETS.angling.key);
    this.line = scene.add.graphics();
    this.float = scene.add.image(0, 0, SHEETS.fishing.key, FISHING_FRAMES.float);
  }

  /**
   * Whoever turns to the hero, or has them in front, lifts the rod out of the water.
   * Without a float the line just hangs into the water.
   */
  render(angler: Holder, hero: Point, hasFloat: boolean): void {
    const isOut = angler.facing === this.facing && !this.isInTheWay(angler, hero);
    holdRod(this.rod.setVisible(true), angler, isOut ? this.facing : 'aside');
    this.line.setVisible(isOut);
    this.float.setVisible(isOut);
    if (!isOut) return;
    const seconds = this.scene.time.now / 1000;
    const ahead = DIRECTIONS[this.facing];
    const { tip } = HELD_RODS[this.facing];
    const at = {
      x: angler.x + ahead.x * this.reach,
      y: angler.y + ahead.y * this.reach + (hasFloat ? floatDip(seconds) : 0),
    };
    const [small, wide] = FISHING_FRAMES.ring;
    const ring = Math.floor(seconds * RINGS_PER_SECOND) % 2 === 0 ? small : wide;
    this.float.setFrame(hasFloat ? FISHING_FRAMES.float : ring).setPosition(at.x, at.y).setDepth(at.y);
    drawLine(this.line, { x: angler.x + tip.x, y: angler.y + tip.y }, { x: at.x - 1, y: at.y + (hasFloat ? -FLOAT_TOP : WATER_LINE) }, hasFloat ? SLACK : 0);
    this.line.setDepth(Math.max(figureDepth(angler.y), at.y) + 2);
  }

  hide(): void {
    [this.rod, this.line, this.float].forEach((part) => part.setVisible(false));
  }

  destroy(): void {
    [this.rod, this.line, this.float].forEach((part) => {
      part.destroy();
    });
  }

  private isInTheWay(angler: Point, hero: Point): boolean {
    const { x, y } = DIRECTIONS[this.facing];
    const [dx, dy] = [hero.x - angler.x, hero.y - angler.y];
    const ahead = dx * x + dy * y;
    return ahead > 0 && ahead < this.reach && Math.abs(dx * y - dy * x) < LINE_CLEARANCE;
  }
}
