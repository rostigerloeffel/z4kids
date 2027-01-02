import type Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { GOODS_SHADOW_FRAME, wareIcon } from '../../content/tilesets/z4kids';
import type { Place, Point } from '../../core/place';
import { heartsIn, portalsIn } from '../../core/spoils';
import type { GameState } from '../../core/state';
import { play } from './sprites';

const SHADOW_OFFSET = 7;
const BOB_MS = 420;
const WHIRL_FPS = 8;
const WHIRL_FRAMES = [0, 1, 2, 3];
/** The whirl sits a little below the middle of its picture, the sparks rise above it. */
const WHIRL_RISE = 2;
/** Flat on the ground, below everybody. */
const GROUND_DEPTH = 0.2;

interface Left {
  readonly at: Point;
  readonly pictures: readonly Phaser.GameObjects.Sprite[];
}

/** What bosses leave behind: the heart container, and the portal once it is taken. */
export class SpoilsView {
  private readonly scene: Phaser.Scene;
  private readonly place: Place;
  private readonly hearts: readonly Left[];
  private readonly portals: readonly Left[];

  constructor(scene: Phaser.Scene, place: Place) {
    this.scene = scene;
    this.place = place;
    const spoils = place.monsters.flatMap((monster) => monster.spoils ?? []);
    const { sheet, frame } = wareIcon({ kind: 'container' });
    this.hearts = spoils.map(({ heart: at }) => ({
      at,
      pictures: [
        scene.add.sprite(at.x, at.y, SHEETS[sheet].key, frame).setDepth(at.y),
        scene.add.sprite(at.x, at.y + SHADOW_OFFSET, SHEETS.goods.key, GOODS_SHADOW_FRAME).setDepth(GROUND_DEPTH),
      ],
    }));
    this.portals = spoils.map(({ portal: at }) => {
      const whirl = scene.add.sprite(at.x, at.y - WHIRL_RISE, SHEETS.portal.key).setDepth(GROUND_DEPTH);
      play(whirl, 'portal', WHIRL_FRAMES, WHIRL_FPS);
      return { at, pictures: [whirl] };
    });
  }

  render(state: GameState): void {
    const bob = Math.floor(this.scene.time.now / BOB_MS) % 2;
    show(this.hearts, heartsIn(this.place, state));
    show(this.portals, portalsIn(this.place, state));
    this.hearts.forEach(({ at, pictures: [heart] }) => heart?.setY(at.y - 2 * bob));
  }

  destroy(): void {
    [...this.hearts, ...this.portals].forEach(({ pictures }) => {
      pictures.forEach((picture) => {
        picture.destroy();
      });
    });
  }
}

function show(all: readonly Left[], present: readonly Point[]): void {
  all.forEach(({ at, pictures }) => {
    const isThere = present.some(({ x, y }) => x === at.x && y === at.y);
    pictures.forEach((picture) => picture.setVisible(isThere));
  });
}
