import type { MonsterKind } from '../../../core/place';
import type { Sheet } from '../armm1998';
import autumnUrl from './autumn.png';
import desertUrl from './desert.png';
import itemsUrl from './items.png';
import monstersUrl from './monsters.png';
import natureUrl from './nature.png';
import snowUrl from './snow.png';

export const SHEETS = {
  /** Umgefärbte Fassungen von `overworld` mit denselben Framenummern. */
  snow: { key: 'snow', url: snowUrl, frameWidth: 16, frameHeight: 16 },
  desert: { key: 'desert', url: desertUrl, frameWidth: 16, frameHeight: 16 },
  autumn: { key: 'autumn', url: autumnUrl, frameWidth: 16, frameHeight: 16 },
  /** Je Zeile eine Monsterart mit zwei Bildern. */
  monsters: { key: 'monsters', url: monstersUrl, frameWidth: 16, frameHeight: 16 },
  /** Waffen, Tore, Block, Lampen, Anzeige. 16 Spalten. */
  items: { key: 'items', url: itemsUrl, frameWidth: 16, frameHeight: 16 },
  /** Tanne und Kakteen. 6 Spalten. */
  nature: { key: 'nature', url: natureUrl, frameWidth: 16, frameHeight: 16 },
} as const satisfies Record<string, Sheet>;

/** Frames aus `monsters`. Der Baumstamm kommt aus `armm1998`. */
export const MONSTER_FRAMES: Readonly<Record<Exclude<MonsterKind, 'log'>, readonly [number, number]>> = {
  slime: [0, 1],
  crab: [2, 3],
  stoneling: [4, 5],
  bat: [6, 7],
  frostling: [8, 9],
  scorpion: [10, 11],
};

/** Frames aus `items`. Pfeil und Bogen zeigen nach rechts. */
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
