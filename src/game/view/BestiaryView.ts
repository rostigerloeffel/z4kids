import type Phaser from 'phaser';
import { BALANCING } from '../../content/balancing';
import { BESTIARY, HAUNT_SYMBOLS, HAUNTS } from '../../content/bestiary';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { BESTIARY_FRAMES, bossFrame, CHECK_FRAME, hasBossLook, ITEM_FRAMES, MENU_FRAMES, portraitFrames } from '../../content/tilesets/z4kids';
import { isGenerous, isMastered } from '../../core/bestiary';
import { isBoss } from '../../core/bosses';
import { contains, type Area, type Direction, type MonsterKind, type Point } from '../../core/place';
import type { Kills } from '../../core/state';
import type { Device } from '../input/device';
import { layoutBestiary, type BestiaryLayout } from './bestiary-layout';
import { DEFAULT_FRAME, menuArea, type Frame } from './frame';
import { keyPicture } from './keys';
import { nextArea, widen } from './inventory-layout';
import { addPanel, type PanelFrame } from './sprites';
import { layoutText, LETTER_LINE } from './text-layout';

const SHADE = 0x0c0a18;
const SHADE_ALPHA = 0.62;
const PORTRAIT = 24;
const BOSS = 48;
const STAR = 16;
const SMALL_STAR = 10;
const SYMBOL = 16;
const NAME_COLOR = 0xa03c28;
const TEXT_COLOR = 0x46343a;
/** Between a symbol and its name, and between two places. */
const SPACES = { word: 2, place: 5 };
/** One field per victory on the way to the star, like stamps on a card. */
const STAMP = { size: 5, gap: 1, columns: 5, edge: 0x46343a, full: 0xf4c850, empty: 0xc8b49c };
const MOST = 999;
const { combat } = BALANCING;

/**
 * A book with every monster at its fixed place, whoever has never been defeated only as a dark outline. The chosen card tells
 * where it lives, and after the first victory also its name, its story and how often it has been defeated.
 */
export class BestiaryView {
  private readonly scene: Phaser.Scene;
  private readonly images: (Phaser.GameObjects.Image | Phaser.GameObjects.NineSlice | Phaser.GameObjects.Rectangle)[] = [];
  private frame: Frame = DEFAULT_FRAME;
  private layout: BestiaryLayout = layoutBestiary(menuArea(DEFAULT_FRAME), BESTIARY.length);
  private chosen = 0;
  private shown?: string | undefined;
  isOpen = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  setFrame(frame: Frame): void {
    this.frame = frame;
    this.layout = layoutBestiary(menuArea(frame), BESTIARY.length);
    this.shown = undefined;
  }

  /** At the page where it was closed. */
  open(): void {
    this.isOpen = true;
  }

  close(): void {
    this.isOpen = false;
    this.shown = undefined;
    this.clear();
  }

  move(direction: Direction): void {
    const { cards } = this.layout;
    const from = cards[this.chosen];
    if (from) this.chosen = cards.indexOf(nextArea(cards, from, direction));
  }

  /** A tap at a point of the screen chooses a card or closes the book. */
  tap(point: Point): 'close' | undefined {
    const at = { x: point.x / this.frame.zoom, y: point.y / this.frame.zoom };
    const { cards, detail, panel, done } = this.layout;
    if (contains(done, at)) return 'close';
    const card = cards.findIndex((area) => contains(widen(area), at));
    if (card >= 0) this.chosen = card;
    return contains(detail, at) || contains(panel, at) ? undefined : 'close';
  }

  /** The world stands still meanwhile, so nobody is defeated while the book is open. */
  render(kills: Kills, device: Device): void {
    if (!this.isOpen) return;
    const shown = [this.chosen, device].join(' ');
    if (shown === this.shown) return;
    this.shown = shown;
    this.draw(kills, device);
  }

  private draw(kills: Kills, device: Device): void {
    this.clear();
    const { width, height, zoom } = this.frame;
    const { detail, panel, cards, done } = this.layout;
    this.images.push(this.scene.add.rectangle(0, 0, Math.ceil(width / zoom), Math.ceil(height / zoom), SHADE, SHADE_ALPHA).setOrigin(0));
    this.addPanel(detail, 'panel');
    this.addPanel(panel, 'panel');
    BESTIARY.forEach(({ id }, index) => {
      const card = cards[index];
      if (!card) return;
      const isKnown = kills[id] !== undefined;
      this.addPanel(card, isKnown ? 'key' : 'hollow');
      const { picture, outline } = portraitFrames(id);
      const edge = Math.floor((card.width - PORTRAIT) / 2);
      // A key has a thick lower edge.
      this.add(card.x + edge, card.y + edge - (isKnown ? 1 : 0), 'bestiary', isKnown ? picture : outline);
      if (isMastered({ kills }, id, BALANCING)) {
        this.add(card.x + card.width - SMALL_STAR, card.y, 'haunts', BESTIARY_FRAMES.smallStar);
      }
      if (index === this.chosen) this.addPanel(card, 'cursor');
    });
    this.drawDetail(kills);

    const button = { x: done.x + Math.floor((done.width - 24) / 2), y: done.y + Math.floor((done.height - 24) / 2) };
    if (device === 'touch') {
      this.add(button.x, button.y, 'menu', MENU_FRAMES.key);
      this.add(button.x + 1, button.y, 'goods', CHECK_FRAME);
    } else {
      const { sheet, frame } = keyPicture(device, 'bag');
      this.add(button.x + 4, button.y + 4, sheet, frame);
    }
  }

