import type Phaser from 'phaser';
import type { Figure, PlacedProp, PlaceMap } from '../../content/world/assemble';
import { LOG_SLEEP_FRAMES, SHEETS, VILLAGER_COLUMNS } from '../../content/tilesets/armm1998';
import type { TileArea } from '../../content/world/terrain';

const PROP_FPS = 6;
const SLEEP_FPS = 2;
const LOG_ORIGIN_Y = 0.75;
const VILLAGER_ORIGIN_Y = 0.625;

/** Gegenstände und Figuren einer Szene. Die Tiefe entspricht der Unterkante. */
export class SceneView {
  private readonly scene: Phaser.Scene;
  private readonly tileSize: number;
  private readonly sprites: Phaser.GameObjects.Sprite[] = [];

  constructor(scene: Phaser.Scene, map: PlaceMap, area: TileArea, tileSize: number) {
    this.scene = scene;
    this.tileSize = tileSize;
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
    const { key } = SHEETS[prop.sheet];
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
          loop(sprite, key, frames, PROP_FPS);
        }
      });
    });
  }

  private addFigure(figure: Figure): void {
    const x = (figure.column + 0.5) * this.tileSize;
    const y = (figure.row + 0.5) * this.tileSize;
    if (figure.kind === 'log') {
      const { key } = SHEETS.log;
      const log = this.scene.add.sprite(x, y, key).setOrigin(0.5, LOG_ORIGIN_Y).setDepth(y);
      loop(log, key, LOG_SLEEP_FRAMES, SLEEP_FPS);
      this.sprites.push(log);
      return;
    }
    const columns = Object.keys(VILLAGER_COLUMNS).length;
    const frame = figure.look * columns + VILLAGER_COLUMNS[figure.facing];
    this.sprites.push(
      this.scene.add
        .sprite(x, y, SHEETS.villagers.key, frame)
        .setOrigin(0.5, VILLAGER_ORIGIN_Y)
        .setDepth(y),
    );
  }
}

function loop(
  sprite: Phaser.GameObjects.Sprite,
  key: string,
  frames: readonly number[],
  frameRate: number,
): void {
  sprite.anims.create({
    key: 'loop',
    frames: frames.map((frame) => ({ key, frame })),
    frameRate,
    repeat: -1,
  });
  sprite.anims.play('loop');
}
