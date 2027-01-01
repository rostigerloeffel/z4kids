import type Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { DIGIT_FRAMES, OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { STAND_FRAME, wareIcon } from '../../content/tilesets/z4kids';
import { isSameTile, type Place, type Point, type Ware } from '../../core/place';
import { isAffordable, isSold, priceOf, wareAhead } from '../../core/shop';
import type { GameState, SimulationConfig } from '../../core/state';
import type { Device } from '../input/device';
import { showKey } from './keys';
import { snap } from './sprites';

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
  /** What the price says at the moment. It may rise after a purchase. */
  amount: number;
  readonly key: Phaser.GameObjects.Image;
}

/** What the shop sells. Something sold leaves its empty stand behind. */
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
      const icon = wareIcon(ware.content);
      return {
        ware,
        amount: ware.price,
        stand: scene.add.image(x, y, SHEETS.costumes.key, STAND_FRAME).setDepth(depth(y)),
        piece: scene.add.image(x, y + PIECE_OFFSET, SHEETS[icon.sheet].key, icon.frame).setDepth(depth(y) + 0.1),
        price: scene.add.container(x, y + PRICE_OFFSET, this.priceImages(ware.price)).setDepth(y + 2 * place.tileSize),
        key: scene.add.image(x, y + KEY_OFFSET, SHEETS.items.key).setDepth(y + 2 * place.tileSize),
      };
    });
  }

  render(state: GameState, config: SimulationConfig, device: Device): void {
    const ahead = state.talk || state.transition ? -1 : wareAhead(state, this.place, config);
    this.displays.forEach((display, index) => {
      const { ware, piece, price, key } = display;
      const isHere = !isSold(state, ware);
      const amount = priceOf(state, ware);
      if (amount !== display.amount) {
        price.removeAll(true).add(this.priceImages(amount));
        display.amount = amount;
      }
      piece.setVisible(isHere);
      price.setVisible(isHere);
      // The key only shows where it does something.
      showKey(key, device, 'use').setVisible(index === ahead && isAffordable(state, ware));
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
      onUpdate: snap(price),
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

  private priceImages(amount: number): Phaser.GameObjects.Image[] {
    const digits = Array.from(String(amount), Number);
    const left = -Math.round((digits.length * DIGIT_WIDTH + COIN_WIDTH) / 2);
    const images = digits.map((digit, index) =>
      this.scene.add.image(left + index * DIGIT_WIDTH + Math.floor(DIGIT_WIDTH / 2), 0, SHEETS.objects.key, DIGIT_FRAMES[digit]),
    );
    const coin = this.scene.add.image(
      left + digits.length * DIGIT_WIDTH + Math.floor(COIN_WIDTH / 2),
      0,
      SHEETS.objects.key,
      OBJECT_FRAMES.coin[0],
    );
    return [...images, coin];
  }
}
