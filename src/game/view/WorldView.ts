import type Phaser from 'phaser';
import { sheetAt, type PlaceMap } from '../../content/world/assemble';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { sceneAt, type Area, type BreakableKind, type Place, type LooseKind, type Point, type Treasure } from '../../core/place';
import { isRolling } from '../../core/rolling';
import type { GameState, SimulationConfig } from '../../core/state';
import type { Device } from '../input/device';
import { BreakablesView } from './BreakablesView';
import type { FallPose } from './fall';
import { CoinsView } from './CoinsView';
import { CracksView } from './CracksView';
import { CrossingsView } from './CrossingsView';
import { HensView } from './HensView';
import { InsectsView } from './InsectsView';
import { LightView } from './LightView';
import { DarknessView } from './DarknessView';
import { GlowView } from './GlowView';
import { GoodsView } from './GoodsView';
import { ItemsView } from './ItemsView';
import { MonstersView } from './MonstersView';
import { ObstaclesView } from './ObstaclesView';
import { PuzzleView } from './PuzzleView';
import { SceneView } from './SceneView';
import { SpellsView } from './SpellsView';
import { SpoilsView } from './SpoilsView';
import { SpringsView } from './SpringsView';
import { VillagersView } from './VillagersView';
import { WaresView } from './WaresView';

type Maps = Readonly<Partial<Record<string, PlaceMap>>>;

/** Draws the current place. Objects are only created for the visible scenes. */
export class WorldView {
  private readonly scene: Phaser.Scene;
  private readonly config: SimulationConfig;
  private readonly maps: Maps;
  private readonly sceneViews = new Map<number, SceneView>();
  private place?: string;
  private tilemaps: Phaser.Tilemaps.Tilemap[] = [];
  private breakables?: BreakablesView;
  private coins?: CoinsView;
  private cracks?: CracksView;
  private crossings?: CrossingsView;
  private glow?: GlowView;
  private light?: LightView;
  private puzzle?: PuzzleView;
  private obstacles?: ObstaclesView;
  private goods?: GoodsView;
  private hens?: HensView;
  private spoils?: SpoilsView;
  private springs?: SpringsView;
  private villagers?: VillagersView;
  private wares?: WaresView;
  private spells?: SpellsView;
  private readonly monsters: MonstersView;
  private readonly insects: InsectsView;
  private readonly items: ItemsView;
  private readonly darkness: DarknessView;

  constructor(scene: Phaser.Scene, config: SimulationConfig, maps: Maps) {
    this.scene = scene;
    this.config = config;
    this.maps = maps;
    this.monsters = new MonstersView(scene);
    this.insects = new InsectsView(scene);
    this.items = new ItemsView(scene);
    this.darkness = new DarknessView(scene);
  }

  /** `below` is the height of the strip under the scene that is visible behind the bar of the browser. */
  render(previous: GameState, state: GameState, alpha: number, device: Device, below: number): void {
    const place = this.config.places[state.place];
    const map = this.maps[state.place];
    if (!place || !map) return;

    if (this.place !== state.place) {
      this.clear();
      this.place = state.place;
      this.tilemaps = [...new Set(map.scenes.map(({ sheet }) => sheet).concat(map.sheet))].flatMap((sheet) =>
        map.layers.map((layer) => this.drawLayer(layer, sheet, map, place)),
      );
      this.breakables = new BreakablesView(this.scene, place, map);
      this.coins = new CoinsView(this.scene, state.coins[state.place] ?? []);
      this.cracks = new CracksView(this.scene, place, map.sheet);
      this.crossings = new CrossingsView(this.scene, place, map.sheet);
      this.glow = new GlowView(this.scene, place, map);
      this.light = new LightView(this.scene, place);
      this.puzzle = new PuzzleView(this.scene, place);
      this.obstacles = new ObstaclesView(this.scene, place, map.sheet);
      this.goods = new GoodsView(this.scene, place);
      this.hens = new HensView(this.scene, place);
      this.spoils = new SpoilsView(this.scene, place);
      this.springs = new SpringsView(this.scene, place);
      this.villagers = new VillagersView(this.scene, place, map);
      this.wares = new WaresView(this.scene, place);
      this.spells = new SpellsView(this.scene, map);
    }
    this.coins?.render(state.coins[state.place] ?? [], (coin) => isRolling(state, coin));
    this.cracks?.render(state);
    this.crossings?.render(state);
    this.light?.render(state);
    this.puzzle?.render(state);
    this.obstacles?.render(state);
    this.goods?.render(state);
    this.hens?.render(previous, state, alpha);
    this.spoils?.render(state);
    this.springs?.render(state);
    this.villagers?.render(previous, state, alpha, this.config, device);
    this.wares?.render(state, this.config, device);
    this.monsters.render(previous.monsters, state.monsters, alpha);
    this.insects.render(previous, state, alpha);
    this.items.render(previous, state, alpha);
    this.spells?.render(previous, state, alpha);

    const visible = new Set([state.scene]);
    if (state.transition?.kind === 'scroll') visible.add(state.transition.fromScene);
    if (state.transition?.kind === 'reveal') addScenesBetween(visible, place.scenes, state.scene, sceneAt(place, state.transition.at));
    if (below > 0) {
      for (const index of [...visible]) {
        const area = place.scenes[index];
        if (!area) continue;
        const bottom = area.y + area.height;
        place.scenes.forEach((other, neighbor) => {
          const isBeside = other.x < area.x + area.width && other.x + other.width > area.x;
          if (isBeside && other.y >= bottom && other.y < bottom + below) visible.add(neighbor);
        });
      }
    }
    const fires = [...this.monsters.fires(state.monsters), ...this.items.fires(state.shots), ...(this.spells?.fires(state.spells) ?? [])];
    this.glow?.render(state, visible, fires);
    this.breakables?.render(state, this.config, visible, device);
    for (const [index, view] of this.sceneViews) {
      if (!visible.has(index)) {
        view.destroy();
        this.sceneViews.delete(index);
      }
    }
    for (const index of visible) {
      const scene = map.scenes[index];
      if (scene && !this.sceneViews.has(index)) {
        const water = place.catches[index]?.length ? place.water : undefined;
        this.sceneViews.set(index, new SceneView(this.scene, map, scene, place.tileSize, water));
      }
    }
    this.sceneViews.forEach((view) => {
      view.render();
    });
  }

