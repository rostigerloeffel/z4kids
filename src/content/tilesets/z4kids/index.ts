import type { GoodsKind, MonsterKind } from '../../../core/place';
import type { Sheet } from '../armm1998';
import autumnUrl from './autumn.png';
import desertUrl from './desert.png';
import goodsUrl from './goods.png';
import itemsUrl from './items.png';
import lettersUrl from './letters.png';
import monstersUrl from './monsters.png';
import natureUrl from './nature.png';
import snowUrl from './snow.png';

export const SHEETS = {
  /** Recolored versions of `overworld` with the same frame numbers. */
  snow: { key: 'snow', url: snowUrl, frameWidth: 16, frameHeight: 16 },
  desert: { key: 'desert', url: desertUrl, frameWidth: 16, frameHeight: 16 },
  autumn: { key: 'autumn', url: autumnUrl, frameWidth: 16, frameHeight: 16 },
  /** One monster kind per row with two pictures. */
  monsters: { key: 'monsters', url: monstersUrl, frameWidth: 16, frameHeight: 16 },
  /** Weapons, gates, block, lamps, HUD. 16 columns. */
  items: { key: 'items', url: itemsUrl, frameWidth: 16, frameHeight: 16 },
  /** Fir and cacti. 6 columns. */
  nature: { key: 'nature', url: natureUrl, frameWidth: 16, frameHeight: 16 },
  /** Goods, in the order of `GOODS_FRAMES`. */
  goods: { key: 'goods', url: goodsUrl, frameWidth: 16, frameHeight: 16 },
  /** White font with umlauts for tinting, left-aligned. 16 columns, see `LETTERS`. */
  letters: { key: 'letters', url: lettersUrl, frameWidth: 8, frameHeight: 16 },
} as const satisfies Record<string, Sheet>;

export const GOODS_FRAMES: Readonly<Record<GoodsKind, number>> = {
  fish: 0,
  apple: 1,
  flower: 2,
  mushroom: 3,
  shell: 4,
  egg: 5,
  date: 6,
  herb: 7,
  ball: 8,
  crown: 9,
};

/** Check mark for what is already in the bag, from `goods`. */
export const CHECK_FRAME = 10;

/** Characters in frame order and their widths in pixels. */
export const LETTERS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzÄÖÜäöüß0123456789.,!?-:'";
export const LETTER_WIDTHS =
  '8777667666668866666888866866566566256385666644567554868665574656666662226422';

/** Frames from `monsters`. The log comes from `armm1998`. */
export const MONSTER_FRAMES: Readonly<Record<Exclude<MonsterKind, 'log'>, readonly [number, number]>> = {
  slime: [0, 1],
  crab: [2, 3],
  stoneling: [4, 5],
  bat: [6, 7],
  frostling: [8, 9],
  scorpion: [10, 11],
};

/** Frames from `items`. Arrow and bow point to the right. */
export const ITEM_FRAMES = {
  arrow: 0,
  bow: 1,
  gate: 2,
  keyDoor: 3,
  block: 4,
  lampOff: 5,
  lampOn: 6,
  key: 7,
  sword: 8,
  poof: [9, 10, 11],
  spaceKey: 12,
  xKey: 13,
  muted: 14,
} as const;
