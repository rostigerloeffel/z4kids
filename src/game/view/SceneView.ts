import type Phaser from 'phaser';
import { personOf } from '../../content/people';
import type { Figure, PlacedProp, PlaceMap } from '../../content/world/assemble';
import { SHEETS, sheetOf, type SheetName } from '../../content/tilesets';
import { VILLAGER_COLUMNS } from '../../content/tilesets/armm1998';
import type { TileArea } from '../../content/world/terrain';
import { play } from './sprites';

const PROP_FPS = 6;
const VILLAGER_ORIGIN_Y = 0.625;

/** Gegenstände und Figuren einer Szene. Die Tiefe entspricht der Unterkante. */
export class SceneView {
  private readonly scene: Phaser.Scene;
  private readonly tileSize: number;
  private readonly sheet: SheetName;
  private readonly sprites: Phaser.GameObjects.Sprite[] = [];

  constructor(scene: Phaser.Scene, map: PlaceMap, area: TileArea, tileSize: number) {
    this.scene = scene;
    this.tileSize = tileSize;
    this.sheet = map.sheet;
    const isInside = ({ column, row }: { column: number; row: number }): boolean =>
      column >= area.column &&
      column < area.column + area.columns &&
      row >= area.row &&
      row < area.row + area.rows;

    map.props.filter(isInside).forEach((prop) => {
      this.addProp(prop);
    });
    map.figures.filter(isInside).forEach((figure) => {
      this.addFigure(figure);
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
    // Flaches liegt am Boden, alles andere kann die Figur verdecken.
    const isFlat = prop.flat ?? !prop.footprint;
    const depth = isFlat ? 0 : (row + prop.frames.length) * this.tileSize;

    prop.frames.forEach((line, rowOffset) => {
      line.forEach((frame, columnOffset) => {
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
        if (prop.animation) {
          const frames = prop.animation.map((offset) => frame + offset);
          play(sprite, sheet, frames, PROP_FPS);
        }
      });
    });
  }

  private addFigure(figure: Figure): void {
    const x = (figure.column + 0.5) * this.tileSize;
    const y = (figure.row + 0.5) * this.tileSize;
    const columns = Object.keys(VILLAGER_COLUMNS).length;
    const frame = personOf(figure.person).look * columns + VILLAGER_COLUMNS[figure.facing];
    this.sprites.push(
      this.scene.add
        .sprite(x, y, SHEETS.villagers.key, frame)
        .setOrigin(0.5, VILLAGER_ORIGIN_Y)
        .setDepth(y),
    );
  }
}
