import type Phaser from 'phaser';
import { OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { isArmored } from '../../core/armor';
import type { Point } from '../../core/place';
import type { GameState } from '../../core/state';
import { showEffect } from './sprites';

/** Calm enough not to distract, often enough to be seen before the next fight. */
const PAUSE_SECONDS = 2.4;
/** On the breastplate, then on the helmet. */
const PLACES = [{ x: 4, y: -2 }, { x: -4, y: -12 }] as const;

/** As long as the armor of a complete knight would hold off a hit, it glints now and then. */
export class ArmorView {
  private readonly scene: Phaser.Scene;
  private waiting = 0;
  private turn = 0;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** `hero` is the drawn position of the player. */
  render(state: GameState, hero: Point, seconds: number): void {
    if (!isArmored(state) || state.transition) {
      this.waiting = 0;
      return;
    }
    this.waiting += seconds;
    if (this.waiting < PAUSE_SECONDS) return;
    this.waiting = 0;
    const { x, y } = PLACES[this.turn++ % PLACES.length] ?? PLACES[0];
    showEffect(this.scene, { x: hero.x + x, y: hero.y + y }, 'objects', OBJECT_FRAMES.sparkle);
  }
}
