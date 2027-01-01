import type Phaser from 'phaser';
import { ALBUMS, cardOf } from '../../content/collections';
import { isPersonId, personOf, type PersonId } from '../../content/people';
import { isStoryLine, speakerOf, STORY_LINES } from '../../content/story';
import { SHEETS } from '../../content/tilesets';
import { PANEL } from '../../content/tilesets/armm1998';
import { CHECK_FRAME } from '../../content/tilesets/z4kids';
import { carriedGoods, collectionOf } from '../../core/collecting';
import { isMet } from '../../core/deeds';
import type { Place } from '../../core/place';
import type { GameState, SimulationConfig } from '../../core/state';
import { DEFAULT_FRAME, type Frame } from './frame';
import { addItem, talkKeyFrame } from './sprites';
import { layoutText, LINE_HEIGHT, textOf, type PlacedGlyph } from './text-layout';

/** Lies above hearts and coins. */
const DIALOG_DEPTH = 200_000;
const MARGIN = 6;
/** Space below the position of a villager. */
const FEET = 14;
const PADDING = 13;
const NAME_HEIGHT = 15;
const NAME_COLOR = 0xa03c28;
const TEXT_COLOR = 0x46343a;
const PANEL_FRAME = 'panel';

interface Speech {
  readonly name: string;
  readonly text: string;
  /** The companion has none. */
  readonly id?: PersonId;
  /** So many of the wanted items are in the bag. */
  readonly carried: number;
  /** What a sale has brought in. */
  readonly coins?: number | undefined;
  /** Position of the speaker in the world. */
  readonly y: number;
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
    return isStoryLine(line) ? { name: speakerOf(line), text: STORY_LINES[line], carried: 0, y: state.player.y } : undefined;
  }
  if (talk.part === 'catch') {
    const card = cardOf(talk.species);
    const { discovery } = ALBUMS[collectionOf(card ?? {})];
    return { name: card?.name ?? '', text: discovery, carried: 0, coins: config.collecting.firstCatchCoins, y: state.player.y };
  }
  const { id, position } = place?.villagers[talk.villager] ?? {};
  if (id === undefined || !position || !isPersonId(id)) return undefined;
  const { name, quest } = personOf(id);
  const carried = quest && talk.part === 'ask' ? carriedGoods(state, quest.kind, config) : 0;
  return { name, text: textOf(id, talk, (condition) => isMet(condition, state)), id, carried, coins: talk.coins, y: state.villagers[talk.villager]?.y ?? position.y };
}

/** Panel with name and text. Stays until the child continues. */
export class DialogView {
  private readonly scene: Phaser.Scene;
  private images: Phaser.GameObjects.Image[] = [];
  /** Prompts to continue as soon as that is possible. */
  private next?: Phaser.GameObjects.Image;
  private shown?: string;
  private frame: Frame = DEFAULT_FRAME;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const texture = scene.textures.get(SHEETS.font.key);
    if (!texture.has(PANEL_FRAME)) {
      texture.add(PANEL_FRAME, 0, PANEL.x, PANEL.y, PANEL.width, PANEL.height);
    }
  }

  /** An open panel is drawn again at its new place. */
  setFrame(frame: Frame): void {
    this.frame = frame;
    this.clear();
    this.shown = undefined;
  }

  render(state: GameState, config: SimulationConfig, isTouch: boolean, toOverlayY: (y: number) => number): void {
    const { talk } = state;
    const speech = talk && speechOf(state, talk, config.places[state.place], config);
    const key = speech && `${speech.name} ${speech.text}`;
    if (key !== this.shown) {
      this.clear();
      this.shown = key;
      if (speech) this.open(speech, toOverlayY(speech.y));
    }
    this.next?.setFrame(talkKeyFrame(isTouch)).setVisible(talk?.remaining === 0);
  }

  private open({ name, text, id, carried, coins }: Speech, speakerY: number): void {
    const { width, height, overlayZoom, coveredBottom, buttonsBottom, insets } = this.frame;
    const left = Math.round((width / overlayZoom - PANEL.width) / 2);
    const hidden = coveredBottom + Math.max(buttonsBottom, insets.bottom);
    const low = Math.floor((height - hidden) / overlayZoom) - PANEL.height - MARGIN;
    // The panel never covers the one who is speaking.
    const top = speakerY + FEET > low ? Math.ceil(insets.top / overlayZoom) + MARGIN : low;
    this.add(left, top, SHEETS.font.key, PANEL_FRAME);

    const x = left + PADDING;
    const y = top + PADDING - 4;
    layoutText(name, id).forEach((glyph) => {
      this.addGlyph(glyph, x, y, NAME_COLOR);
    });
    layoutText(text, id, coins).forEach((glyph) => {
      this.addGlyph(glyph, x, y + NAME_HEIGHT, TEXT_COLOR);
      if (glyph.wish !== undefined && glyph.wish < carried) {
        this.addGlyph({ ...glyph, frame: CHECK_FRAME }, x, y + NAME_HEIGHT, TEXT_COLOR);
      }
    });
    this.next = addItem(
      this.scene,
      { x: left + PANEL.width - PADDING - 8, y: top + PADDING + 4 },
      'spaceKey',
    )
      .setDepth(DIALOG_DEPTH + 1);
  }

  private addGlyph({ sheet, frame, x, line }: PlacedGlyph, left: number, top: number, color: number): void {
    const image = this.add(left + x, top + line * LINE_HEIGHT, SHEETS[sheet].key, frame);
    if (sheet === 'letters') image.setTint(color);
  }

  private add(x: number, y: number, key: string, frame: string | number): Phaser.GameObjects.Image {
    const image = this.scene.add
      .image(x, y, key, frame)
      .setOrigin(0)
      .setDepth(DIALOG_DEPTH);
    this.images.push(image);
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
