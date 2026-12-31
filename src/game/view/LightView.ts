import type Phaser from 'phaser';
import { CRYSTAL_FRAMES } from '../../content/tilesets/z4kids';
import { traceLight } from '../../core/light';
import type { Place } from '../../core/place';
import type { GameState } from '../../core/state';
import { addCrystal, addRay, showRay } from './sprites';

/** The mirror splits a beam into two rays at most. */
const RAYS = 2;

/** Shining crystals and their light. */
export class LightView {
  private readonly place: Place;
  private readonly crystals: readonly Phaser.GameObjects.Image[];
  private readonly rays: readonly (readonly Phaser.GameObjects.Rectangle[])[];

  constructor(scene: Phaser.Scene, place: Place) {
    this.place = place;
    this.crystals = place.beams.map(({ position }) =>
      addCrystal(scene, position, place.tileSize)
        .setFrame(CRYSTAL_FRAMES[1])
        .setDepth(position.y + place.tileSize / 2),
    );
    this.rays = Array.from({ length: place.beams.length * RAYS }, () => addRay(scene));
  }

  render(state: GameState): void {
    if (this.rays.length === 0) return;
    const { rays } = traceLight(state, this.place);
    this.rays.forEach((parts, index) => {
      showRay(parts, rays[index]);
    });
  }

  destroy(): void {
    [...this.crystals, ...this.rays.flat()].forEach((part) => {
      part.destroy();
    });
  }
}
