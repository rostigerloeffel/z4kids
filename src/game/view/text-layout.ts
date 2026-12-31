import { personOf, type PersonId } from '../../content/people';
import { DIGIT_FRAMES, OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { GOODS_FRAMES, LETTERS, LETTER_WIDTHS } from '../../content/tilesets/z4kids';
import type { GoodsKind } from '../../core/place';
import type { Talk } from '../../core/state';

export const LINE_HEIGHT = 18;
/** So breit darf eine Zeile im Dialograhmen sein. */
export const TEXT_WIDTH = 214;
export const MAX_LINES = 2;

const ICON_WIDTH = 16;
const DIGIT_WIDTH = 11;
const SPACE_WIDTH = 4;

export interface Glyph {
  readonly sheet: 'letters' | 'goods' | 'objects';
  readonly frame: number;
  readonly width: number;
  /** Wievieltes der gewünschten Dinge, damit Vorhandenes ein Häkchen bekommt. */
  readonly wish?: number;
}

export interface PlacedGlyph extends Glyph {
  readonly x: number;
  readonly line: number;
}

/** Der Text zum Stand des Gesprächs. */
export function textOf(id: PersonId, part: Talk['part']): string {
  const { greeting, quest } = personOf(id);
  if (quest && part === 'ask') return quest.ask;
  if (quest && part === 'thanks') return quest.thanks;
  return greeting;
}

/** Ersetzt Platzhalter durch Bilder und bricht zwischen Wörtern um. */
export function layoutText(text: string, id: PersonId): PlacedGlyph[] {
  const placed: PlacedGlyph[] = [];
  let [x, line] = [0, 0];
  for (const word of text.split(' ')) {
    const glyphs = glyphsOf(word, id);
    const width = glyphs.reduce((sum, glyph) => sum + glyph.width + 1, -1);
    if (x > 0 && x + width > TEXT_WIDTH) {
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

function glyphsOf(word: string, id: PersonId): Glyph[] {
  return word.split(/(\{\w+\})/).flatMap((part) => {
    const name = /^\{(\w+)\}$/.exec(part)?.[1];
    return name === undefined ? Array.from(part, letter) : pictures(name, id);
  });
}

function letter(char: string): Glyph {
  const frame = LETTERS.indexOf(char);
  if (frame < 0) throw new Error(`Das Zeichen "${char}" fehlt in der Schrift.`);
  return { sheet: 'letters', frame, width: Number(LETTER_WIDTHS[frame]) };
}

function pictures(name: string, id: PersonId): Glyph[] {
  const { quest } = personOf(id);
  if (quest && name === 'goal') {
    return Array.from({ length: quest.amount }, (_, wish) => ({ ...goods(quest.kind), wish }));
  }
  if (quest && name === 'reward') {
    const { reward } = quest;
    if (reward.kind === 'heart') return [object(OBJECT_FRAMES.heart[0], ICON_WIDTH)];
    return [
      ...Array.from(String(reward.amount), (digit) =>
        object(DIGIT_FRAMES[Number(digit)] ?? DIGIT_FRAMES[0], DIGIT_WIDTH),
      ),
      object(OBJECT_FRAMES.coin[0], ICON_WIDTH),
    ];
  }
  if (isGoods(name)) return [goods(name)];
  throw new Error(`Den Platzhalter "${name}" gibt es nicht.`);
}

function isGoods(name: string): name is GoodsKind {
  return Object.hasOwn(GOODS_FRAMES, name);
}

function goods(kind: GoodsKind): Glyph {
  return { sheet: 'goods', frame: GOODS_FRAMES[kind], width: ICON_WIDTH };
}

function object(frame: number, width: number): Glyph {
  return { sheet: 'objects', frame, width };
}
