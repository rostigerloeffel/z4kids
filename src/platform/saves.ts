import { isGear } from '../core/gear';
import { SAVE_VERSION, type SavedGame } from '../core/save';
import { COSTUME_SLOTS, isCostumePiece } from '../core/wardrobe';

/** Keeps one game beyond closing the page. */
export interface Saves {
  /** A damaged game counts as a missing one. */
  load(): SavedGame | undefined;
  save(game: SavedGame): void;
  clear(): void;
}

/** Other games may live on the same address. */
const KEY = 'z4kids-save';

/** Saves in the browser. Without storage, for example in private mode, the game runs on unsaved. */
export class BrowserSaves implements Saves {
  private readonly storage: () => Storage;

  constructor(storage: () => Storage = () => window.localStorage) {
    this.storage = storage;
  }

  load(): SavedGame | undefined {
    return attempt(() => {
      const saved: unknown = JSON.parse(this.storage().getItem(KEY) ?? 'null');
      return isSavedGame(saved) ? saved : undefined;
    });
  }

  save(game: SavedGame): void {
    attempt(() => {
      this.storage().setItem(KEY, JSON.stringify(game));
    });
  }

  clear(): void {
    attempt(() => {
      this.storage().removeItem(KEY);
    });
  }
}

/** Access alone can already fail, depending on the settings of the browser. */
function attempt<T>(action: () => T): T | undefined {
  try {
    return action();
  } catch {
    return undefined;
  }
}

type Fields = Readonly<Record<string, unknown>>;

const isObject = (value: unknown): value is Fields =>
  typeof value === 'object' && value !== null && !Array.isArray(value);
const isCount = (value: unknown): boolean => Number.isInteger(value) && Number(value) >= 0;
const isListOf = (value: unknown, isItem: (item: unknown) => boolean): boolean =>
  Array.isArray(value) && value.every(isItem);
const isText = (value: unknown): boolean => typeof value === 'string';

function isSavedGame(value: unknown): value is SavedGame {
  return (
    isObject(value) &&
    value.version === SAVE_VERSION &&
    isCount(value.world) &&
    isSpot(value.spot) &&
    isCount(value.score) &&
    isGearSet(value.gear) &&
    (value.wardrobe === undefined || isWardrobe(value.wardrobe)) &&
    isObject(value.bag) &&
    Object.values(value.bag).every(isCount) &&
    isListOf(value.helped, isText) &&
    isListOf(value.deeds, isText) &&
    (value.catches === undefined || isListOf(value.catches, isText)) &&
    (value.basket === undefined || (isObject(value.basket) && Object.values(value.basket).every(isCount))) &&
    (value.told === undefined || isText(value.told)) &&
    isObject(value.places) &&
    Object.values(value.places).every(isProgress)
  );
}

function isSpot(value: unknown): boolean {
  if (!isObject(value) || !isObject(value.position)) return false;
  const { x, y } = value.position;
  return (
    isText(value.place) &&
    Number.isFinite(x) &&
    Number.isFinite(y) &&
    ['up', 'down', 'left', 'right'].some((direction) => direction === value.facing)
  );
}

function isGearSet(value: unknown): boolean {
  if (!isObject(value)) return false;
  const { owned, weapon, shield, item, previousItem } = value;
  const isOwned = (kind: unknown): boolean => Array.isArray(owned) && owned.includes(kind);
  return (
    isListOf(owned, isGear) &&
    isOwned(weapon) &&
    [shield, item, previousItem].every((kind) => kind === undefined || isOwned(kind))
  );
}

function isWardrobe(value: unknown): boolean {
  if (!isObject(value) || !isObject(value.worn)) return false;
  const { owned, worn } = value;
  return (
    isListOf(owned, isCostumePiece) &&
    Object.entries(worn).every(
      ([slot, kind]) =>
        COSTUME_SLOTS.some((known) => known === slot) && Array.isArray(owned) && owned.includes(`${String(kind)}-${slot}`),
    )
  );
}

function isProgress(value: unknown): boolean {
  return (
    isObject(value) &&
    ['coins', 'opened', 'pulled', 'unlocked', 'taken', 'cleared'].every((part) => isListOf(value[part], isText))
  );
}
