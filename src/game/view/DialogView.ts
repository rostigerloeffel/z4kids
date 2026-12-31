import type Phaser from 'phaser';
import { isPersonId, personOf } from '../../content/people';
import { SHEETS } from '../../content/tilesets';
import { PANEL } from '../../content/tilesets/armm1998';
import { CHECK_FRAME } from '../../content/tilesets/z4kids';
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

  render(state: GameState, { places }: SimulationConfig, isTouch: boolean, toOverlayY: (y: number) => number): void {
    const { talk } = state;
    const villager = talk && places[state.place]?.villagers[talk.villager];
    const key = villager && `${villager.id} ${talk.part}`;
    if (key !== this.shown) {
      this.clear();
      this.shown = key;
      if (villager) this.open(state, villager.id, toOverlayY(state.villagers[talk.villager]?.y ?? villager.position.y));
    }
    this.next?.setFrame(talkKeyFrame(isTouch)).setVisible(talk?.remaining === 0);
  }

  private open(state: GameState, id: string, villagerY: number): void {
    const { talk, bag } = state;
    if (!talk || !isPersonId(id)) return;
    const { name, quest } = personOf(id);
    const { width, height, overlayZoom, coveredBottom, buttonsBottom, insets } = this.frame;
    const left = Math.round((width / overlayZoom - PANEL.width) / 2);
    const hidden = coveredBottom + Math.max(buttonsBottom, insets.bottom);
    const low = Math.floor((height - hidden) / overlayZoom) - PANEL.height - MARGIN;
    // The panel never covers the one who is speaking.
    const top = villagerY + FEET > low ? Math.ceil(insets.top / overlayZoom) + MARGIN : low;
    this.add(left, top, SHEETS.font.key, PANEL_FRAME);

    const x = left + PADDING;
    const y = top + PADDING - 4;
    layoutText(name, id).forEach((glyph) => {
      this.addGlyph(glyph, x, y, NAME_COLOR);
    });
    const carried = quest && talk.part === 'ask' ? (bag[quest.kind] ?? 0) : 0;
    layoutText(textOf(id, talk.part), id).forEach((glyph) => {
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
