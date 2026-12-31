import Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { GEAR_ICONS, MAGIC_FRAMES } from '../../content/tilesets/z4kids';
import { findWay, pointAhead, type Way } from '../../core/guide';
import type { Point } from '../../core/place';
import type { Chapter, GameState, SimulationConfig } from '../../core/state';
import { currentChapter } from '../../core/story';

/** So many tiles ahead of the hero, close enough for a narrow phone. */
const LEAD = 3;
/** Beside the head while there is nowhere to go. */
const PERCH = { x: 13, y: -16 };
const HEIGHT = 10;
/** Share of the distance that is left after a second. */
const LAG = 0.03;
/** A longer way is not flown, the companion is simply there. */
const JUMP = 160;
const FLAPS_PER_SECOND = 8;
const BOB = { height: 2, perSecond: 0.6 };
/** Whoever stands still for so long is shown the goal. */
const REMIND_SECONDS = 2.5;
const BUBBLE_OFFSET = 18;
/** Above everybody and also above the dark. */
const DEPTH = 100_001;

/** A little light that flies ahead towards the next goal. It decides nothing, the way comes from the core. */
export class GuideView {
  private readonly config: SimulationConfig;
  private readonly light: Phaser.GameObjects.Image;
  private readonly bubble: Phaser.GameObjects.Image;
  private readonly goal: Phaser.GameObjects.Image;
  private way?: Way | undefined;
  private measured: readonly unknown[] = [];
  private place?: string;
  private at: Point = { x: 0, y: 0 };
  private seconds = 0;
  private restSeconds = 0;

  constructor(scene: Phaser.Scene, config: SimulationConfig) {
    this.config = config;
    this.light = scene.add.image(0, 0, SHEETS.magic.key, MAGIC_FRAMES.guide[0]).setDepth(DEPTH);
    this.bubble = scene.add.image(0, 0, SHEETS.bubble.key).setDepth(DEPTH);
    this.goal = scene.add.image(0, 0, SHEETS.magic.key).setDepth(DEPTH);
  }

  /** `hero` is the drawn position of the player. */
  render(state: GameState, hero: Point, seconds: number): void {
    const { story } = this.config;
    // Nobody has introduced the companion yet.
    const isMet = story !== undefined && state.told !== undefined;
    this.light.setVisible(isMet);
    if (!isMet) {
      this.bubble.setVisible(false);
      this.goal.setVisible(false);
      return;
    }
    this.seconds += seconds;
    const chapter = currentChapter(state, story);
    this.measure(state, chapter);
    this.fly(state, hero, seconds);

    const { player, talk, transition } = state;
    const isResting = !player.moving && !player.action && !talk && !transition;
    this.restSeconds = isResting ? this.restSeconds + seconds : 0;
    this.showGoal(chapter, this.restSeconds >= REMIND_SECONDS);
  }

  /** The way only changes with the goal and with what has been opened. */
  private measure(state: GameState, chapter: Chapter | undefined): void {
    const known = [chapter, state.unlocked, state.pulled, state.cleared];
    if (known.every((part, index) => part === this.measured[index]) && this.measured.length > 0) return;
    this.measured = known;
    this.way = chapter && findWay(chapter, state, this.config);
  }

  private fly(state: GameState, hero: Point, seconds: number): void {
    const ahead = this.way && !state.talk ? pointAhead(this.way, state, this.config, LEAD) : undefined;
    const target = ahead ? { x: ahead.x, y: ahead.y - HEIGHT } : { x: hero.x + PERCH.x, y: hero.y + PERCH.y };
    const isFar = Math.hypot(target.x - this.at.x, target.y - this.at.y) > JUMP;
    if (this.place !== state.place || isFar) this.at = { x: hero.x + PERCH.x, y: hero.y + PERCH.y };
    this.place = state.place;
    const share = 1 - LAG ** seconds;
    this.at = {
      x: Phaser.Math.Linear(this.at.x, target.x, share),
      y: Phaser.Math.Linear(this.at.y, target.y, share),
    };
    const { guide } = MAGIC_FRAMES;
    const bob = Math.sin(this.seconds * BOB.perSecond * 2 * Math.PI) * BOB.height;
    this.light
      .setFrame(guide[Math.floor(this.seconds * FLAPS_PER_SECOND) % guide.length] ?? guide[0])
      .setPosition(Math.round(this.at.x), Math.round(this.at.y + bob));
  }

  private showGoal(chapter: Chapter | undefined, isShown: boolean): void {
    this.bubble.setVisible(isShown && chapter !== undefined);
    this.goal.setVisible(isShown && chapter !== undefined);
    if (!chapter) return;
    const { goal } = chapter;
    const { sheet, frame } =
      goal.by === 'gear' ? GEAR_ICONS[goal.gear] : ({ sheet: 'magic', frame: MAGIC_FRAMES.crystal } as const);
    const [x, y] = [Math.round(this.at.x), Math.round(this.at.y) - BUBBLE_OFFSET];
    this.bubble.setPosition(x, y);
    this.goal.setTexture(SHEETS[sheet].key, frame).setPosition(x, y - 1);
  }
}