  private drawDetail(kills: Kills): void {
    const card = BESTIARY[this.chosen];
    if (!card) return;
    const { picture, name, haunts, story } = this.layout;
    const count = kills[card.id];
    this.drawPicture(card.id, picture, count !== undefined);
    this.write(count === undefined ? '???' : card.name, name, NAME_COLOR);
    let { x } = haunts;
    for (const haunt of card.haunts) {
      const { sheet, frame } = HAUNT_SYMBOLS[haunt];
      this.add(x, haunts.y, sheet, frame);
      x += SYMBOL + SPACES.word;
      x += this.write(HAUNTS[haunt].name, { x, y: haunts.y + 1 }, TEXT_COLOR) + SPACES.place;
    }
    if (count === undefined) return;
    this.write(card.story, story, TEXT_COLOR, story.width);
    this.drawVictories(card.id, count, isMastered({ kills }, card.id, BALANCING));
    if (isMastered({ kills }, card.id, BALANCING)) {
      // Close to the monster, which stands in the middle of the picture.
      const isLarge = picture.width > PORTRAIT;
      const right = picture.x + (picture.width + PORTRAIT) / 2;
      const top = picture.y + (picture.height - PORTRAIT) / 2;
      if (isLarge) this.add(right - STAR / 4, top - STAR / 2, 'haunts', BESTIARY_FRAMES.star);
      else this.add(right - SMALL_STAR, top, 'haunts', BESTIARY_FRAMES.smallStar);
    }
  }

  /** Bosses are only as large as outside where there is room for it. */
  private drawPicture(kind: MonsterKind, area: Area, isKnown: boolean): void {
    if (isKnown && area.width >= BOSS && hasBossLook(kind)) {
      this.add(area.x, area.y, 'bosses', bossFrame(kind, 0, 'step'));
      return;
    }
    const { picture, outline } = portraitFrames(kind);
    const edge = (area.width - PORTRAIT) / 2;
    this.add(area.x + edge, area.y + edge, 'bestiary', isKnown ? picture : outline);
  }

  /** How often it has been defeated, and the stamps on the way to the star. Then the sword, or heart and coin, show what it is good for. */
  private drawVictories(kind: MonsterKind, count: number, hasStar: boolean): void {
    const { x, y, width, isLevel } = this.layout.victories;
    const total = `${String(Math.min(MOST, count))}x`;
    const stampsWidth = STAMP.columns * (STAMP.size + STAMP.gap) - STAMP.gap;
    if (isLevel) {
      // Right-aligned, the number before the stamps.
      const right = x + width - stampsWidth;
      const letters = layoutText(total).at(-1);
      this.write(total, { x: right - SPACES.place - (letters ? letters.x + letters.width : 0), y }, NAME_COLOR);
    } else {
      this.write(total, { x, y }, NAME_COLOR);
    }
    const at = isLevel ? { x: x + width - stampsWidth, y: y + 1 } : { x, y: y + LETTER_LINE + 2 };
    if (isBoss({ kind }, BALANCING)) return;
    if (!hasStar) {
      for (let index = 0; index < combat.masteryAfter; index++) this.addStamp(at, index, index < count);
      return;
    }
    if (isGenerous({ kills: { [kind]: count } }, kind, BALANCING)) {
      this.add(at.x - 1, at.y - 3, 'objects', OBJECT_FRAMES.heart[0]);
      this.add(at.x + SYMBOL - 1, at.y - 3, 'objects', OBJECT_FRAMES.coin[0]);
      return;
    }
    this.add(at.x, at.y - 3, 'items', ITEM_FRAMES.sword);
    this.write('-1', { x: at.x + SYMBOL + 1, y: at.y - 1 }, NAME_COLOR);
  }

  private addStamp({ x, y }: Point, index: number, isFull: boolean): void {
    const { size, gap, columns, edge, full, empty } = STAMP;
    const left = x + (index % columns) * (size + gap);
    const top = y + Math.floor(index / columns) * (size + gap);
    this.images.push(
      this.scene.add.rectangle(left, top, size, size, edge).setOrigin(0),
      this.scene.add.rectangle(left + 1, top + 1, size - 2, size - 2, isFull ? full : empty).setOrigin(0),
    );
  }

  /** Returns the width of the text. */
  private write(text: string, { x, y }: Point, color: number, maxWidth?: number): number {
    const letters = layoutText(text, undefined, 0, maxWidth);
    letters.forEach((glyph) => {
      this.add(x + glyph.x, y + glyph.line * LETTER_LINE - 1, glyph.sheet, glyph.frame).setTint(color);
    });
    return Math.max(...letters.map((glyph) => glyph.x + glyph.width));
  }

  private addPanel(area: Area, frame: PanelFrame): void {
    this.images.push(addPanel(this.scene, area, frame));
  }

  private add(x: number, y: number, sheet: SheetName, frame: number): Phaser.GameObjects.Image {
    const image = this.scene.add.image(x, y, SHEETS[sheet].key, frame).setOrigin(0);
    this.images.push(image);
    return image;
  }

  private clear(): void {
    this.images.forEach((image) => {
      image.destroy();
    });
    this.images.length = 0;
  }
}
