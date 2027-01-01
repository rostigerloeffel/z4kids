import type Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { DIGIT_FRAMES, OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { costumeIcon, STAND_FRAME } from '../../content/tilesets/z4kids';
import { isSameTile, type Place, type Point, type Ware } from '../../core/place';
import { isAffordable, isSold, wareAhead } from '../../core/shop';
import type { GameState, SimulationConfig } from '../../core/state';
import { talkKeyFrame } from './sprites';

/** The piece lies on the cushion, the price floats above it and the key above the price. */
const PIECE_OFFSET = -11;
const PRICE_OFFSET = -27;
const KEY_OFFSET = -42;
const DIGIT_WIDTH = 11;
const COIN_WIDTH = 13;
const SHAKE = { by: 3, ms: 50, repeat: 3 };

interface Display {
  readonly ware: Ware;
  readonly stand: Phaser.GameObjects.Image;
  readonly piece: Phaser.GameObjects.Image;
  readonly price: Phaser.GameObjects.Container;
  readonly key: Phaser.GameObjects.Image;
}

/** What the shop sells. A sold piece leaves its empty stand behind. */
export class WaresView {
  private readonly scene: Phaser.Scene;
  private readonly place: Place;
  private readonly displays: readonly Display[];

  constructor(scene: Phaser.Scene, place: Place) {
    this.scene = scene;
    this.place = place;
    const depth = (y: number): number => y + place.tileSize / 2;
    this.displays = place.wares.map((ware) => {
      const { x, y } = ware.position;
      return {
        ware,
        stand: scene.add.image(x, y, SHEETS.costumes.key, STAND_FRAME).setDepth(depth(y)),
        piece: scene.add.image(x, y + PIECE_OFFSET, SHEETS.costumes.key, costumeIcon(ware.piece)).setDepth(depth(y) + 0.1),
        price: this.addPrice(ware),
        key: scene.add.image(x, y + KEY_OFFSET, SHEETS.items.key).setDepth(y + 2 * place.tileSize),
      };
    });
  }

  render(state: GameState, config: SimulationConfig, isTouch: boolean): void {
    const ahead = state.talk || state.transition ? -1 : wareAhead(state, this.place, config);
    this.displays.forEach(({ ware, piece, price, key }, index) => {
      const isHere = !isSold(state, ware);
      piece.setVisible(isHere);
      price.setVisible(isHere);
      // The key only shows where it does something.
      key.setVisible(index === ahead && isAffordable(state, ware)).setFrame(talkKeyFrame(isTouch));
    });
  }

  /** The price shakes its head: not enough coins. */
  refuse(at: Point): void {
    const display = this.displays.find(({ ware }) => isSameTile(ware.position, at, this.place.tileSize));
    if (!display || this.scene.tweens.isTweening(display.price)) return;
    const { price, ware } = display;
    this.scene.tweens.add({
      targets: price,
      x: { from: ware.position.x - SHAKE.by, to: ware.position.x + SHAKE.by },
      duration: SHAKE.ms,
      yoyo: true,
      repeat: SHAKE.repeat,
      onComplete: () => {
        price.setX(ware.position.x);
      },
    });
  }

  destroy(): void {
    this.displays.forEach(({ stand, piece, price, key }) => {
      this.scene.tweens.killTweensOf(price);
      [stand, piece, price, key].forEach((image) => {
        image.destroy();
      });
    });
  }

  private addPrice({ price, position: { x, y } }: Ware): Phaser.GameObjects.Container {
    const digits = Array.from(String(price), Number);
    const left = -Math.round((digits.length * DIGIT_WIDTH + COIN_WIDTH) / 2);
    const images = digits.map((digit, index) =>
      this.scene.add.image(left + (index + 0.5) * DIGIT_WIDTH, 0, SHEETS.objects.key, DIGIT_FRAMES[digit]),
    );
    const coin = this.scene.add.image(
      left + digits.length * DIGIT_WIDTH + COIN_WIDTH / 2,
      0,
      SHEETS.objects.key,
      OBJECT_FRAMES.coin[0],
    );
    return this.scene.add.container(x, y + PRICE_OFFSET, [...images, coin]).setDepth(y + 2 * this.place.tileSize);
  }
}
