import type { Area } from '../../core/place';

export interface CollectionLayout {
  /** Here the chosen card tells more. */
  readonly detail: Area;
  readonly panel: Area;
  /** One per species, in the same order. */
  readonly cards: readonly Area[];
  readonly done: Area;
}

const COLUMNS = { upright: 4, level: 8 };
const CARD_MAX = 28;
const GAP_MAX = 2;
const PADDING = 4;
const GAP = 3;
const DETAIL_HEIGHT = { min: 48, max: 64 };
/** More than the picture, so that a thumb hits it. Not wider, the longest name needs the room beside it. */
const DONE = { width: 30, height: 30 };

/** One page for `count` species, all in pixels of the menu. Nobody has to turn pages. */
export function layoutCollection(area: Area, count: number): CollectionLayout {
  const columns = area.height > area.width ? COLUMNS.upright : COLUMNS.level;
  const rows = Math.ceil(count / columns);
  const inner = area.width - 2 * PADDING;
  const size = Math.min(CARD_MAX, Math.floor((inner + 1) / columns) - 1);
  const gap = Math.min(GAP_MAX, Math.floor((inner - columns * size) / (columns - 1)));
  const lengthOf = (cards: number): number => cards * size + (cards - 1) * gap + 2 * PADDING;
  const [width, height] = [lengthOf(columns), lengthOf(rows)];

  const free = area.height - height - GAP;
  const detailHeight = Math.min(DETAIL_HEIGHT.max, Math.max(DETAIL_HEIGHT.min, free));
  const x = area.x + Math.floor((area.width - width) / 2);
  const y = area.y + Math.max(0, Math.floor((area.height - detailHeight - GAP - height) / 2));
  const panel = { x, y: y + detailHeight + GAP, width, height };
  return {
    detail: { x, y, width: width - DONE.width - GAP, height: detailHeight },
    panel,
    cards: Array.from({ length: count }, (_, index) => ({
      x: panel.x + PADDING + (index % columns) * (size + gap),
      y: panel.y + PADDING + Math.floor(index / columns) * (size + gap),
      width: size,
      height: size,
    })),
    done: { ...DONE, x: x + width - DONE.width, y: y + Math.floor((detailHeight - DONE.height) / 2) },
  };
}
