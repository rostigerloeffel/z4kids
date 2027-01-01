import type Phaser from 'phaser';
import { ALBUMS, caughtIn, habitatSymbol, type Album } from '../../content/collections';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { catchFrames, CHECK_FRAME, MENU_FRAMES } from '../../content/tilesets/z4kids';
import { contains, type Area, type Direction, type Point } from '../../core/place';
import type { Device } from '../input/device';
import { layoutCollection, type CollectionLayout } from './collection-layout';
import { DEFAULT_FRAME, menuArea, type Frame } from './frame';
import { keyPicture } from './keys';
import { nextArea, widen } from './inventory-layout';
import { addPanel, type PanelFrame } from './sprites';
import { layoutText } from './text-layout';

const SHADE = 0x0c0a18;
const SHADE_ALPHA = 0.62;
const PICTURE = 24;
const SYMBOL = 16;
const NAME_COLOR = 0xa03c28;
/** Distance between picture, symbols and name. */
const SPACE = 4;
/** Height of the letters without the empty rows of their pictures. */
const NAME_HEIGHT = 12;

/**
 * A book with every species of a collection at its fixed place, what is missing only as a dark outline. The chosen card tells
 * its name and where it lives. For a missing one the habitats are shown as well, so a child knows where to look.
 */
export class CollectionView {
  private readonly scene: Phaser.Scene;
  private readonly images: (Phaser.GameObjects.Image | Phaser.GameObjects.NineSlice | Phaser.GameObjects.Rectangle)[] = [];
  private frame: Frame = DEFAULT_FRAME;
  private shownAlbum: Album = ALBUMS.fish;
  private layout: CollectionLayout = layoutCollection(menuArea(DEFAULT_FRAME), ALBUMS.fish.cards.length);
  private chosen = 0;
  private shown?: string | undefined;
  isOpen = false;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  /** The one that is or was open. */
  get album(): Album {
    return this.shownAlbum;
  }

  setFrame(frame: Frame): void {
    this.frame = frame;
    this.arrange();
  }

  /** Starts with the latest catch. */
  open(album: Album, catches: readonly string[]): void {
    this.isOpen = true;
    this.shownAlbum = album;
    const latest = caughtIn(album, catches).at(-1);
    this.chosen = Math.max(0, album.cards.findIndex(({ id }) => id === latest));
    this.arrange();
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
    const card = cards.findIndex((area) => contains(widen(area), at));
    if (card >= 0) this.chosen = card;
    const isInside = contains(detail, at) || contains(panel, at);
    return contains(done, at) || !isInside ? 'close' : undefined;
  }

  render(catches: readonly string[], device: Device): void {
    if (!this.isOpen) return;
    const shown = [this.chosen, catches.length, device].join(' ');
    if (shown === this.shown) return;
    this.shown = shown;
    this.draw(catches, device);
  }

  private arrange(): void {
    this.layout = layoutCollection(menuArea(this.frame), this.album.cards.length);
    this.shown = undefined;
  }

  private draw(catches: readonly string[], device: Device): void {
    this.clear();
    const { width, height, zoom } = this.frame;
    const { detail, panel, cards, done } = this.layout;
    this.images.push(this.scene.add.rectangle(0, 0, Math.ceil(width / zoom), Math.ceil(height / zoom), SHADE, SHADE_ALPHA).setOrigin(0));
    this.addPanel(detail, 'panel');
    this.addPanel(panel, 'panel');
    this.album.cards.forEach(({ id }, index) => {
      const card = cards[index];
      if (!card) return;
      const isCaught = catches.includes(id);
      this.addPanel(card, isCaught ? 'key' : 'hollow');
      const { picture, outline } = catchFrames(id);
      const edge = Math.floor((card.width - PICTURE) / 2);
      // A key has a thick lower edge.
      this.add(card.x + edge, card.y + edge - (isCaught ? 1 : 0), 'catches', isCaught ? picture : outline);
      if (index === this.chosen) this.addPanel(card, 'cursor');
    });
    this.drawDetail(detail, catches);

    const button = { x: done.x + (done.width - 24) / 2, y: done.y + (done.height - 24) / 2 };
    if (device === 'touch') {
      this.add(button.x, button.y, 'menu', MENU_FRAMES.key);
      this.add(button.x + 1, button.y, 'goods', CHECK_FRAME);
    } else {
      const { sheet, frame } = keyPicture(device, 'bag');
      this.add(button.x + 4, button.y + 4, sheet, frame);
    }
  }

  /** Picture and habitats side by side, below them the name as soon as it is known. */
  private drawDetail({ x, y, width, height }: Area, catches: readonly string[]): void {
    const card = this.album.cards[this.chosen];
    if (!card) return;
    const { id, name, habitats } = card;
    const isCaught = catches.includes(id);
    const letters = layoutText(isCaught ? name : '???');
    const line = PICTURE + SPACE + habitats.length * (SYMBOL + 2);
    const left = x + Math.floor((width - line) / 2);
    const top = y + Math.floor((height - PICTURE - SPACE - NAME_HEIGHT) / 2);
    const { picture, outline } = catchFrames(id);
    this.add(left, top, 'catches', isCaught ? picture : outline);
    habitats.forEach((habitat, index) => {
      const symbolX = left + PICTURE + SPACE + 2 + index * (SYMBOL + 2);
      const { sheet, frame } = habitatSymbol(habitat);
      this.add(symbolX, top + (PICTURE - SYMBOL) / 2, sheet, frame);
    });
    const end = letters.at(-1);
    const nameLeft = x + Math.floor((width - (end ? end.x + end.width : 0)) / 2);
    letters.forEach(({ sheet, frame, x: offset }) => {
      this.add(nameLeft + offset, top + PICTURE + SPACE - 1, sheet, frame).setTint(NAME_COLOR);
    });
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
