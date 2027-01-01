import Phaser from 'phaser';
import { isPersonId, personOf } from '../../content/people';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { GEAR_ICONS, GOODS_FRAMES, lookFrame, MAGIC_FRAMES } from '../../content/tilesets/z4kids';
import { OVERWORLD } from '../../content/world';
import { findWay, pointAhead, type Way } from '../../core/guide';
import type { Point } from '../../core/place';
import type { Chapter, GameState, SimulationConfig } from '../../core/state';
import { currentChapter } from '../../core/story';
import { isAskingForHelp, PERCH, perchOf } from './companion';

/** So many tiles ahead of the hero, close enough for a narrow phone. */
const LEAD = 3;
const HEIGHT = 10;
/** Share of the distance that is left after a second. */
const LAG = 0.03;
/** A longer way is not flown, the companion is simply there. */
const JUMP = 160;
const FLAPS_PER_SECOND = 8;
const BOB = { height: 2, perSecond: 0.6 };
/** Standing still asks for help: first comes the goal, whoever keeps waiting also sees the way. */
const GOAL_SECONDS = 4;
const WAY_SECONDS = 7;
/** So long it flies ahead, for a new goal and after the hero has set off again. */
const HINT_SECONDS = 3;
const BUBBLE_OFFSET = 18;
/** From the position of the hero to the head, where the bubble of a thought begins. */
const HEAD = 7;
/** Part of a person that fits into the bubble. */
const FACE = { top: 5, height: 14, drop: 3 };
/** Above everybody and also above the dark. */
const DEPTH = 100_001;

/**
 * A little light that stays with the hero. It only flies ahead for a moment: when there is a new goal and
 * when somebody waits for help. Caves are for exploring, there it never shows the way.
 */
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
  private hintSeconds = 0;
  /** The goal whose direction it has already shown. */
  private shown?: string;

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
    const chapter = story && currentChapter(state, story);
    if (!isMet) {
      this.think(state, hero, chapter?.isThought ? chapter : undefined, seconds);
      return;
    }
    this.seconds += seconds;
    this.measure(state, chapter);

    this.restSeconds = isAskingForHelp(state) ? this.restSeconds + seconds : 0;
    this.hint(state, chapter, seconds);
    this.fly(state, hero, seconds);
    this.showGoal(chapter, this.restSeconds >= GOAL_SECONDS);
  }

  /** Without the companion the hero has the goal in mind. */
  private think(state: GameState, hero: Point, chapter: Chapter | undefined, seconds: number): void {
    this.at = { x: hero.x, y: hero.y - HEAD };
    this.restSeconds = chapter && isAskingForHelp(state) ? this.restSeconds + seconds : 0;
    this.showGoal(chapter, state.talk?.part === 'tale' || this.restSeconds >= GOAL_SECONDS);
  }

  /** The way only changes with the goal and with what has been opened. */
  private measure(state: GameState, chapter: Chapter | undefined): void {
    const known = [chapter, state.unlocked, state.pulled, state.cleared, state.deeds];
    if (known.every((part, index) => part === this.measured[index]) && this.measured.length > 0) return;
    this.measured = known;
    this.way = chapter && findWay(chapter, state, this.config);
  }

  private hint({ place, told, talk }: GameState, chapter: Chapter | undefined, seconds: number): void {
    if (place !== OVERWORLD || talk) {
      this.hintSeconds = 0;
      return;
    }
    const isNew = chapter !== undefined && told === chapter.id && this.shown !== chapter.id;
    if (isNew) this.shown = chapter.id;
    const isAsked = this.restSeconds >= WAY_SECONDS;
    this.hintSeconds = isNew || isAsked ? HINT_SECONDS : Math.max(0, this.hintSeconds - seconds);
  }

  private fly(state: GameState, hero: Point, seconds: number): void {
    const ahead = this.way && this.hintSeconds > 0 ? pointAhead(this.way, state, this.config, LEAD) : undefined;
    const perch = perchOf(state);
    const target = ahead ? { x: ahead.x, y: ahead.y - HEIGHT } : { x: hero.x + perch.x, y: hero.y + perch.y };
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
    const { sheet, frame, isFace } = iconOf(chapter);
    const [x, y] = [Math.round(this.at.x), Math.round(this.at.y) - BUBBLE_OFFSET];
    this.bubble.setPosition(x, y);
    this.goal.setTexture(SHEETS[sheet].key, frame).setPosition(x, isFace ? y + FACE.drop : y - 1);
    if (isFace) this.goal.setCrop(0, FACE.top, 16, FACE.height);
    else this.goal.setCrop();
  }
}

/** What is wanted, as a picture. */
function iconOf({ goal, who }: Chapter): { readonly sheet: SheetName; readonly frame: number; readonly isFace?: boolean } {
  if (who !== undefined && isPersonId(who)) return { ...lookFrame(personOf(who).look, 'down', 0), isFace: true };
  if (goal.by === 'gear') return GEAR_ICONS[goal.gear];
  if (goal.by === 'goods') return { sheet: 'goods', frame: GOODS_FRAMES[goal.kind] };
  return GEAR_ICONS.fire;
}
