import type { Area, Point } from '../../core/place';

export interface BestiaryLayout {
  /** Here the chosen card tells more. */
  readonly detail: Area;
  readonly panel: Area;
  /** One per monster, in the same order. */
  readonly cards: readonly Area[];
  readonly done: Area;
  /** Parts of the detail. Large monsters appear in full size where there is room. */
  readonly picture: Area;
  /** Number of victories and the way to the star, `isLevel` side by side instead of stacked. */
  readonly victories: Area & { readonly isLevel: boolean };
  readonly name: Point;
  readonly haunts: Area;
  readonly story: Area;
}

const PADDING = 4;
const GAP = 3;
const SPACE = 4;
/** A thumb still hits the smaller one. */
const CARD = { min: 24, max: 28 };
const CARD_GAP = 2;
/** More than the picture where there is room. */
const DONE = { width: 30, height: 26 };
const PICTURE = { small: 24, large: 48 };

export const NAME_LINE = 13;
export const HAUNT_LINE = 17;
export const STORY_LINE = 13;
const VICTORIES_WIDTH = 64;

const UPRIGHT = { columns: 5, detail: { min: 103, max: 138 } };
const LEVEL = { columns: 8, detail: { min: 66, max: 82 } };

/**
 * One page for `count` monsters, all in pixels of the menu. Nobody has to turn pages. Upright the button to go back is in the
 * corner of the detail, otherwise it takes the last place among the cards.
 */
export function layoutBestiary(area: Area, count: number): BestiaryLayout {
  const isUpright = area.height > area.width;
  const { columns, detail: limits } = isUpright ? UPRIGHT : LEVEL;
  const rows = Math.ceil((isUpright ? count : count + 1) / columns);
  const inner = area.width - 2 * PADDING;
  const room = area.height - limits.min - GAP - 2 * PADDING - (rows - 1) * CARD_GAP;
  const size = Math.max(CARD.min, Math.min(CARD.max, Math.floor(inner / columns), Math.floor(room / rows)));
  const gap = Math.min(CARD_GAP, Math.floor((inner - columns * size) / (columns - 1)));
  const lengthOf = (cards: number): number => cards * size + (cards - 1) * gap + 2 * PADDING;
  const [width, height] = [lengthOf(columns), lengthOf(rows)];

  const detailHeight = Math.min(limits.max, area.height - height - GAP);
  const x = area.x + Math.floor((area.width - width) / 2);
  const y = area.y + Math.max(0, Math.floor((area.height - detailHeight - GAP - height) / 2));
  const detail = { x, y, width, height: detailHeight };
  const panel = { x, y: y + detailHeight + GAP, width, height };
  const place = (index: number): Area => ({
    x: panel.x + PADDING + (index % columns) * (size + gap),
    y: panel.y + PADDING + Math.floor(index / columns) * (size + gap),
    width: size,
    height: size,
  });
  return {
    detail,
    panel,
    cards: Array.from({ length: count }, (_, index) => place(index)),
    ...(isUpright ? stacked(detail) : { ...sideBySide(detail), done: place(rows * columns - 1) }),
  };
}

type Parts = Pick<BestiaryLayout, 'picture' | 'victories' | 'name' | 'haunts' | 'story'>;

/** Picture, victories and button in one row, below them the text over the whole width. */
function stacked({ x, y, width, height }: Area): Parts & Pick<BestiaryLayout, 'done'> {
  const [left, top, inner] = [x + PADDING, y + PADDING, width - 2 * PADDING];
  const isRoomy = height >= UPRIGHT.detail.max - STORY_LINE;
  const size = isRoomy ? PICTURE.large : PICTURE.small;
  const done = { ...DONE, x: left + inner - DONE.width, y: top };
  const textTop = top + Math.max(size, DONE.height) + (isRoomy ? 2 : 0);
  const storyTop = textTop + NAME_LINE + HAUNT_LINE;
  const factsLeft = left + size + SPACE;
  return {
    done,
    picture: { x: left, y: top, width: size, height: size },
    victories: { x: factsLeft, y: top + (isRoomy ? 8 : 0), width: done.x - GAP - factsLeft, height: DONE.height, isLevel: false },
    name: { x: left, y: textTop },
    haunts: { x: left, y: textTop + NAME_LINE, width: inner, height: HAUNT_LINE },
    story: { x: left, y: storyTop, width: inner, height: y + height - PADDING - storyTop },
  };
}

/** Picture on the left, name and victories in the first line beside it. */
function sideBySide({ x, y, width, height }: Area): Parts {
  const top = y + PADDING;
  const size = height >= LEVEL.detail.max ? PICTURE.large : PICTURE.small;
  const left = x + PADDING + size + 2 * SPACE;
  const inner = x + width - PADDING - left;
  const storyTop = top + NAME_LINE + HAUNT_LINE;
  return {
    picture: { x: x + PADDING + 2, y: y + Math.floor((height - size) / 2), width: size, height: size },
    victories: { x: left + inner - VICTORIES_WIDTH, y: top, width: VICTORIES_WIDTH, height: NAME_LINE, isLevel: true },
    name: { x: left, y: top },
    haunts: { x: left, y: top + NAME_LINE, width: inner, height: HAUNT_LINE },
    story: { x: left, y: storyTop, width: inner, height: y + height - PADDING - storyTop },
  };
}
