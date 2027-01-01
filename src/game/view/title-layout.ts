import type { Area } from '../../core/place';

export interface SlotCard extends Area {
  /** Asks whether the game should go. While it asks, the way back is here, so that a double tap erases nothing. */
  readonly bin: Area;
  /** Erases, only there while it asks. */
  readonly erase: Area;
}

export interface TitleLayout {
  readonly logo: Area;
  /** On a low screen the cards need the place of the logo. */
  readonly hasLogoAboveCards: boolean;
  /** Leads from the title to the cards. */
  readonly play: Area;
  /** One per slot, in the same order. */
  readonly cards: readonly SlotCard[];
}

const LOGO = { width: 120, height: 38 };
const PLAY = { width: 40, height: 30 };
const CARD = { width: 120, height: 36 };
const BUTTON = 24;
/** Between the edge of a card and its buttons. A card has a thick lower edge. */
const EDGE = { right: 6, top: 5 };
const BUTTON_GAP = 4;
const GAP = 3;
const LOGO_GAP = 6;
/** Further down the logo would cover the hero. */
const LOGO_TOP = { min: 6, max: 24 };
/** Share of the height above the button, so that it lies below the hero. */
const PLAY_TOP = 0.66;

/** Divides the free area of the screen, all in pixels of the menu. */
export function layoutTitle(area: Area, slots: number): TitleLayout {
  const centered = (width: number): number => area.x + Math.floor((area.width - width) / 2);
  const cardsHeight = slots * CARD.height + (slots - 1) * GAP;
  const withLogo = LOGO.height + LOGO_GAP + cardsHeight;
  const hasLogoAboveCards = withLogo <= area.height;
  const top = Math.max(0, Math.floor((area.height - (hasLogoAboveCards ? withLogo : cardsHeight)) / 2));
  const logoTop = hasLogoAboveCards ? Math.min(LOGO_TOP.max, top) : LOGO_TOP.min;
  const first = area.y + top + (hasLogoAboveCards ? LOGO.height + LOGO_GAP : 0);
  return {
    logo: { ...LOGO, x: centered(LOGO.width), y: area.y + logoTop },
    hasLogoAboveCards,
    play: { ...PLAY, x: centered(PLAY.width), y: area.y + Math.floor(area.height * PLAY_TOP) },
    cards: Array.from({ length: slots }, (_, index) => {
      const card = { ...CARD, x: centered(CARD.width), y: first + index * (CARD.height + GAP) };
      const bin = { x: card.x + CARD.width - EDGE.right - BUTTON, y: card.y + EDGE.top, width: BUTTON, height: BUTTON };
      return { ...card, bin, erase: { ...bin, x: bin.x - BUTTON - BUTTON_GAP } };
    }),
  };
}
