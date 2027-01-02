import { personOf, type PersonId } from '../../content/people';
import { DIGIT_FRAMES, OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { costumeIcon, GEAR_FRAMES, GEAR_ICONS, GOODS_FRAMES, INSECT_SIGN, LETTERS, LETTER_WIDTHS, wareIcon } from '../../content/tilesets/z4kids';
import { isGear } from '../../core/gear';
import type { Condition, CostumePiece, GoodsKind, Reward } from '../../core/place';
import type { Talk } from '../../core/state';
import { isCostumePiece } from '../../core/wardrobe';

/** Distance of two lines with pictures in the text, as in every dialog. */
export const LINE_HEIGHT = 17;
/** Distance of two lines with nothing but letters, as in every menu. */
export const LETTER_LINE = 13;
/** Width of a line in the widest dialog panel, where every text fits into `MAX_LINES`. */
export const TEXT_WIDTH = 218;
export const MAX_LINES = 2;

const ICON_WIDTH = 16;
const DIGIT_WIDTH = 11;
const SPACE_WIDTH = 4;

export interface Glyph {
  readonly sheet: 'letters' | 'goods' | 'objects' | 'items' | 'magic' | 'gear' | 'costumes' | 'insects';
  readonly frame: number;
  readonly width: number;
  /** Position among the wanted items, so that carried ones get a check mark. */
  readonly wish?: number;
}

export interface PlacedGlyph extends Glyph {
  readonly x: number;
  readonly line: number;
}

/** Somebody made of stone cannot say a word, the eyes speak. */
const SILENCE = '... blinzel, blinzel ...';

/** The text for the current part of the talk. What somebody says in passing depends on what has happened. */
export function textOf(
  id: PersonId,
  { part, deed, page = 0 }: Pick<Talk, 'part' | 'deed' | 'page'>,
  hasHappened: (condition: Condition) => boolean,
): string {
  const { greeting, earlier, quest, trade, encounters = [] } = personOf(id);
  if (part === 'stone') return SILENCE;
  const encounter = part === 'deed' && encounters.find((other) => other.deed === deed);
  if (encounter) return encounter.texts[page] ?? encounter.texts[0];
  if (quest && part === 'ask') return quest.ask;
  if (quest && part === 'thanks') return quest.thanks;
  if (trade && part === 'sale') return trade.sale;
  if (trade && part === 'present') return trade.praise;
  return earlier && !hasHappened(earlier.until) ? earlier.text : greeting;
}

/** Replaces placeholders with pictures and wraps between words. `coins` is what a sale has brought in. */
export function layoutText(text: string, id?: PersonId, coins = 0, maxWidth = TEXT_WIDTH): PlacedGlyph[] {
  const placed: PlacedGlyph[] = [];
  let [x, line] = [0, 0];
  for (const word of text.split(' ')) {
    const glyphs = glyphsOf(word, id, coins);
    const width = glyphs.reduce((sum, glyph) => sum + glyph.width + 1, -1);
    if (x > 0 && x + width > maxWidth) {
      x = 0;
      line++;
    }
    for (const glyph of glyphs) {
      placed.push({ ...glyph, x, line });
      x += glyph.width + 1;
    }
    x += SPACE_WIDTH;
  }
  return placed;
}

function glyphsOf(word: string, id: PersonId | undefined, coins: number): Glyph[] {
  return word.split(/(\{[\w-]+\})/).flatMap((part) => {
    const name = /^\{([\w-]+)\}$/.exec(part)?.[1];
    return name === undefined ? Array.from(part, letter) : pictures(name, id, coins);
  });
}

function letter(char: string): Glyph {
  const frame = LETTERS.indexOf(char);
  if (frame < 0) throw new Error(`The font has no character "${char}".`);
  return { sheet: 'letters', frame, width: Number(LETTER_WIDTHS[frame]) };
}

function pictures(name: string, id: PersonId | undefined, coins: number): Glyph[] {
  const { quest, trade } = id ? personOf(id) : {};
  if (quest && name === 'goal') {
    return Array.from({ length: quest.amount }, (_, wish) => ({ ...goods(quest.kind), wish }));
  }
  if (quest && name === 'reward') return rewardPictures(quest.reward);
  if (trade && name === 'present') return rewardPictures(trade.present);
  if (name === 'pot') return [object(OBJECT_FRAMES.pot, ICON_WIDTH)];
  if (name === 'coins') return rewardPictures({ kind: 'coins', amount: coins });
  if (name === 'book') return [{ sheet: 'gear', frame: GEAR_FRAMES.book, width: ICON_WIDTH }];
  if (name === 'insect-book') return [{ sheet: 'gear', frame: GEAR_FRAMES.insectBook, width: ICON_WIDTH }];
  if (name === 'insect') return [{ sheet: 'insects', frame: INSECT_SIGN, width: ICON_WIDTH }];
  if (isGoods(name)) return [goods(name)];
  if (isGear(name)) return [{ ...GEAR_ICONS[name], width: ICON_WIDTH }];
  if (isCostumePiece(name)) return [costume(name)];
  throw new Error(`Unknown placeholder "${name}".`);
}

function rewardPictures(reward: Reward): Glyph[] {
  if (reward.kind === 'heart') return [object(OBJECT_FRAMES.heart[0], ICON_WIDTH)];
  if (reward.kind !== 'coins') return [{ ...wareIcon(reward), width: ICON_WIDTH }];
  return [
    ...Array.from(String(reward.amount), (digit) =>
      object(DIGIT_FRAMES[Number(digit)] ?? DIGIT_FRAMES[0], DIGIT_WIDTH),
    ),
    object(OBJECT_FRAMES.coin[0], ICON_WIDTH),
  ];
}

function isGoods(name: string): name is GoodsKind {
  return Object.hasOwn(GOODS_FRAMES, name);
}

function goods(kind: GoodsKind): Glyph {
  return { sheet: 'goods', frame: GOODS_FRAMES[kind], width: ICON_WIDTH };
}

function costume(piece: CostumePiece): Glyph {
  return { sheet: 'costumes', frame: costumeIcon(piece), width: ICON_WIDTH };
}

function object(frame: number, width: number): Glyph {
  return { sheet: 'objects', frame, width };
}
