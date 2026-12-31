import type Phaser from 'phaser';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { FOOTBRIDGE_EDGE, FOOTBRIDGE_FRAMES, POST_FRAME } from '../../content/tilesets/z4kids';
import { isSameTile, type Place, type Point } from '../../core/place';
import { shownTiles } from '../../core/lantern';
import type { GameState } from '../../core/state';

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
    this.bridges = hidden.map((tile) => {
      const { x, y } = tile;
      const [column, row] = [Math.floor(x / tileSize), Math.floor(y / tileSize)];
      const below = { x, y: y + tileSize };
      const isTile = (other: Point): boolean => isSameTile(other, below, tileSize);
      const stone = scene.add.image(x, y, SHEETS[sheet].key, FOOTBRIDGE_FRAMES[row % 2]?.[column % 2]);
      // Its lower edge hangs over the abyss.
      const isEdge = pits.some(isTile) && !hidden.some(isTile);
      return { tile, images: [stone, ...(isEdge ? [scene.add.image(x, below.y, SHEETS[sheet].key, FOOTBRIDGE_EDGE)] : [])] };
    });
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
