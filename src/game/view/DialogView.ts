import type Phaser from 'phaser';
import { ALBUMS, cardOf } from '../../content/collections';
import { isPersonId, personOf, type PersonId } from '../../content/people';
import { GUIDE_NAME, isStoryLine, speakerOf, STORY_LINES } from '../../content/story';
import { SHEETS } from '../../content/tilesets';
import { CHECK_FRAME } from '../../content/tilesets/z4kids';
import { carriedGoods, collectionOf } from '../../core/collecting';
import { isMet } from '../../core/deeds';
import type { Place } from '../../core/place';
import type { GameState, SimulationConfig } from '../../core/state';
import type { Device } from '../input/device';
import { DIALOG_PADDING, layoutDialog, NAME_HEIGHT, pagesIn, type DialogLayout } from './dialog-layout';
import { DEFAULT_FRAME, type Frame } from './frame';
import { addPaper } from './paper';
import { showKey } from './keys';
import { addItem } from './sprites';
import { layoutText, LINE_HEIGHT, textOf, type PlacedGlyph } from './text-layout';

/** Lies above hearts and coins. */
const DIALOG_DEPTH = 200_000;
const NAME_COLOR = 0xa03c28;
const TEXT_COLOR = 0x46343a;

interface Speech {
  readonly name: string;
  readonly text: string;
  /** The companion has none. */
  readonly id?: PersonId;
  /** So many of the wanted items are in the bag. */
  readonly carried: number;
  /** What a sale has brought in. */
  readonly coins?: number | undefined;
}

function speechOf(
  state: GameState,
  talk: NonNullable<GameState['talk']>,
  place: Place | undefined,
  config: SimulationConfig,
): Speech | undefined {
  if (talk.part === 'tale') {
    const [line = ''] = talk.lines;
    // The companion flies beside the hero.
    return isStoryLine(line) ? { name: speakerOf(line), text: STORY_LINES[line], carried: 0 } : undefined;
  }
  if (talk.part === 'tip') return { name: GUIDE_NAME, text: talk.text, carried: 0 };
  if (talk.part === 'catch') {
    const card = cardOf(talk.species);
    const { discovery } = ALBUMS[collectionOf(card ?? {})];
    return { name: card?.name ?? '', text: discovery, carried: 0, coins: config.collecting.firstCatchCoins };
  }
  const { id } = place?.villagers[talk.villager] ?? {};
  if (id === undefined || !isPersonId(id)) return undefined;
  const { name, quest } = personOf(id);
  const carried = quest && talk.part === 'ask' ? carriedGoods(state, quest.kind, config) : 0;
  return { name, text: textOf(id, talk, (condition) => isMet(condition, state)), id, carried, coins: talk.coins };
}

/** Panel with name and text, equally large for everybody. Stays until the child continues. */
export class DialogView {
  private readonly scene: Phaser.Scene;
  private images: Phaser.GameObjects.Image[] = [];
  /** Prompts to continue as soon as that is possible. */
  private next?: Phaser.GameObjects.Image;
  private shown?: string;
  /** On a narrow screen a long text goes on here. */
  private page = 0;
  private pages = 1;
  private layout: DialogLayout = layoutDialog(DEFAULT_FRAME);

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** An open panel is drawn again at its new place. */
  setFrame(frame: Frame): void {
    this.layout = layoutDialog(frame);
    this.clear();
    this.shown = undefined;
    this.page = 0;
  }

  /** Shows the rest of the text. False if there is none. */
  turnPage(): boolean {
    if (this.page + 1 >= this.pages) return false;
    this.page++;
    return true;
  }

  /** `isLow` says whether the panel is at the bottom of the screen or at its top. */
  render(state: GameState, config: SimulationConfig, device: Device, isLow: boolean): void {
    const { talk } = state;
    const speech = talk && speechOf(state, talk, config.places[state.place], config);
    const text = speech && `${speech.name} ${speech.text}`;
    if (!text || !this.shown?.startsWith(text)) this.page = 0;
    const key = text && `${text} ${String(this.page)}`;
    if (key !== this.shown) {
      this.clear();
      this.shown = key;
      if (speech) this.open(speech, isLow ? this.layout.low : this.layout.high);
    }
    if (this.next) showKey(this.next, device, 'use').setVisible(talk?.remaining === 0);
  }

  private open({ name, text, id, carried, coins }: Speech, top: number): void {
    const { left, width, height, textWidth, lines } = this.layout;
    this.keep(addPaper(this.scene, { x: left, y: top, width, height }));

    const x = left + DIALOG_PADDING.x;
    const y = top + DIALOG_PADDING.top;
    layoutText(name, id).forEach((glyph) => {
      this.addGlyph(glyph, x, y, NAME_COLOR);
    });
    const pages = pagesIn(layoutText(text, id, coins, textWidth), lines);
    this.pages = pages.length;
    pages[this.page]?.forEach((glyph) => {
      this.addGlyph(glyph, x, y + NAME_HEIGHT, TEXT_COLOR);
      if (glyph.wish !== undefined && glyph.wish < carried) {
        this.addGlyph({ ...glyph, frame: CHECK_FRAME }, x, y + NAME_HEIGHT, TEXT_COLOR);
      }
    });
    this.next = addItem(this.scene, { x: left + width - DIALOG_PADDING.x - 8, y: y + 8 }, 'spaceKey').setDepth(DIALOG_DEPTH + 1);
  }

  private addGlyph({ sheet, frame, x, line }: PlacedGlyph, left: number, top: number, color: number): void {
    const image = this.keep(this.scene.add.image(left + x, top + line * LINE_HEIGHT, SHEETS[sheet].key, frame).setOrigin(0));
    if (sheet === 'letters') image.setTint(color);
  }

  private keep(image: Phaser.GameObjects.Image): Phaser.GameObjects.Image {
    this.images.push(image.setDepth(DIALOG_DEPTH));
    return image;
  }

  private clear(): void {
    this.images.forEach((image) => {
      image.destroy();
    });
    this.images = [];
    this.next?.destroy();
    this.next = undefined;
  }
}
