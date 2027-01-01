import type Phaser from 'phaser';
import { isCave, SHEETS, type SheetName } from '../../content/tilesets';
import { CHECK_FRAME, MAP_FRAMES, MENU_FRAMES, obstacleFrames } from '../../content/tilesets/z4kids';
import { storeysOf } from '../../content/world';
import type { PlaceMap } from '../../content/world/assemble';
import { isCharted } from '../../core/chart';
import { contains, type Area, type Direction, type Place, type Point } from '../../core/place';
import type { GameState, SimulationConfig } from '../../core/state';
import type { Device } from '../input/device';
import { fitChart, layoutChart, type ChartLayout } from './chart-layout';
import { heroOn, isOn, marksOn, pagesOf, type Page } from './chart-pages';
import { DEFAULT_FRAME, menuArea, type Frame } from './frame';
import { keyPicture } from './keys';
import { widen } from './inventory-layout';
import { clearRock, detailFor, drawMiniature, resample, shrink, sketchEdge, type Detail, type Pixels, type PlacedTile } from './miniature';
import { addPanel, type PanelFrame } from './sprites';

const SHADE = 0x0c0a18;
const SHADE_ALPHA = 0.62;
const PAPER = 0xf0dfb0;
/** Around everything drawn, as if the paper got a little wet. */
const PAPER_EDGE = [205, 178, 126] as const;
/** Edge of the panel that stays visible around the paper. */
const BORDER = 2;
const TEXTURE = 'chart';
const MARK = 16;
/** From this size of a tile on, large marks do not cover each other. */
const ROOMY = 2;
const BUTTON_ICON = 4;
/** The hero hops on the spot, so a child finds them at once. */
const HOP_SECONDS = 0.4;
/** Floors as a pile of slabs, the shown one is golden. */
const SLAB = { width: 14, height: 3, step: 5, color: 0xa89a96, shown: 0xf0b030 };

type Shape = Phaser.GameObjects.Image | Phaser.GameObjects.NineSlice | Phaser.GameObjects.Rectangle;

/**
 * The map draws itself while the player explores. It shows the dungeon floor by floor or one of the lands, and on
 * it the hero, closed chests, locked doors and ways underground.
 */
export class ChartView {
  private readonly scene: Phaser.Scene;
  private readonly places: Readonly<Partial<Record<string, Place>>>;
  private readonly maps: Readonly<Partial<Record<string, PlaceMap>>>;
  private readonly images: Shape[] = [];
  /** Shrunken tilesets by name and detail. */
  private readonly small = new Map<string, Pixels>();
  private frame: Frame = DEFAULT_FRAME;
  private layout: ChartLayout = layoutChart(menuArea(DEFAULT_FRAME));
  private pages: readonly Page[] = [];
  private page = 0;
  private storey = 0;
  private shown?: string | undefined;
  private hero?: { readonly image: Phaser.GameObjects.Image; readonly y: number } | undefined;
  private seconds = 0;
  isOpen = false;

  constructor(scene: Phaser.Scene, { places }: Pick<SimulationConfig, 'places'>, maps: Readonly<Partial<Record<string, PlaceMap>>>) {
    this.scene = scene;
    this.places = places;
    this.maps = maps;
  }

  setFrame(frame: Frame): void {
    this.frame = frame;
    this.layout = layoutChart(menuArea(frame));
    this.shown = undefined;
  }

  /** Starts where the player is. */
  open(state: GameState): void {
    this.isOpen = true;
    this.seconds = 0;
    this.pages = pagesOf(state, this.places, this.maps);
    this.choosePage(Math.max(0, this.pageOfHero(state)), state);
  }

  close(): void {
    this.isOpen = false;
    this.shown = undefined;
    this.clear();
  }

  /** Sideways leads to another map, up and down to another floor. */
  move(direction: Direction, state: GameState): void {
    if (direction === 'left' || direction === 'right') this.choosePage(this.page + (direction === 'left' ? -1 : 1), state);
    else this.chooseStorey(this.storey + (direction === 'up' ? 1 : -1));
  }

  /** A tap at a point of the screen chooses a map or a floor or closes the map. */
  tap(point: Point, state: GameState): 'close' | undefined {
    const at = { x: point.x / this.frame.zoom, y: point.y / this.frame.zoom };
    const isHit = (area: Area | undefined): boolean => area !== undefined && contains(widen(area), at);
    const { paper, tabs, storeys, done } = this.layout;
    const page = this.hasTabs ? this.pages.findIndex(({ tab }) => isHit(tabs[tab])) : -1;
    const storey = this.floors.length > 1 ? this.floors.findIndex((_, index) => isHit(storeys[index])) : -1;
    if (page >= 0) this.choosePage(page, state);
    else if (storey >= 0) this.chooseStorey(storey);
    else if (contains(done, at) || !contains(paper, at)) return 'close';
    return undefined;
  }

