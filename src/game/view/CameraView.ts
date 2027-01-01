import Phaser from 'phaser';
import { contains, type Area, type Place, type Point } from '../../core/place';
import type { GameState, Transition } from '../../core/state';
import { DEFAULT_FRAME, type Frame } from './frame';

const FADE_MS = 300;
const FLASH_MS = 900;
/** While fishing the picture moves so far from the player to the float, otherwise a narrow phone would cut it off. */
const LEAN_SHARE = 0.5;
/** Share of the way that is left after a second. */
const LEAN_LAG = 0.01;

/** Follows the player within the scene. On a transition it pans to the next one, or to a gate and back. */
export class CameraView {
  private readonly camera: Phaser.Cameras.Scene2D.Camera;
  private readonly places: Readonly<Partial<Record<string, Place>>>;
  private readonly scrollSeconds: number;
  private frame: Frame = DEFAULT_FRAME;
  private lean: Point = { x: 0, y: 0 };

  constructor(
    camera: Phaser.Cameras.Scene2D.Camera,
    places: Readonly<Partial<Record<string, Place>>>,
    scrollSeconds: number,
  ) {
    this.camera = camera;
    this.places = places;
    this.scrollSeconds = scrollSeconds;
  }

  /** The world is drawn enlarged. The origin makes the scroll position the top left corner of the picture. */
  setFrame(frame: Frame): void {
    this.frame = frame;
    this.camera.setSize(frame.width, frame.height).setOrigin(0, 0).setZoom(frame.worldZoom);
  }

  /** Distance from the top of the picture in pixels of the overlay. */
  toOverlayY(y: number): number {
    return ((y - this.camera.scrollY) * this.frame.worldZoom) / this.frame.overlayZoom;
  }

  /** Section of the world in the picture, without the strip that the browser covers. */
  visibleArea(): Area {
    const { scrollX: x, scrollY: y } = this.camera;
    return { x, y, ...this.visibleSize() };
  }

  /** `hero` is the drawn position of the player so that picture and player do not jitter. */
  render({ place, scene, transition, fishing }: GameState, hero: Point, seconds: number): void {
    const wanted = fishing ? { x: (fishing.x - hero.x) * LEAN_SHARE, y: (fishing.y - hero.y) * LEAN_SHARE } : { x: 0, y: 0 };
    const share = transition ? 1 : 1 - LEAN_LAG ** seconds;
    this.lean = {
      x: Phaser.Math.Linear(this.lean.x, wanted.x, share),
      y: Phaser.Math.Linear(this.lean.y, wanted.y, share),
    };
    const focus = { x: hero.x + this.lean.x, y: hero.y + this.lean.y };
    const scenes = this.places[place]?.scenes;
    const target = scenes?.[scene];
    if (!target) return;

    let { x, y } = this.scrollFor(target, focus);
    const from = transition?.kind === 'scroll' ? scenes[transition.fromScene] : undefined;
    if (from && transition) {
      const progress = 1 - transition.remaining / this.scrollSeconds;
      const start = this.scrollFor(from, focus);
      x = Phaser.Math.Linear(start.x, x, progress);
      y = Phaser.Math.Linear(start.y, y, progress);
    }
    if (transition?.kind === 'reveal') {
      const gate = this.scrollFor(sceneOf(scenes, transition.at) ?? target, transition.at);
      // Starts and ends gently, so that the eye can follow.
      const share = Phaser.Math.SmoothStep(closeness(transition), 0, 1);
      x = Phaser.Math.Linear(x, gate.x, share);
      y = Phaser.Math.Linear(y, gate.y, share);
    }
    this.camera.setScroll(Math.round(x), Math.round(y));
  }

  fadeIn(): void {
    this.camera.fadeIn(FADE_MS);
  }

  /** Lightning far away: a soft glow instead of a glaring flash. */
  flash(): void {
    this.camera.flash(FLASH_MS, 190, 170, 220);
  }

  private visibleSize(): { readonly width: number; readonly height: number } {
    const { width, height, coveredBottom, worldZoom } = this.frame;
    return { width: width / worldZoom, height: (height - coveredBottom) / worldZoom };
  }

  private scrollFor(area: Area, focus: Point): Point {
    const { frame } = this;
    // Below that the browser covers the picture. It may scroll further so that nothing stays hidden.
    const { width, height } = this.visibleSize();
    // The player walks in the middle of the part above the buttons.
    const middle = (height - frame.buttonsBottom / frame.worldZoom) / 2;
    return {
      x: within(focus.x - width / 2, area.x, area.x + area.width - width),
      y: within(focus.y - middle, area.y, area.y + area.height - height),
    };
  }
}

/** From 0 at the player to 1 at the gate. */
function closeness({ phase, remaining, panSeconds }: Extract<Transition, { kind: 'reveal' }>): number {
  if (phase === 'hold') return 1;
  const left = remaining / panSeconds;
  return phase === 'there' ? 1 - left : left;
}

function sceneOf(scenes: readonly Area[], point: Point): Area | undefined {
  return scenes.find((scene) => contains(scene, point));
}

/** If the scene is smaller than the picture, it is centered. */
function within(value: number, min: number, max: number): number {
  return max < min ? (min + max) / 2 : Phaser.Math.Clamp(value, min, max);
}
