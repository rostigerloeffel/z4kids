import type Phaser from 'phaser';
import type { PlacedProp, PlaceMap } from '../../content/world/assemble';
import { isCave, SHEETS, sheetOf, type SheetName } from '../../content/tilesets';
import { FISHING_FRAMES } from '../../content/tilesets/z4kids';
import { baseOf, SWAYING_PROPS } from '../../content/tilesets/armm1998/props';
import { OVERWORLD_TERRAIN, WAVE_FRAMES } from '../../content/tilesets/armm1998/terrain';
import { scatter, type TileArea } from '../../content/world/terrain';
import type { Place } from '../../core/place';
import { outOfStep, play } from './sprites';
import { sway } from './wind';

const PROP_FPS = 6;
/** Share of the water with a wave, and the pictures of calm water between two of them. */
const WAVE_SHARE = 0.06;
const WAVE_PAUSE = 14;
/** One fish for so many tiles of open water. It shows that somebody lives there, long before there is a rod. */
const TILES_PER_FISH = 40;
const MAX_FISH = 4;
const FISH_PAUSE = 45;

/** Objects of a scene. The depth equals the lower edge. */
export class SceneView {
  private readonly scene: Phaser.Scene;
  private readonly tileSize: number;
  private readonly sheet: SheetName;
  private readonly sprites: Phaser.GameObjects.Sprite[] = [];
  private readonly plants: { readonly sprite: Phaser.GameObjects.Sprite; readonly key: string; readonly frame: number }[] = [];

  /** `water` is only given where something can be caught. */
  constructor(scene: Phaser.Scene, map: PlaceMap, { area, sheet }: PlaceMap['scenes'][number], tileSize: number, water?: Place['water']) {
    this.scene = scene;
    this.tileSize = tileSize;
    this.sheet = sheet;
    const isInside = ({ column, row }: { column: number; row: number }): boolean =>
      column >= area.column &&
      column < area.column + area.columns &&
      row >= area.row &&
      row < area.row + area.rows;

    if (!isCave(sheet) && sheet !== 'interior') this.addWaves(map, area);
    if (water) this.addFish(water, area);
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
    prop.frames.forEach((line, rowOffset) => {
      // Flat things lie on the ground, everything else can cover the player.
      const depth = baseOf({ prop, column, row }, rowOffset) * this.tileSize;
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
          const frames = outOfStep(prop.animation, column, row).map((offset) => frame + offset);
          play(sprite, sheet, frames, PROP_FPS);
        }
      });
    });
  }

  /** Rings on open water, and every other one jumps. */
  private addFish(water: Place['water'], area: TileArea): void {
    const isOpen = (column: number, row: number): boolean =>
      [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]].every(([x = 0, y = 0]) => water[row + y]?.[column + x]);
    const open = Array.from({ length: area.rows * area.columns }, (_, index) => ({
      column: area.column + (index % area.columns),
      row: area.row + Math.floor(index / area.columns),
    })).filter(({ column, row }) => isOpen(column, row));
    const count = Math.min(MAX_FISH, Math.ceil(open.length / TILES_PER_FISH));
    const rank = ({ column, row }: { column: number; row: number }): number => scatter(column + 0.4, row + 0.7);
    const { jump, ring, calm } = FISHING_FRAMES;
    open
      .sort((a, b) => rank(a) - rank(b))
      .slice(0, count)
      .forEach(({ column, row }, index) => {
        const pause = Array.from({ length: FISH_PAUSE + index * 7 }, () => calm);
        const cycle = [...(index % 2 === 0 ? jump : []), ...ring, ...pause];
        const start = Math.floor(scatter(column, row + 0.3) * cycle.length);
        const sprite = this.scene.add
          .sprite(column * this.tileSize, row * this.tileSize, SHEETS.fishing.key, calm)
          .setOrigin(0);
        play(sprite, 'fishing', [...cycle.slice(start), ...cycle.slice(0, start)], PROP_FPS);
        this.sprites.push(sprite);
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
