import type Phaser from 'phaser';
import type { PlaceMap } from '../../content/world/assemble';
import { SHEETS } from '../../content/tilesets/armm1998';
import type { Place } from '../../core/place';
import type { GameState } from '../../core/simulation';
import { CoinsView } from './CoinsView';
import { SceneView } from './SceneView';

type Places = Readonly<Partial<Record<string, Place>>>;
type Maps = Readonly<Partial<Record<string, PlaceMap>>>;

/** Zeichnet den aktuellen Ort. Gegenstände entstehen nur für die Szenen, die zu sehen sind. */
export class WorldView {
  private readonly scene: Phaser.Scene;
  private readonly places: Places;
  private readonly maps: Maps;
  private readonly sceneViews = new Map<number, SceneView>();
  private place?: string;
  private tilemaps: Phaser.Tilemaps.Tilemap[] = [];
  private coins?: CoinsView;

  constructor(scene: Phaser.Scene, places: Places, maps: Maps) {
    this.scene = scene;
    this.places = places;
    this.maps = maps;
  }

  render(state: GameState): void {
    const place = this.places[state.place];
    const map = this.maps[state.place];
    if (!place || !map) return;

    if (this.place !== state.place) {
      this.clear();
      this.place = state.place;
      this.tilemaps = map.layers.map((layer) => this.drawLayer(layer, map, place));
      this.coins = new CoinsView(this.scene, state.coins[state.place] ?? []);
    }
    this.coins?.render(state.coins[state.place] ?? []);

    const visible = new Set([state.scene]);
    if (state.transition?.kind === 'scroll') visible.add(state.transition.fromScene);
    for (const [index, view] of this.sceneViews) {
      if (!visible.has(index)) {
        view.destroy();
        this.sceneViews.delete(index);
      }
    }
    for (const index of visible) {
      const area = map.scenes[index]?.area;
      if (area && !this.sceneViews.has(index)) {
        this.sceneViews.set(index, new SceneView(this.scene, map, area, place.tileSize));
      }
    }
  }

  sparkle(at: { x: number; y: number }): void {
    this.coins?.sparkle(at);
  }

  private clear(): void {
    this.sceneViews.forEach((view) => {
      view.destroy();
    });
    this.sceneViews.clear();
    this.tilemaps.forEach((tilemap) => {
      tilemap.destroy();
    });
    this.coins?.destroy();
  }

  private drawLayer(
    layer: PlaceMap['layers'][number],
    { sheet }: PlaceMap,
    { tileSize }: Place,
  ): Phaser.Tilemaps.Tilemap {
    const tilemap = this.scene.make.tilemap({
      data: layer.map((line) => [...line]),
      tileWidth: tileSize,
      tileHeight: tileSize,
    });
    const tileset = tilemap.addTilesetImage(SHEETS[sheet].key);
    if (!tileset) {
      throw new Error(`Das Tileset "${sheet}" ist nicht geladen.`);
    }
    // Boden und Klippenrand liegen unter allem, was Tiefe 0 oder mehr hat.
    tilemap.createLayer(0, tileset).setDepth(-1);
    return tilemap;
  }
}
