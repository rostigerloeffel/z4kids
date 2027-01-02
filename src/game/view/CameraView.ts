import Phaser from 'phaser';
import { contains, type Area, type Place, type Point } from '../../core/place';
import type { GameState, Transition } from '../../core/state';
import { layoutDialog, makeRoom, speakerY, type DialogLayout } from './dialog-layout';
import { DEFAULT_FRAME, type Frame } from './frame';
import { leanTo, postAcross } from './outlook';
import { mix, windowOn, type Window } from './window';

const FADE_MS = 300;
const FLASH_MS = 900;
/** While fishing the picture moves so far from the player to the float, otherwise a narrow phone would cut it off. */
const LEAN_SHARE = 0.5;
/** Share of the way that is left after a second. */
const LEAN_LAG = 0.01;

/** Follows the player within the scene and shows the post that the hook could reach. On a transition it pans to the next one, or to a gate and back. */
export class CameraView {
  private readonly camera: Phaser.Cameras.Scene2D.Camera;
  private readonly places: Readonly<Partial<Record<string, Place>>>;
  private readonly scrollSeconds: number;
  private readonly hookRange: number;
  private frame: Frame = DEFAULT_FRAME;
  private dialog: DialogLayout = layoutDialog(DEFAULT_FRAME);
  private lean: Point = { x: 0, y: 0 };
  /** The picture has moved so far to keep a speaker in sight. */
  private shift = 0;
  /** Where the dialog panel belongs, at the bottom or at the top. */
  isDialogLow = true;

  constructor(
    camera: Phaser.Cameras.Scene2D.Camera,
    places: Readonly<Partial<Record<string, Place>>>,
    scrollSeconds: number,
    hookRange: number,
  ) {
    this.camera = camera;
    this.places = places;
    this.scrollSeconds = scrollSeconds;
    this.hookRange = hookRange;
  }

  /** The world is drawn enlarged. The origin makes the scroll position the top left corner of the picture. */
  setFrame(frame: Frame): void {
    this.frame = frame;
    this.dialog = layoutDialog(frame);
    this.camera.setOrigin(0, 0).setZoom(frame.zoom);
  }

  /** Section of the world in the picture, without the strip that the browser covers. */
  visibleArea(): Area {
    const { scrollX: x, scrollY: y, width, height } = this.camera;
    const { zoom, coveredBottom } = this.frame;
    const free = this.frame.height - coveredBottom - this.camera.y;
    return { x, y, width: width / zoom, height: Math.min(height, free) / zoom };
  }

  /** `hero` is the drawn position of the player so that picture and player do not jitter. */
  render(state: GameState, hero: Point, seconds: number): void {
    const { place, scene, transition } = state;
    const wanted = this.leanFor(state, hero);
    const share = transition ? 1 : 1 - LEAN_LAG ** seconds;
    this.lean = {
      x: Phaser.Math.Linear(this.lean.x, wanted.x, share),
      y: Phaser.Math.Linear(this.lean.y, wanted.y, share),
    };
    const focus = { x: hero.x + this.lean.x, y: hero.y + this.lean.y };
    const scenes = this.places[place]?.scenes;
    const target = scenes?.[scene];
    if (!target) return;

    let view = windowOn(target, focus, this.frame);
    const from = transition?.kind === 'scroll' ? scenes[transition.fromScene] : undefined;
    if (from && transition) {
      const progress = 1 - transition.remaining / this.scrollSeconds;
      view = mix(windowOn(from, focus, this.frame), view, progress);
    }
    if (transition?.kind === 'reveal') {
      const gate = windowOn(sceneOf(scenes, transition.at) ?? target, transition.at, this.frame);
      // Starts and ends gently, so that the eye can follow.
      view = mix(view, gate, Phaser.Math.SmoothStep(closeness(transition), 0, 1));
    }
    this.show(view, this.shiftFor(state, view, share));
  }

  private leanFor({ place, fishing, player }: GameState, hero: Point): Point {
    if (fishing) return { x: (fishing.x - hero.x) * LEAN_SHARE, y: (fishing.y - hero.y) * LEAN_SHARE };
    const ground = this.places[place];
    const post = ground && postAcross(ground, player, this.hookRange);
    return post ? leanTo(hero, post, this.frame) : { x: 0, y: 0 };
  }

  fadeIn(): void {
    this.camera.fadeIn(FADE_MS);
  }

  /** Lightning far away: a soft glow instead of a glaring flash. */
  flash(): void {
    this.camera.flash(FLASH_MS, 190, 170, 220);
  }

  /** Only the scene itself is visible. Around a room smaller than the screen it stays dark. */
  private show({ x, y, left, top, width, height }: Window, shift: number): void {
    const { zoom } = this.frame;
    const [column, row] = [Math.round(left), Math.round(top)];
    this.camera
      .setViewport(
        column * zoom,
        row * zoom,
        Math.min(Math.round(width) * zoom, this.frame.width - column * zoom),
        Math.min(Math.round(height) * zoom, this.frame.height - row * zoom),
      )
      .setScroll(Math.round(x), Math.round(y + shift));
  }

  /** On a small screen the picture makes room for the dialog panel. */
  private shiftFor(state: GameState, { y, top, least, most }: Window, share: number): number {
    let wanted = 0;
    if (state.talk) {
      const room = makeRoom(this.dialog, speakerY(state) - y + top, least - y, most - y);
      this.isDialogLow = room.isLow;
      wanted = room.shift;
    }
    this.shift = Phaser.Math.Linear(this.shift, wanted, share);
    return this.shift;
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
