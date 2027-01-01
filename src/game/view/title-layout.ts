import type { Area, Point } from '../../core/place';

export interface SlotCard extends Area {
  /** Asks whether the game should go. While it asks, the way back is here, so that a double tap erases nothing. */
  readonly bin: Area;
  /** Erases, only there while it asks. */
  readonly erase: Area;
}

export interface TitleLayout {
  /** Missing where only the cards fit. */
  readonly logo?: (Area & { readonly isLarge: boolean }) | undefined;
  /** Side by side the cards are tall, on a narrow screen they lie on top of each other. */
  readonly isRow: boolean;
  /** One per slot, in the same order. */
  readonly cards: readonly SlotCard[];
  /** Middle of the picture where the meadow begins. Above it are castle and sky. */
  readonly ridge: Point;
  /** Is there room between logo and cards for the hero and the castle? */
  readonly hasView: boolean;
}

const SMALL_LOGO = { width: 120, height: 38 };
const LARGE_LOGO = { width: 208, height: 62 };
const TALL_CARD = { width: 72, height: 76 };
const WIDE_CARD = { width: 120, height: 40 };
const BUTTON = 24;
/** Between the edge of a card and its buttons. */
const EDGE = { right: 7, top: 7 };
const BUTTON_GAP = 2;
const GAP = { row: 4, column: 3 };
const LOGO_GAP = 2;
/** Share of the free height above the logo, the rest shows the castle. */
const MARGIN = 0.1;
/** Below the cards is the key that chooses one. */
const KEY_HEIGHT = 18;
/** So much has to be free between logo and cards to see anything there. */
const MIN_VIEW = 60;
/** More would only be empty sky. */
const MAX_VIEW = 112;
/** The hero stands on the meadow above the cards. */
const RIDGE_ABOVE_CARDS = 11;
const LOW_RIDGE = 16;

/** Divides the free area of the screen, all in pixels of the menu. */
export function layoutTitle(area: Area, slots: number): TitleLayout {
  const centered = (width: number): number => area.x + Math.floor((area.width - width) / 2);
  const rowWidth = slots * TALL_CARD.width + (slots - 1) * GAP.row;
  const isRow = rowWidth <= area.width;
  const card = isRow ? TALL_CARD : WIDE_CARD;
  const cardsHeight = isRow ? card.height : slots * card.height + (slots - 1) * GAP.column;

  const isLarge = LARGE_LOGO.width <= area.width && LARGE_LOGO.height + MIN_VIEW + cardsHeight + KEY_HEIGHT <= area.height;
  const size = isLarge ? LARGE_LOGO : SMALL_LOGO;
  const hasLogo = size.height + LOGO_GAP + cardsHeight <= area.height;
  const free = Math.max(0, area.height - cardsHeight - (hasLogo ? size.height + LOGO_GAP : 0));
  const margin = Math.floor(hasLogo ? Math.max(free * MARGIN, (free - MAX_VIEW) / 2) : free / 2);
  const below = hasLogo ? Math.max(margin, Math.min(KEY_HEIGHT, free - margin)) : margin;
  const first = area.y + area.height - below - cardsHeight;
  const hasView = hasLogo && free - margin - below >= MIN_VIEW;

  return {
    logo: hasLogo ? { ...size, isLarge, x: centered(size.width), y: area.y + margin } : undefined,
    isRow,
    hasView,
    ridge: {
      x: area.x + Math.floor(area.width / 2),
      y: hasView ? first - RIDGE_ABOVE_CARDS : area.y + area.height - LOW_RIDGE,
    },
    cards: Array.from({ length: slots }, (_, index) => {
      const corner = isRow
        ? { x: centered(rowWidth) + index * (card.width + GAP.row), y: first }
        : { x: centered(card.width), y: first + index * (card.height + GAP.column) };
      const bin = { x: corner.x + card.width - EDGE.right - BUTTON, y: corner.y + EDGE.top, width: BUTTON, height: BUTTON };
      return { ...card, ...corner, bin, erase: { ...bin, x: bin.x - BUTTON - BUTTON_GAP } };
    }),
  };
}