  /** `hero` is the drawn position of the player. */
  renderPot(state: GameState, hero: Point, fall: FallPose | undefined): void {
    this.breakables?.renderFeet(state, hero);
    this.breakables?.renderPot(state, this.config, hero, fall);
  }

  /** Dark scenes, with a circle of light around the hero. */
  renderLight(state: GameState, hero: Point): void {
    const place = this.config.places[state.place];
    if (place) this.darkness.render(state, place, hero);
  }

  showFlash(at: Point, radius?: number): void {
    this.items.showFlash(at, radius);
  }

  showPieces(at: Point, kind: BreakableKind): void {
    this.breakables?.showPieces(at, kind);
  }

  showBlast(at: Point, radius: number): void {
    this.items.showBlast(at, radius);
  }

  showTreasure(at: Point, content: Treasure): void {
    this.puzzle?.showTreasure(at, content);
  }

  spinVane(at: Point): void {
    this.puzzle?.spinVane(at);
  }

  ruffleFeathers(at: Point): void {
    this.hens?.ruffle(at);
  }

  /** Something great that is not in a chest rises above its place. */
  showSign(at: Point, sheet: SheetName, frame: number): void {
    this.puzzle?.showSign(at, sheet, frame);
  }

  refuseWare(at: Point): void {
    this.wares?.refuse(at);
  }

  showGoods(at: Point, kind: LooseKind): void {
    this.goods?.showFound(at, kind);
  }

  private clear(): void {
    this.sceneViews.forEach((view) => {
      view.destroy();
    });
    this.sceneViews.clear();
    this.tilemaps.forEach((tilemap) => {
      tilemap.destroy();
    });
    this.breakables?.destroy();
    this.coins?.destroy();
    this.cracks?.destroy();
    this.crossings?.destroy();
    this.glow?.destroy();
    this.light?.destroy();
    this.puzzle?.destroy();
    this.obstacles?.destroy();
    this.goods?.destroy();
    this.hens?.destroy();
    this.spoils?.destroy();
    this.springs?.destroy();
    this.villagers?.destroy();
    this.wares?.destroy();
    this.spells?.destroy();
    this.monsters.destroy();
    this.items.destroy();
  }

  /** Only the tiles that are drawn with this sheet. */
  private drawLayer(
    layer: PlaceMap['layers'][number],
    sheet: SheetName,
    map: PlaceMap,
    { tileSize }: Place,
  ): Phaser.Tilemaps.Tilemap {
    const tilemap = this.scene.make.tilemap({
      data: layer.map((line, row) => line.map((frame, column) => (sheetAt(map, [column, row]) === sheet ? frame : -1))),
      tileWidth: tileSize,
      tileHeight: tileSize,
    });
    const tileset = tilemap.addTilesetImage(SHEETS[sheet].key);
    if (!tileset) {
      throw new Error(`The tileset "${sheet}" is not loaded.`);
    }
    // Ground and cliff edge lie below everything with a depth of 0 or more.
    tilemap.createLayer(0, tileset).setDepth(-1);
    return tilemap;
  }
}

/** On its way from one scene to another the picture passes everything in between. */
function addScenesBetween(visible: Set<number>, scenes: readonly Area[], from: number, to: number): void {
  const [start, end] = [scenes[from], scenes[to]];
  if (!start || !end) return;
  const left = Math.min(start.x, end.x);
  const top = Math.min(start.y, end.y);
  const right = Math.max(start.x + start.width, end.x + end.width);
  const bottom = Math.max(start.y + start.height, end.y + end.height);
  scenes.forEach((scene, index) => {
    const isBeside = scene.x >= right || scene.x + scene.width <= left;
    if (!isBeside && scene.y < bottom && scene.y + scene.height > top) visible.add(index);
  });
}
