import type Phaser from 'phaser';
import { cardOf } from '../../content/collections';
import { SHEETS } from '../../content/tilesets';
import { OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { catchFrames } from '../../content/tilesets/z4kids';
import type { Point } from '../../core/place';
import type { GameState } from '../../core/state';
import { TOP_DEPTH } from './depth';
import { showEffect } from './sprites';

/** Above the raised hands. */
const OFFSET = 24;
const GLINT_MS = 120;
const GLINT_RADIUS = 20;

/** The catch in the raised hands, whatever it was caught with. */
export class CatchView {
  private readonly scene: Phaser.Scene;
  private readonly caught: Phaser.GameObjects.Image;
  private glints = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.caught = scene.add.image(0, 0, SHEETS.catches.key).setDepth(TOP_DEPTH);
  }

  /** `hero` is the drawn position of the player. Something new glitters all around. */
  render({ player, talk }: Pick<GameState, 'player' | 'talk'>, hero: Point): void {
    const discovery = talk?.part === 'catch' ? talk.species : undefined;
    const id = discovery ?? player.action?.species;
    const card = id === undefined ? undefined : cardOf(id);
    this.caught.setVisible(card !== undefined);
    if (!card) return;
    const at = { x: hero.x, y: hero.y - OFFSET };
    this.caught.setFrame(catchFrames(card.id).picture).setPosition(at.x, at.y);
    const glints = Math.floor(this.scene.time.now / GLINT_MS);
    if (discovery === undefined || glints === this.glints) return;
    this.glints = glints;
    // Steps of 5 eighths, so that the glints do not run in a circle.
    const angle = (glints * 5 * Math.PI) / 4;
    const glint = { x: Math.round(at.x + Math.cos(angle) * GLINT_RADIUS), y: Math.round(at.y + Math.sin(angle) * GLINT_RADIUS * 0.7) };
    showEffect(this.scene, glint, 'objects', OBJECT_FRAMES.sparkle);
  }
}
