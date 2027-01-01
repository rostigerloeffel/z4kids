import type Phaser from 'phaser';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { POST_FRAME } from '../../content/tilesets/z4kids';
import { footbridgePieces } from '../../content/tilesets/z4kids/footbridge';
import { type Place, type Point } from '../../core/place';
import { shownTiles } from '../../core/lantern';
import type { GameState } from '../../core/state';

type Tile = readonly [column: number, row: number];

/** Posts for the hook, and the footbridges that only the lantern shows. */
export class CrossingsView {
  private readonly place: Place;
  private readonly posts: readonly Phaser.GameObjects.Image[];
  private readonly bridges: readonly { readonly tile: Point; readonly images: readonly Phaser.GameObjects.Image[] }[];

  constructor(scene: Phaser.Scene, place: Place, sheet: SheetName) {
    this.place = place;
    const { tileSize, hidden, pits } = place;
    this.posts = place.posts.map(({ x, y }) =>
      scene.add.image(x, y - tileSize / 2, SHEETS.posts.key, POST_FRAME).setDepth(y + tileSize / 2),
    );
    const tileOf = ({ x, y }: Point): Tile => [Math.floor(x / tileSize), Math.floor(y / tileSize)];
    const isOneOf = (points: readonly Point[]) => {
      const keys = new Set(points.map((point) => tileOf(point).join()));
      return (tile: Tile): boolean => keys.has(tile.join());
    };
    const isSolid = ([column, row]: Tile): boolean => place.solid[row]?.[column] ?? true;
    const [isBridge, isPit] = [isOneOf(hidden), isOneOf(pits)];
    this.bridges = hidden.map((tile) => ({
      tile,
      images: footbridgePieces(tileOf(tile), isBridge, isPit, isSolid).map(({ tile: [column, row], frame }) =>
        scene.add.image((column + 0.5) * tileSize, (row + 0.5) * tileSize, SHEETS[sheet].key, frame),
      ),
    }));
  }

  render(state: GameState): void {
    const shown = shownTiles(this.place, state);
    this.bridges.forEach(({ tile, images }) => {
      images.forEach((image) => image.setVisible(shown.includes(tile)));
    });
  }

  destroy(): void {
    [...this.posts, ...this.bridges.flatMap(({ images }) => images)].forEach((image) => {
      image.destroy();
    });
  }
}
