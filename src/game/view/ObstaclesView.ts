import type Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { obstacleFrames, REMAINS_FRAMES } from '../../content/tilesets/z4kids';
import type { Obstacle, Place, Point } from '../../core/place';
import type { GameState } from '../../core/state';

type Images = readonly Phaser.GameObjects.Image[];

/** What blocks a way until the matching gear removes it, and what is left of it. One image per tile. */
export class ObstaclesView {
  private readonly images: readonly { readonly standing: Images; readonly remains: Images }[];

  constructor(scene: Phaser.Scene, { obstacles, tileSize }: Place, land: string) {
    const add = ({ x, y }: Point, frame: number | undefined, depth: number): Phaser.GameObjects.Image =>
      scene.add.image(x, y, SHEETS.obstacles.key, frame).setDepth(depth);
    this.images = obstacles.map((obstacle) => {
      const { kind, tiles } = obstacle;
      const bottom = Math.max(...tiles.map(({ y }) => y)) + tileSize / 2;
      const frames = obstacleFrames(kind, land);
      return {
        standing: tiles.map((tile, index) => add(tile, frames[index], bottom)),
        remains: remainsOf(obstacle).map(({ at, frame }) => add(at, frame, 0)),
      };
    });
  }

  render(state: GameState): void {
    const cleared = state.cleared[state.place] ?? [];
    this.images.forEach(({ standing, remains }, index) => {
      const isGone = cleared.includes(index);
      standing.forEach((image) => image.setVisible(!isGone));
      remains.forEach((image) => image.setVisible(isGone));
    });
  }

  destroy(): void {
    this.images
      .flatMap(({ standing, remains }) => [...standing, ...remains])
      .forEach((image) => {
        image.destroy();
      });
  }
}

/** Everything here lies flat, one walks over it. */
function remainsOf({ kind, tiles, trunk = [] }: Obstacle): { readonly at: Point; readonly frame: number }[] {
  switch (kind) {
    case 'boulder':
      return [];
    case 'boards':
      return tiles.slice(-1).map((at) => ({ at, frame: REMAINS_FRAMES.splinters }));
    case 'peg':
      return tiles.map((at) => ({ at, frame: REMAINS_FRAMES.peg }));
    case 'notched-tree': {
      const [left, middle, right] = REMAINS_FRAMES.trunk;
      if (trunk.length === 0) return tiles.slice(2).map((at) => ({ at, frame: REMAINS_FRAMES.chips }));
      return trunk.map((at, index) => ({
        at,
        frame: index === 0 ? left : index === trunk.length - 1 ? right : middle,
      }));
    }
  }
}
