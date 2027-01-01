import type Phaser from 'phaser';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { FISHING_FRAMES, ITEM_FRAMES, MAGIC_FRAMES, NET_FRAMES, PAD_FRAMES } from '../../content/tilesets/z4kids';
import type { Device } from '../input/device';

interface Picture {
  readonly sheet: SheetName;
  readonly frame: number;
}

/** `use` talks, strikes and confirms. `rod` and `net` are the key for items, on the touch screen with its picture. */
type Key = 'use' | 'item' | 'rod' | 'net' | 'swap' | 'bag';

const X_KEY: Picture = { sheet: 'items', frame: ITEM_FRAMES.xKey };
const PAD_ITEM: Picture = { sheet: 'pad', frame: PAD_FRAMES.item };

const KEYBOARD: Readonly<Record<Key, Picture>> = {
  use: { sheet: 'items', frame: ITEM_FRAMES.spaceKey },
  item: X_KEY,
  rod: X_KEY,
  net: X_KEY,
  swap: { sheet: 'magic', frame: MAGIC_FRAMES.swapKey },
  bag: { sheet: 'items', frame: ITEM_FRAMES.enterKey },
};

/** The key for an action as the child sees it on the device in their hands. */
const KEYS: Readonly<Record<Device, Readonly<Record<Key, Picture>>>> = {
  keyboard: KEYBOARD,
  // The touch buttons show swapping and the bag themselves, so the picture never does.
  touch: {
    ...KEYBOARD,
    use: { sheet: 'items', frame: ITEM_FRAMES.swordKey },
    rod: { sheet: 'fishing', frame: FISHING_FRAMES.rodKey },
    net: { sheet: 'insects', frame: NET_FRAMES.netKey },
  },
  gamepad: {
    use: { sheet: 'pad', frame: PAD_FRAMES.use },
    item: PAD_ITEM,
    rod: PAD_ITEM,
    net: PAD_ITEM,
    swap: { sheet: 'pad', frame: PAD_FRAMES.swap },
    bag: { sheet: 'pad', frame: PAD_FRAMES.bag },
  },
};

export function keyPicture(device: Device, key: Key): Picture {
  return KEYS[device][key];
}

export function showKey(image: Phaser.GameObjects.Image, device: Device, key: Key): Phaser.GameObjects.Image {
  const { sheet, frame } = keyPicture(device, key);
  return image.setTexture(SHEETS[sheet].key, frame);
}
