import Phaser from 'phaser';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { DIGIT_FRAMES, HERO_WALK_FRAMES, OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { GEAR_ICONS, ITEM_FRAMES, TITLE_FRAMES } from '../../content/tilesets/z4kids';
import { contains, type Area, type Direction, type Point } from '../../core/place';
import type { SavedGame } from '../../core/save';
import { PLAIN } from '../../core/wardrobe';
import { DEFAULT_FRAME, menuArea, type Frame } from './frame';
import { nextArea, widen } from './inventory-layout';
import { drawPortrait } from './outfit';
import { addPanel, type PanelFrame } from './sprites';
import { layoutText } from './text-layout';
import { layoutTitle, type SlotCard, type TitleLayout } from './title-layout';

/** What is in the slots, `undefined` for a free one. */
export type Games = readonly (SavedGame | undefined)[];

/** What has been chosen. Only the scene touches the saved games. */
export interface TitleChoice {
  readonly kind: 'start' | 'erase';
  readonly slot: number;
}

interface Target extends Area {
  readonly kind: 'start' | 'ask' | 'erase' | 'keep';
  readonly slot: number;
}

const SHADE = 0x0c0a18;
const SHADE_ALPHA = 0.5;
const HOLLOW_COLOR = 0xa89a96;
const TEXT_COLOR = 0x46343a;
const NUMBER_COLOR = 0xa03c28;
const NEW_GAME = 'Neues Spiel';
const ICON = 16;
const DIGITS = 3;
const DIGIT_SPACING = 11;
/** Places on a card, counted from its corner. */
const PLACES = { number: { x: 6, y: 10 }, hero: { x: 14, y: 2 }, gear: { x: 33, y: 1 }, coins: { x: 33, y: 16 }, text: { x: 36, y: 10 } };
/** The button invites to press it, one pixel up and down. */
const BOB_SECONDS = 0.5;
const KEY_GAP = 2;

type Part = Phaser.GameObjects.Image | Phaser.GameObjects.NineSlice | Phaser.GameObjects.Rectangle;

/**
 * The name of the game, then a card per saved game: the hero in his clothes with gear and coins. Before a game is
 * erased, its card asks once more.
 */
export class TitleView {
  private readonly scene: Phaser.Scene;
  private readonly parts: Part[] = [];
  /** What bobs, with its place at rest. */
  private readonly inviting: { readonly part: Part; readonly y: number }[] = [];
  private frame: Frame = DEFAULT_FRAME;
  private layout: TitleLayout;
  private games: Games;
  private isChoosing = false;
  /** This card asks whether its game should go. */
  private asking?: number | undefined;
  private cursor: Pick<Target, 'kind' | 'slot'>;
  private seconds = 0;
  private shown?: string | undefined;

  constructor(scene: Phaser.Scene, games: Games) {
    this.scene = scene;
    this.games = games;
    this.layout = layoutTitle(menuArea(this.frame), games.length);
    // Pressing the same key again goes on playing.
    this.cursor = { kind: 'start', slot: Math.max(0, games.findIndex((game) => game !== undefined)) };
    this.setGames(games);
  }

  setFrame(frame: Frame): void {
    this.frame = frame;
    this.layout = layoutTitle(menuArea(frame), this.games.length);
    this.shown = undefined;
  }

  setGames(games: Games): void {
    this.games = games;
    games.forEach((game, slot) => {
      if (game) drawPortrait(this.scene, String(slot), (game.wardrobe ?? PLAIN).worn);
    });
    this.shown = undefined;
  }

  move(direction: Direction): void {
    const { targets } = this;
    const from = targets.find((target) => this.isUnderCursor(target));
    if (this.isChoosing && from) this.cursor = nextArea(targets, from, direction);
  }

  /** The confirming key chooses what the cursor is on. */
  confirm(): TitleChoice | undefined {
    if (this.isChoosing) return this.choose(this.cursor);
    this.isChoosing = true;
    return undefined;
  }

  /** A tap at a point of the screen. On the title any point will do. */
  tap(point: Point): TitleChoice | undefined {
    if (!this.isChoosing) return this.confirm();
    const at = { x: point.x / this.frame.menuZoom, y: point.y / this.frame.menuZoom };
    // The buttons lie on the cards, so they come first.
    const { targets } = this;
    const hit =
      targets.find((target) => target.kind !== 'start' && contains(widen(target), at)) ??
      targets.find((target) => contains(target, at));
    if (hit) return this.choose(hit);
    if (this.asking !== undefined) this.choose({ kind: 'keep', slot: this.asking });
    return undefined;
  }

  render(isTouch: boolean, seconds: number): void {
    const shown = [this.isChoosing, this.asking, this.cursor.kind, this.cursor.slot, isTouch].join(' ');
    if (shown !== this.shown) {
      this.shown = shown;
      this.draw(isTouch);
    }
    this.seconds += seconds;
    const lift = Math.floor(this.seconds / BOB_SECONDS) % 2;
    this.inviting.forEach(({ part, y }) => {
      part.setY(y - lift);
    });
  }

  destroy(): void {
    this.parts.forEach((part) => {
      part.destroy();
    });
    this.parts.length = 0;
    this.inviting.length = 0;
  }

  /** Everything the cursor can be on. While a card asks, there is only its answer. */
  private get targets(): readonly Target[] {
    const { cards } = this.layout;
    const { asking } = this;
    const asked = asking === undefined ? undefined : cards[asking];
    if (asking !== undefined && asked) {
      return [
        { ...asked.erase, kind: 'erase', slot: asking },
        { ...asked.bin, kind: 'keep', slot: asking },
      ];
    }
    return cards.flatMap((card, slot): Target[] => [
      { ...card, kind: 'start', slot },
      ...(this.games[slot] ? [{ ...card.bin, kind: 'ask', slot } as const] : []),
    ]);
  }

  private choose({ kind, slot }: Pick<Target, 'kind' | 'slot'>): TitleChoice | undefined {
    this.asking = kind === 'ask' ? slot : undefined;
    // Whoever only presses on keeps the game.
    this.cursor = { kind: kind === 'ask' ? 'keep' : 'start', slot };
    return kind === 'start' || kind === 'erase' ? { kind, slot } : undefined;
  }

  private isUnderCursor({ kind, slot }: Target): boolean {
    return kind === this.cursor.kind && slot === this.cursor.slot;
  }

  private draw(isTouch: boolean): void {
    this.destroy();
    const { logo, hasLogoAboveCards, play, cards } = this.layout;
    if (!this.isChoosing) {
      this.add(logo, 'logo', 0);
      const key = this.addPanel(play, 'key');
      const icon = this.add({ x: play.x + (play.width - ICON) / 2, y: play.y + 6 }, 'title', TITLE_FRAMES.play);
      this.inviting.push({ part: key, y: key.y }, { part: icon, y: icon.y });
      if (!isTouch) this.addSpaceKey(play);
      return;
    }
    const { width, height, menuZoom } = this.frame;
    this.parts.push(
      this.scene.add.rectangle(0, 0, Math.ceil(width / menuZoom), Math.ceil(height / menuZoom), SHADE, SHADE_ALPHA).setOrigin(0),
    );
    if (hasLogoAboveCards) this.add(logo, 'logo', 0);
    cards.forEach((card, slot) => {
      this.drawCard(card, slot);
    });
    const last = cards.at(-1);
    if (isTouch) return;
    if (last) this.addSpaceKey(last);
    this.targets.forEach((target) => {
      if (this.isUnderCursor(target)) this.addPanel(target, 'cursor');
    });
  }

  private drawCard(card: SlotCard, slot: number): void {
    const game = this.games[slot];
    this.addPanel(card, game ? 'key' : 'hollow');
    this.addText(String(slot + 1), on(card, PLACES.number), NUMBER_COLOR);
    if (!game) {
      this.add(on(card, PLACES.hero), 'hero', HERO_WALK_FRAMES.down[0]).setTint(HOLLOW_COLOR).setTintMode(Phaser.TintModes.FILL);
      this.addText(NEW_GAME, on(card, PLACES.text), TEXT_COLOR);
      return;
    }
    const { x, y } = on(card, PLACES.hero);
    this.parts.push(this.scene.add.image(x, y, `portrait-${String(slot)}`).setOrigin(0));
    if (slot === this.asking) {
      const bin = this.add(on(card, { x: PLACES.gear.x, y: 9 }), 'title', TITLE_FRAMES.bin);
      this.addText('?', { x: bin.x + ICON + 1, y: bin.y + 1 }, TEXT_COLOR);
      this.addButton(card.erase, TITLE_FRAMES.check);
      this.addButton(card.bin, TITLE_FRAMES.cross);
      return;
    }
    this.drawProgress(card, game);
    this.addButton(card.bin, TITLE_FRAMES.bin);
  }

  /** What the hero carries and how rich he is, like beside the hearts. */
  private drawProgress(card: SlotCard, { gear, score }: SavedGame): void {
    [gear.weapon, gear.shield, gear.item].forEach((kind, index) => {
      if (!kind) return;
      const { sheet, frame } = GEAR_ICONS[kind];
      this.add(on(card, { x: PLACES.gear.x + index * ICON, y: PLACES.gear.y }), sheet, frame);
    });
    this.add(on(card, PLACES.coins), 'objects', OBJECT_FRAMES.coin[0]);
    Array.from(String(Math.min(score, 10 ** DIGITS - 1)), Number).forEach((digit, index) => {
      const x = PLACES.coins.x + ICON - 2 + index * DIGIT_SPACING;
      this.add(on(card, { x, y: PLACES.coins.y }), 'objects', DIGIT_FRAMES[digit] ?? DIGIT_FRAMES[0]);
    });
  }

  private addButton(area: Area, frame: number): void {
    this.addPanel(area, 'key');
    this.add({ x: area.x + 4, y: area.y + 3 }, 'title', frame);
  }

  private addSpaceKey({ x, y, width, height }: Area): void {
    this.add({ x: x + (width - ICON) / 2, y: y + height + KEY_GAP }, 'items', ITEM_FRAMES.spaceKey);
  }

  private addText(text: string, { x, y }: Point, color: number): void {
    layoutText(text).forEach((glyph) => {
      this.add({ x: x + glyph.x, y }, glyph.sheet, glyph.frame).setTint(color);
    });
  }

  private addPanel(area: Area, frame: PanelFrame): Phaser.GameObjects.NineSlice {
    const panel = addPanel(this.scene, area, frame);
    this.parts.push(panel);
    return panel;
  }

  private add({ x, y }: Point, sheet: SheetName, frame: number): Phaser.GameObjects.Image {
    const image = this.scene.add.image(x, y, SHEETS[sheet].key, frame).setOrigin(0);
    this.parts.push(image);
    return image;
  }
}

function on(card: Area, { x, y }: Point): Point {
  return { x: card.x + x, y: card.y + y };
}
