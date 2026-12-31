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

/** Framenummern zählen ab 0, zeilenweise von links oben. */
export const SHEETS = {
  /** Gras, Wege, Wasser, Klippen, Häuser, Burg. 40 Spalten. */
  overworld: { key: 'overworld', url: overworldUrl, frameWidth: 16, frameHeight: 16 },
  /** Höhlenboden, Wände, Abgründe, Wasser. 40 Spalten. */
  cave: { key: 'cave', url: caveUrl, frameWidth: 16, frameHeight: 16 },
  /** Böden, Wände, Möbel für Innenräume. 40 Spalten. */
  interior: { key: 'interior', url: interiorUrl, frameWidth: 16, frameHeight: 16 },
  /** Herzen, Truhen, Münzen, Töpfe, Effekte, Sprechblasen. 33 Spalten. */
  objects: { key: 'objects', url: objectsUrl, frameWidth: 16, frameHeight: 16 },
  /** Held: gehen, aufheben, tragen. 17 Spalten. */
  hero: { key: 'hero', url: characterUrl, frameWidth: 16, frameHeight: 32 },
  /** Dieselbe Datei im 32er-Raster für den Schwerthieb. 8 Spalten. */
  heroSword: { key: 'hero-sword', url: characterUrl, frameWidth: 32, frameHeight: 32 },
  /** Rohling für weitere Figuren: gehen. 4 Spalten. */
  npc: { key: 'npc', url: npcUrl, frameWidth: 16, frameHeight: 32 },
  /** Dorfbewohner, stehend. Je Zeile eine Person, Spalten nach `VILLAGER_COLUMNS`. */
  villagers: { key: 'villagers', url: villagersUrl, frameWidth: 16, frameHeight: 32 },
  /** Gegner Baumstamm: gehen, schlafen, aufwachen. 6 Spalten. */
  log: { key: 'log', url: logUrl, frameWidth: 32, frameHeight: 32 },
  /** Schrift ohne Umlaute (ein Buchstabe ist 8 x 16, also zwei Frames) und Dialograhmen. 30 Spalten. */
  font: { key: 'font', url: fontUrl, frameWidth: 8, frameHeight: 8 },
} as const satisfies Record<string, Sheet>;

/** Dialograhmen in `font`, in Pixeln. */
export const PANEL = { x: 0, y: 48, width: 240, height: 72 } as const;

export const HERO_WALK_FRAMES = {
  down: [0, 1, 2, 3],
  right: [17, 18, 19, 20],
  up: [34, 35, 36, 37],
  left: [51, 52, 53, 54],
} as const;

/** Frames aus `heroSword`. */
export const HERO_SWORD_FRAMES = {
  down: [32, 33, 34, 35],
  up: [40, 41, 42, 43],
  right: [48, 49, 50, 51],
  left: [56, 57, 58, 59],
} as const;

export const VILLAGER_COLUMNS = { down: 0, right: 1, up: 2, left: 3 } as const;

/** Frames aus `objects`. Herzen von voll bis leer. */
export const OBJECT_FRAMES = {
  hearts: [4, 5, 6, 7, 8],
  coin: [132, 133, 134, 135],
  sparkle: [110, 111, 112, 113],
  /** Herz zum Einsammeln. */
  heart: [99, 100, 101, 102],
  exclamation: 266,
  /** Jeweils aus und an. */
  plate: [297, 298],
  lever: [299, 300],
  /** Zu und offen. */
  chest: [0, 1],
} as const;

/** Ziffern 0 bis 9 aus `objects`. */
export const DIGIT_FRAMES = [534, 467, 468, 469, 470, 500, 501, 502, 503, 533] as const;

/** Frames aus `log`. */
export const LOG_SLEEP_FRAMES = [4, 10, 16, 22] as const;
export const LOG_WALK_FRAMES = {
  down: [0, 1, 2, 3],
  up: [6, 7, 8, 9],
  right: [12, 13, 14, 15],
  left: [18, 19, 20, 21],
} as const;
