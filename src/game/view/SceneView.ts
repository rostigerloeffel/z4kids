import type Phaser from 'phaser';
import type { PlacedProp, PlaceMap } from '../../content/world/assemble';
import { isCave, SHEETS, sheetOf, type SheetName } from '../../content/tilesets';
import { SWAYING_PROPS } from '../../content/tilesets/armm1998/props';
import { OVERWORLD_TERRAIN, WAVE_FRAMES } from '../../content/tilesets/armm1998/terrain';
import { scatter, type TileArea } from '../../content/world/terrain';
import { play } from './sprites';
import { sway } from './wind';

const PROP_FPS = 6;
/** Share of the water with a wave, and the pictures of calm water between two of them. */
const WAVE_SHARE = 0.06;
const WAVE_PAUSE = 14;

/** Objects of a scene. The depth equals the lower edge. */
export class SceneView {
  private readonly scene: Phaser.Scene;
  private readonly tileSize: number;
  private readonly sheet: SheetName;
  private readonly sprites: Phaser.GameObjects.Sprite[] = [];
  private readonly plants: { readonly sprite: Phaser.GameObjects.Sprite; readonly key: string; readonly frame: number }[] = [];

  constructor(scene: Phaser.Scene, map: PlaceMap, area: TileArea, tileSize: number) {
    this.scene = scene;
    this.tileSize = tileSize;
    this.sheet = map.sheet;
    const isInside = ({ column, row }: { column: number; row: number }): boolean =>
      column >= area.column &&
      column < area.column + area.columns &&
      row >= area.row &&
      row < area.row + area.rows;

    if (!isCave(map.sheet) && map.sheet !== 'interior') this.addWaves(map, area);
    map.props.filter(isInside).forEach((prop) => {
      this.addProp(prop);
    });
  }

  /** Flowers bend in the wind. */
  render(): void {
    this.plants.forEach(({ sprite, key, frame }) => {
      sway(sprite, key, frame, this.scene.time.now / 1000);
    });
  }

  destroy(): void {
    this.sprites.forEach((sprite) => {
      sprite.destroy();
    });
  }

  private addProp({ prop, column, row }: PlacedProp): void {
    const sheet = sheetOf(prop.sheet, this.sheet);
    const { key } = SHEETS[sheet];
    // Flat things lie on the ground, everything else can cover the player.
    const isFlat = prop.flat ?? !prop.footprint;
    const depth = isFlat ? 0 : (row + prop.frames.length) * this.tileSize;

    prop.frames.forEach((line, rowOffset) => {
      line.forEach((frame, columnOffset) => {
        if (frame < 0) return;
        const sprite = this.scene.add
          .sprite(
            (column + columnOffset) * this.tileSize,
            (row + rowOffset) * this.tileSize,
            key,
            frame,
          )
          .setOrigin(0)
          .setDepth(depth);
        this.sprites.push(sprite);
        if (SWAYING_PROPS.includes(prop)) this.plants.push({ sprite, key, frame });
        if (prop.animation) {
          const frames = prop.animation.map((offset) => frame + offset);
          play(sprite, sheet, frames, PROP_FPS);
        }
      });
    });
  }

  /** Small waves on open water, each one starts at a different time. */
  private addWaves({ layers }: PlaceMap, area: TileArea): void {
    const water = OVERWORLD_TERRAIN.fill['~'] ?? 0;
    const cycle = [...WAVE_FRAMES, ...Array.from({ length: WAVE_PAUSE }, () => water)];
    for (let row = area.row; row < area.row + area.rows; row++) {
      for (let column = area.column; column < area.column + area.columns; column++) {
        if (layers[0]?.[row]?.[column] !== water || scatter(column, row + 0.2) > WAVE_SHARE) continue;
        const start = Math.floor(scatter(column + 0.6, row) * cycle.length);
        const sprite = this.scene.add
          .sprite(column * this.tileSize, row * this.tileSize, SHEETS[this.sheet].key, water)
          .setOrigin(0);
        play(sprite, this.sheet, [...cycle.slice(start), ...cycle.slice(0, start)], PROP_FPS);
        this.sprites.push(sprite);
      }
    }
  }
}
