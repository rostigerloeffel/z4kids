import Phaser from 'phaser';
import { contains, type Area, type Place, type Point } from '../../core/place';
import type { GameState } from '../../core/state';

const FADE_MS = 300;

/** Folgt der Figur innerhalb der Szene und schwenkt beim Übergang in die nächste. */
export class CameraView {
  private readonly camera: Phaser.Cameras.Scene2D.Camera;
  private readonly places: Readonly<Partial<Record<string, Place>>>;
  private readonly scrollSeconds: number;

  constructor(
    camera: Phaser.Cameras.Scene2D.Camera,
    places: Readonly<Partial<Record<string, Place>>>,
    scrollSeconds: number,
  ) {
    this.camera = camera;
    this.places = places;
    this.scrollSeconds = scrollSeconds;
  }

  /** `focus` ist die gezeichnete Position der Figur, damit Bild und Figur nicht zittern. */
  render({ place, scene, transition }: GameState, focus: Point): void {
    const scenes = this.places[place]?.scenes;
    const target = scenes?.[scene];
    if (!target) return;

    const shown = transition?.kind === 'reveal' ? transition.at : focus;
    let { x, y } = this.scrollFor(sceneOf(scenes, shown) ?? target, shown);
    const from = transition?.kind === 'scroll' ? scenes[transition.fromScene] : undefined;
    if (from && transition) {
      const progress = 1 - transition.remaining / this.scrollSeconds;
      const start = this.scrollFor(from, focus);
      x = Phaser.Math.Linear(start.x, x, progress);
      y = Phaser.Math.Linear(start.y, y, progress);
    }
    this.camera.setScroll(Math.round(x), Math.round(y));
  }

  fadeIn(): void {
    this.camera.fadeIn(FADE_MS);
  }

  private scrollFor(area: Area, focus: Point): Point {
    const { width, height } = this.camera;
    return {
      x: within(focus.x - width / 2, area.x, area.x + area.width - width),
      y: within(focus.y - height / 2, area.y, area.y + area.height - height),
    };
  }
}

function sceneOf(scenes: readonly Area[], point: Point): Area | undefined {
  return scenes.find((scene) => contains(scene, point));
}

/** Ist die Szene kleiner als das Bild, steht sie in der Mitte. */
function within(value: number, min: number, max: number): number {
  return max < min ? (min + max) / 2 : Phaser.Math.Clamp(value, min, max);
}
