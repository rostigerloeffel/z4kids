import type Phaser from 'phaser';
import { SCREEN } from '../../content/balancing';
import { isPersonId, personOf } from '../../content/people';
import { SHEETS } from '../../content/tilesets';
import { PANEL } from '../../content/tilesets/armm1998';
import { CHECK_FRAME } from '../../content/tilesets/z4kids';
import type { GameState, SimulationConfig } from '../../core/state';
import { addItem } from './sprites';
import { layoutText, LINE_HEIGHT, textOf, type PlacedGlyph } from './text-layout';

/** Liegt über der Anzeige am Rand. */
const DIALOG_DEPTH = 200_000;
const MARGIN = 6;
const PADDING = 13;
const NAME_HEIGHT = 15;
const NAME_COLOR = 0xa03c28;
const TEXT_COLOR = 0x46343a;
const PANEL_FRAME = 'panel';

/** Rahmen mit Namen und Text. Bleibt stehen, bis das Kind weiterdrückt. */
export class DialogView {
  private readonly scene: Phaser.Scene;
  private images: Phaser.GameObjects.Image[] = [];
  /** Fordert zum Weiterdrücken auf, sobald es geht. */
  private next?: Phaser.GameObjects.Image;
  private shown?: string;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const texture = scene.textures.get(SHEETS.font.key);
    if (!texture.has(PANEL_FRAME)) {
      texture.add(PANEL_FRAME, 0, PANEL.x, PANEL.y, PANEL.width, PANEL.height);
    }
  }

  render(state: GameState, { places }: SimulationConfig): void {
    const { talk } = state;
    const villager = talk && places[state.place]?.villagers[talk.villager];
    const key = villager && `${villager.id} ${talk.part}`;
    if (key !== this.shown) {
      this.clear();
      this.shown = key;
      if (villager) this.open(state, villager.id, villager.position.y);
    }
    this.next?.setVisible(talk?.remaining === 0);
  }

  private open(state: GameState, id: string, villagerY: number): void {
    const { talk, bag } = state;
    if (!talk || !isPersonId(id)) return;
    const { name, quest } = personOf(id);
    const left = (SCREEN.width - PANEL.width) / 2;
    // Der Rahmen verdeckt nie, wer gerade spricht.
    const isLow = villagerY - this.scene.cameras.main.scrollY > SCREEN.height / 2;
    const top = isLow ? MARGIN : SCREEN.height - PANEL.height - MARGIN;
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
      .setScrollFactor(0)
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
      .setScrollFactor(0)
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
