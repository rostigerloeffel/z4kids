import Phaser from 'phaser';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { DIGIT_FRAMES, HERO_WALK_FRAMES, OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { CARD_FRAMES, GEAR_ICONS, TITLE_FRAMES } from '../../content/tilesets/z4kids';
import { contains, type Area, type Direction, type Point } from '../../core/place';
import type { SavedGame } from '../../core/save';
import { PLAIN } from '../../core/wardrobe';
import type { Device } from '../input/device';
import { DEFAULT_FRAME, menuArea, type Frame } from './frame';
import { keyPicture } from './keys';
import { nextArea, widen } from './inventory-layout';
import { drawPortrait } from './outfit';
import { addNineSlice, addPanel, type PanelFrame } from './sprites';
import { layoutText, LETTER_LINE } from './text-layout';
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

const HOLLOW_COLOR = 0x8a7662;
const TEXT_COLOR = 0x46343a;
const NUMBER_COLOR = 0xa03c28;
const NEW_GAME = ['Neues', 'Spiel'] as const;
const CARD_CORNER = 8;
const ICON = 16;
const DIGITS = 3;
const DIGIT_SPACING = 11;
/** Places on a card, counted from its corner. `asking` is what it shows while it asks whether the game should go. */
const WIDE = {
  number: { x: 9, y: 12 }, hero: { x: 17, y: 2 }, gear: { x: 35, y: 4 }, coins: { x: 35, y: 19 }, text: { x: 40, y: 12 },
  asking: { hero: { x: 17, y: 2 }, bin: { x: 36, y: 12 } },
};
const TALL: typeof WIDE = {
  number: { x: 9, y: 7 }, hero: { x: 20, y: 5 }, gear: { x: 12, y: 38 }, coins: { x: 12, y: 54 }, text: { x: 0, y: 40 },
  asking: { hero: { x: 14, y: 34 }, bin: { x: 34, y: 45 } },
};
/** The key invites to press it, one pixel up and down. */
const BOB_SECONDS = 0.5;
const KEY_GAP = 2;

type Part = Phaser.GameObjects.Image | Phaser.GameObjects.NineSlice;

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
  layout: TitleLayout;
  private games: Games;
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
    if (from) this.cursor = nextArea(targets, from, direction);
  }

  /** The key for going back keeps the game that is asked about. */
  cancel(): void {
    if (this.asking !== undefined) this.choose({ kind: 'keep', slot: this.asking });
  }

  /** The confirming key chooses what the cursor is on. */
  confirm(): TitleChoice | undefined {
    return this.choose(this.cursor);
  }

  /** A tap at a point of the screen. */
  tap(point: Point): TitleChoice | undefined {
    const at = { x: point.x / this.frame.zoom, y: point.y / this.frame.zoom };
    // The buttons lie on the cards, so they come first.
    const { targets } = this;
    const hit =
      targets.find((target) => target.kind !== 'start' && contains(widen(target), at)) ??
      targets.find((target) => contains(target, at));
    if (hit) return this.choose(hit);
    this.cancel();
    return undefined;
  }

  render(device: Device, seconds: number): void {
    const shown = [this.asking, this.cursor.kind, this.cursor.slot, device].join(' ');
    if (shown !== this.shown) {
      this.shown = shown;
      this.draw(device);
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

  private draw(device: Device): void {
    this.destroy();
    const { logo, cards, isRow } = this.layout;
    if (logo) this.add(logo, logo.isLarge ? 'largeLogo' : 'logo', 0);
    cards.forEach((card, slot) => {
      this.drawCard(card, slot, device !== 'touch' && this.cursor.slot === slot);
    });
    if (device === 'touch') return;
    // The key shows below the chosen card, below the last one if they lie on top of each other.
    const keyCard = isRow ? cards[this.cursor.slot] : cards.at(-1);
    if (keyCard) this.addConfirmKey(keyCard, device);
    // The golden frame already shows a chosen card.
    this.targets.forEach((target) => {
      if (target.kind !== 'start' && this.isUnderCursor(target)) this.addPanel(target, 'cursor');
    });
  }

  private drawCard(card: SlotCard, slot: number, isChosen: boolean): void {
    const game = this.games[slot];
    const places = this.layout.isRow ? TALL : WIDE;
    const look = isChosen ? 'chosen' : game ? 'saved' : 'free';
    this.parts.push(addNineSlice(this.scene, card, 'titleCards', CARD_FRAMES[look], CARD_CORNER));
    const isAsking = slot === this.asking;
    if (!isAsking || !this.layout.isRow) this.addText(String(slot + 1), on(card, places.number), NUMBER_COLOR);
    if (!game) {
      const hero = this.layout.isRow ? { x: (card.width - ICON) / 2, y: places.hero.y } : places.hero;
      this.add(on(card, hero), 'hero', HERO_WALK_FRAMES.down[0]).setTint(HOLLOW_COLOR).setTintMode(Phaser.TintModes.FILL);
      this.addNewGame(card, places.text);
      return;
    }
    const { x, y } = on(card, isAsking ? places.asking.hero : places.hero);
    this.parts.push(this.scene.add.image(x, y, `portrait-${String(slot)}`).setOrigin(0));
    if (isAsking) {
      const bin = this.add(on(card, places.asking.bin), 'title', TITLE_FRAMES.bin);
      this.addText('?', { x: bin.x + ICON, y: bin.y + 1 }, TEXT_COLOR);
      this.addButton(card.erase, TITLE_FRAMES.check);
      this.addButton(card.bin, TITLE_FRAMES.cross);
      return;
    }
    this.drawProgress(card, places, game);
    this.addButton(card.bin, TITLE_FRAMES.bin);
  }

  /** In two lines on a tall card. */
  private addNewGame(card: SlotCard, place: Point): void {
    if (!this.layout.isRow) {
      this.addText(NEW_GAME.join(' '), on(card, place), TEXT_COLOR);
      return;
    }
    NEW_GAME.forEach((word, line) => {
      const last = layoutText(word).at(-1);
      const width = last ? last.x + last.width : 0;
      this.addText(word, on(card, { x: Math.round((card.width - width) / 2), y: place.y + line * LETTER_LINE }), TEXT_COLOR);
    });
  }

  /** What the hero carries and how rich he is, like beside the hearts. */
  private drawProgress(card: SlotCard, places: typeof WIDE, { gear, score }: SavedGame): void {
    [gear.weapon, gear.shield, gear.item].forEach((kind, index) => {
      if (!kind) return;
      const { sheet, frame } = GEAR_ICONS[kind];
      this.add(on(card, { x: places.gear.x + index * ICON, y: places.gear.y }), sheet, frame);
    });
    this.add(on(card, places.coins), 'objects', OBJECT_FRAMES.coin[0]);
    Array.from(String(Math.min(score, 10 ** DIGITS - 1)), Number).forEach((digit, index) => {
      const x = places.coins.x + ICON - 2 + index * DIGIT_SPACING;
      this.add(on(card, { x, y: places.coins.y }), 'objects', DIGIT_FRAMES[digit] ?? DIGIT_FRAMES[0]);
    });
  }

  private addButton(area: Area, frame: number): void {
    this.addPanel(area, 'key');
    this.add({ x: area.x + 4, y: area.y + 3 }, 'title', frame);
  }

  private addConfirmKey({ x, y, width, height }: Area, device: Device): void {
    const { sheet, frame } = keyPicture(device, 'use');
    const key = this.add({ x: x + (width - ICON) / 2, y: y + height + KEY_GAP }, sheet, frame);
    this.inviting.push({ part: key, y: key.y });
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