  render(state: GameState, device: Device, seconds: number): void {
    if (!this.isOpen) return;
    const shown = [this.page, this.storey, device].join(' ');
    if (shown !== this.shown) {
      this.shown = shown;
      this.draw(state, device);
    }
    this.seconds += seconds;
    const hop = Math.floor(this.seconds / HOP_SECONDS) % 2;
    this.hero?.image.setY(this.hero.y - hop);
  }

  private get hasTabs(): boolean {
    return this.pages.length > 1;
  }

  private get floors(): Page['storeys'] {
    return this.pages[this.page]?.storeys ?? [];
  }

  private pageOfHero(state: GameState): number {
    return this.pages.findIndex(({ place }) => heroOn(state, place, this.places));
  }

  private choosePage(index: number, state: GameState): void {
    const page = this.pages[index];
    if (!page) return;
    this.page = index;
    const hero = heroOn(state, page.place, this.places);
    const ownFloor = page.storeys.findIndex(({ area }) => hero && isOn(area, hero));
    this.storey = ownFloor >= 0 ? ownFloor : Math.max(0, page.storeys.findIndex(({ storey }) => storey === 0));
  }

  private chooseStorey(index: number): void {
    if (this.floors[index]) this.storey = index;
  }

  private draw(state: GameState, device: Device): void {
    this.clear();
    const { width, height, zoom } = this.frame;
    const { paper, done } = this.layout;
    this.images.push(this.scene.add.rectangle(0, 0, Math.ceil(width / zoom), Math.ceil(height / zoom), SHADE, SHADE_ALPHA).setOrigin(0));
    this.addPanel(paper, 'panel');
    this.addRectangle({ x: paper.x + BORDER, y: paper.y + BORDER, width: paper.width - 2 * BORDER, height: paper.height - 2 * BORDER }, PAPER);
    this.drawMap(state);
    this.drawButtons(state, device);

    const button = { x: done.x + (done.width - 24) / 2, y: done.y + (done.height - 24) / 2 };
    if (device === 'touch') {
      this.add(button, 'menu', MENU_FRAMES.key);
      this.add({ x: button.x + 1, y: button.y }, 'goods', CHECK_FRAME);
    } else {
      const { sheet, frame } = keyPicture(device, 'bag');
      this.add({ x: button.x + BUTTON_ICON, y: button.y + BUTTON_ICON }, sheet, frame);
    }
  }

  private drawMap(state: GameState): void {
    const page = this.pages[this.page];
    const floor = this.floors[this.storey];
    const map = page && this.maps[page.place];
    if (!page || !floor || !map) return;
    const { place } = page;
    const { area } = floor;
    // All floors take the same room, so the same spot stays in place from one to the next.
    const at = fitChart(this.layout.paper, {
      columns: Math.max(...storeysOf(place).map(({ area: { columns } }) => columns)),
      rows: Math.max(...storeysOf(place).map(({ area: { rows } }) => rows)),
    });
    this.images.push(this.addPicture(this.pixelsOf(state, place, map, area, at.scale)).setPosition(at.x, at.y));

    const spot = (column: number, row: number): Point => ({
      x: Math.round(at.x + (column - area.column) * at.scale - MARK / 2),
      y: Math.round(at.y + (row - area.row) * at.scale - MARK / 2),
    });
    marksOn(state, place, area, this.places, this.maps).forEach(({ kind, column, row }) => {
      this.add(spot(column, row), 'map', (at.scale < ROOMY ? MAP_FRAMES.small : MAP_FRAMES)[kind]);
    });
    const hero = heroOn(state, place, this.places);
    if (hero && isOn(area, hero)) {
      const corner = spot(hero.x, hero.y);
      this.hero = { image: this.add(corner, 'map', MAP_FRAMES.hero), y: corner.y };
    }
  }

  private pixelsOf(state: GameState, place: string, map: PlaceMap, area: PlacedArea, scale: number): Pixels {
    const detail = detailFor(scale);
    const cleared = state.cleared[place] ?? [];
    const obstacles = map.obstacles.flatMap(({ kind, tiles }, index): PlacedTile[] =>
      cleared.includes(index)
        ? []
        : tiles.map((tile, part) => ({ sheet: 'obstacles', frame: obstacleFrames(kind, map.sheet)[part] ?? -1, tile })),
    );
    const smallSheet = (name: SheetName): Pixels => this.smallSheet(name, detail);
    const drawn = drawMiniature(map, area, smallSheet, detail, obstacles);
    if (isCave(map.sheet)) clearRock(drawn, smallSheet(map.sheet), map.pits.map(([column, row]) => [column - area.column, row - area.row]), detail);
    const picture = resample(drawn, Math.floor(area.columns * scale), Math.floor(area.rows * scale));
    const lines = state.charted[place];
    sketchEdge(picture, (column, row) => isCharted(lines, area.column + column, area.row + row), PAPER_EDGE, scale);
    return picture;
  }

