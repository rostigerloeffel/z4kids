import caveUrl from './cave.png';
import characterUrl from './character.png';
import fontUrl from './font.png';
import interiorUrl from './interior.png';
import logUrl from './log.png';
import npcUrl from './npc.png';
import objectsUrl from './objects.png';
import overworldUrl from './overworld.png';
import villagersUrl from './villagers.png';

export interface Sheet {
  readonly key: string;
  readonly url: string;
  readonly frameWidth: number;
  readonly frameHeight: number;
}

/** Frame numbers count from 0, row by row from the top left. */
export const SHEETS = {
  /** Grass, paths, water, cliffs, houses, castle. 40 columns. */
  overworld: { key: 'overworld', url: overworldUrl, frameWidth: 16, frameHeight: 16 },
  /** Cave floor, walls, chasms, water. 40 columns. */
  cave: { key: 'cave', url: caveUrl, frameWidth: 16, frameHeight: 16 },
  /** Floors, walls, furniture for interiors. 40 columns. */
  interior: { key: 'interior', url: interiorUrl, frameWidth: 16, frameHeight: 16 },
  /** Hearts, chests, coins, pots, effects, speech bubbles. 33 columns. */
  objects: { key: 'objects', url: objectsUrl, frameWidth: 16, frameHeight: 16 },
  /** Hero: walk, lift, carry. 17 columns. */
  hero: { key: 'hero', url: characterUrl, frameWidth: 16, frameHeight: 32 },
  /** The same file on a 32 pixel grid for the sword swing. 8 columns. */
  heroSword: { key: 'hero-sword', url: characterUrl, frameWidth: 32, frameHeight: 32 },
  /** Blank for further characters: walk. 4 columns. */
  npc: { key: 'npc', url: npcUrl, frameWidth: 16, frameHeight: 32 },
  /** Villagers: walk. One person per row, 4 pictures per direction from `VILLAGER_COLUMNS` on. */
  villagers: { key: 'villagers', url: villagersUrl, frameWidth: 16, frameHeight: 32 },
  /** Log enemy: walk, sleep, wake up. 6 columns. */
  log: { key: 'log', url: logUrl, frameWidth: 32, frameHeight: 32 },
  /** Font without umlauts (a letter is 8 x 16, so two frames) and dialog panel. 30 columns. */
  font: { key: 'font', url: fontUrl, frameWidth: 8, frameHeight: 8 },
} as const satisfies Record<string, Sheet>;

/** Dialog panel in `font`, in pixels. */
export const PANEL = { x: 0, y: 48, width: 240, height: 72 } as const;

export const HERO_WALK_FRAMES = {
  down: [0, 1, 2, 3],
  right: [17, 18, 19, 20],
  up: [34, 35, 36, 37],
  left: [51, 52, 53, 54],
} as const;

/** Frames from `hero` with both arms up. */
export const HERO_CARRY_FRAMES = {
  down: [9, 10, 11, 12],
  right: [26, 27, 28, 29],
  up: [43, 44, 45, 46],
  left: [60, 61, 62, 63],
} as const;

/** Frames from `heroSword`. */
export const HERO_SWORD_FRAMES = {
  down: [32, 33, 34, 35],
  up: [40, 41, 42, 43],
  right: [48, 49, 50, 51],
  left: [56, 57, 58, 59],
} as const;

export const VILLAGER_COLUMNS = { down: 0, right: 4, up: 8, left: 12 } as const;
/** Pictures of a walk per direction, the first one stands. */
export const VILLAGER_STEPS = 4;

/** Frames from `objects`. Hearts from full to empty. */
export const OBJECT_FRAMES = {
  hearts: [4, 5, 6, 7, 8],
  coin: [132, 133, 134, 135],
  sparkle: [110, 111, 112, 113],
  /** Heart to pick up. */
  heart: [99, 100, 101, 102],
  exclamation: 266,
  /** Off and on. */
  plate: [297, 298],
  lever: [299, 300],
  /** Closed and open. */
  chest: [0, 1],
  /** The same for the chest of two tiles, left and right half. */
  bigChest: [
    [9, 10],
    [11, 12],
  ],
} as const;

/** Digits 0 to 9 from `objects`. */
export const DIGIT_FRAMES = [534, 467, 468, 469, 470, 500, 501, 502, 503, 533] as const;

/** Frames from `log`. */
export const LOG_SLEEP_FRAMES = [4, 10, 16, 22] as const;
export const LOG_WALK_FRAMES = {
  down: [0, 1, 2, 3],
  up: [6, 7, 8, 9],
  right: [12, 13, 14, 15],
  left: [18, 19, 20, 21],
} as const;
