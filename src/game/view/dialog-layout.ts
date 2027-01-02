import { PANEL } from '../../content/tilesets/armm1998';
import type { GameState } from '../../core/state';
import type { Frame } from './frame';
import { LINE_HEIGHT, type PlacedGlyph } from './text-layout';

/** All lengths are in image pixels, rows count from the top of the screen. */
export interface DialogLayout {
  readonly left: number;
  readonly width: number;
  readonly height: number;
  /** Upper edge at the bottom of the screen and at its top. */
  readonly low: number;
  readonly high: number;
  /** Room for the text. What does not fit follows on the next page. */
  readonly textWidth: number;
  readonly lines: number;
}

const MARGIN = { side: 2, edge: 4 };
/** Between the edge of the panel and name and text. */
export const DIALOG_PADDING = { x: 11, top: 5, bottom: 7 };
export const NAME_HEIGHT = 14;
/** On an upright phone a line is so short that one more is needed. */
const WIDE_TEXT = 180;
/** Space above and below the position of whoever is speaking. */
const HEAD = 24;
const FEET = 14;

/** The panel looks the same for everybody who speaks. */
export function layoutDialog({ width, height, zoom, insets, coveredBottom, buttonsBottom, buttonsSide }: Frame): DialogLayout {
  const inset = Math.ceil(Math.max(insets.left, insets.right) / zoom);
  const whole = Math.floor(width / zoom);
  const panelWidth = Math.min(PANEL.width, whole - 2 * (inset + buttonsSide + MARGIN.side));
  const textWidth = panelWidth - 2 * DIALOG_PADDING.x;
  const lines = textWidth < WIDE_TEXT ? 3 : 2;
  const panelHeight = DIALOG_PADDING.top + NAME_HEIGHT + lines * LINE_HEIGHT + DIALOG_PADDING.bottom;
  const hidden = coveredBottom + Math.max(buttonsBottom, insets.bottom);
  return {
    left: Math.floor((whole - panelWidth) / 2),
    width: panelWidth,
    height: panelHeight,
    low: Math.floor((height - hidden) / zoom) - panelHeight - MARGIN.edge,
    high: Math.ceil(insets.top / zoom) + MARGIN.edge,
    textWidth,
    lines,
  };
}

/** The lines of a text in portions that fit into the panel. */
export function pagesIn(glyphs: readonly PlacedGlyph[], lines: number): PlacedGlyph[][] {
  const pages: PlacedGlyph[][] = [];
  for (const glyph of glyphs) {
    const page = Math.floor(glyph.line / lines);
    (pages[page] ??= []).push({ ...glyph, line: glyph.line % lines });
  }
  return pages;
}

/** Height in the world of whoever is speaking. The companion flies beside the hero. */
export function speakerY({ talk, player, villagers }: Pick<GameState, 'talk' | 'player' | 'villagers'>): number {
  if (!talk || talk.part === 'tale' || talk.part === 'tip' || talk.part === 'catch') return player.y;
  return villagers[talk.villager]?.y ?? player.y;
}

/**
 * The panel never covers the one who is speaking. On a small screen the picture moves for that, down by `shift`
 * image pixels. `speaker` is their row on the screen, and the picture can move by `least` to `most`.
 */
export function makeRoom(
  { low, high, height }: Pick<DialogLayout, 'low' | 'high' | 'height'>,
  speaker: number,
  least: number,
  most: number,
): { readonly isLow: boolean; readonly shift: number } {
  const forLow = Math.max(0, speaker + FEET - low);
  const forHigh = Math.min(0, speaker - HEAD - high - height);
  if (forLow === 0) return { isLow: true, shift: 0 };
  if (forHigh === 0) return { isLow: false, shift: 0 };
  if (forLow <= most) return { isLow: true, shift: forLow };
  if (forHigh >= least) return { isLow: false, shift: forHigh };
  return forLow <= -forHigh ? { isLow: true, shift: most } : { isLow: false, shift: least };
}