  private drawButtons(state: GameState, device: Device): void {
    if (this.hasTabs) {
      // Whoever is in a dungeon is there, not in front of it.
      const here = this.pageOfHero(state);
      this.pages.forEach(({ tab, sign }, index) => {
        const button = this.layout.tabs[tab];
        if (!button) return;
        const lift = this.addButton(button, index === this.page, device);
        this.add({ x: button.x + BUTTON_ICON, y: button.y + BUTTON_ICON - lift }, 'map', sign);
        if (index !== this.page && index === here) this.addHere(button);
      });
    }
    const { floors } = this;
    if (floors.length < 2) return;
    const hero = heroOn(state, this.pages[this.page]?.place ?? '', this.places);
    floors.forEach(({ area }, index) => {
      const button = this.layout.storeys[index];
      if (!button) return;
      const lift = this.addButton(button, index === this.storey, device);
      const pile = (floors.length - 1) * SLAB.step + SLAB.height;
      floors.forEach((_, level) => {
        this.addRectangle(
          {
            x: button.x + (button.width - SLAB.width) / 2,
            y: button.y + Math.floor((button.height - pile) / 2) + (floors.length - 1 - level) * SLAB.step - lift,
            width: SLAB.width,
            height: SLAB.height,
          },
          level === index ? SLAB.shown : SLAB.color,
        );
      });
      if (index !== this.storey && hero && isOn(area, hero)) this.addHere(button);
    });
  }

  /** Returns how far its picture is raised. */
  private addButton(area: Area, isDown: boolean, device: Device): number {
    this.addPanel(area, isDown ? 'worn' : 'key');
    if (isDown && device !== 'touch') this.addPanel(area, 'cursor');
    return isDown ? 0 : 1;
  }

  /** The hero looks out of the button behind which they are. */
  private addHere({ x, y }: Area): void {
    this.add({ x: x + 12, y: y - 6 }, 'map', MAP_FRAMES.hero);
  }

  private smallSheet(name: SheetName, detail: Detail): Pixels {
    const id = `${name} ${String(detail)}`;
    const known = this.small.get(id);
    if (known) return known;
    const source = this.scene.textures.get(SHEETS[name].key).getSourceImage() as HTMLImageElement;
    const canvas = document.createElement('canvas');
    canvas.width = source.width;
    canvas.height = source.height;
    const context = canvas.getContext('2d', { willReadFrequently: true });
    if (!context) throw new Error('The browser does not draw pictures.');
    context.drawImage(source, 0, 0);
    const small = shrink(context.getImageData(0, 0, source.width, source.height), detail);
    this.small.set(id, small);
    return small;
  }

  /** There is only one texture, so nothing piles up. */
  private addPicture({ width, height, data }: Pixels): Phaser.GameObjects.Image {
    const { textures } = this.scene;
    if (textures.exists(TEXTURE)) textures.remove(TEXTURE);
    const texture = textures.createCanvas(TEXTURE, width, height);
    if (!texture) throw new Error('The browser does not draw pictures.');
    const pixels = texture.context.createImageData(width, height);
    pixels.data.set(data);
    texture.context.putImageData(pixels, 0, 0);
    texture.refresh();
    return this.scene.add.image(0, 0, TEXTURE).setOrigin(0);
  }

  private addPanel(area: Area, frame: PanelFrame): void {
    this.images.push(addPanel(this.scene, area, frame));
  }

  private addRectangle({ x, y, width, height }: Area, color: number): Phaser.GameObjects.Rectangle {
    const rectangle = this.scene.add.rectangle(x, y, width, height, color).setOrigin(0);
    this.images.push(rectangle);
    return rectangle;
  }

  private add({ x, y }: Point, sheet: SheetName, frame: number): Phaser.GameObjects.Image {
    const image = this.scene.add.image(x, y, SHEETS[sheet].key, frame).setOrigin(0);
    this.images.push(image);
    return image;
  }

  private clear(): void {
    this.images.forEach((image) => {
      image.destroy();
    });
    this.images.length = 0;
    this.hero = undefined;
  }
}

type PlacedArea = Page['storeys'][number]['area'];
