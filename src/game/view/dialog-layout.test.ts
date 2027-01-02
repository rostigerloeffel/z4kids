import { describe, expect, it } from 'vitest';
import { BALANCING } from '../../content/balancing';
import { PEOPLE, personOf, type PersonId } from '../../content/people';
import { STORY_LINES } from '../../content/story';
import { layoutDialog, makeRoom, pagesIn } from './dialog-layout';
import { DEFAULT_FRAME, fixedFrame, type Frame } from './frame';
import { layoutText } from './text-layout';

const frames: readonly (readonly [string, Frame])[] = [
  ['a keyboard', fixedFrame({ width: 1366, height: 768 })],
  ['an upright phone', { ...DEFAULT_FRAME, width: 1170, height: 1992, zoom: 8, buttonsBottom: 512 }],
  ['a small upright phone', { ...DEFAULT_FRAME, width: 640, height: 920, zoom: 4, buttonsBottom: 256 }],
  ['a phone on its side', { ...DEFAULT_FRAME, width: 2250, height: 1026, zoom: 7, buttonsSide: 56 }],
  ['a tablet', { ...DEFAULT_FRAME, width: 1640, height: 2212, zoom: 8, buttonsBottom: 512 }],
];
const texts = [
  ...Object.values(BALANCING.combat.monsters).flatMap(({ phases = [] }) => phases.flatMap(({ tips = [] }) => tips.map((text) => ({ text, id: undefined })))),
  ...Object.values(STORY_LINES).map((text) => ({ text, id: undefined })),
  ...(Object.keys(PEOPLE) as PersonId[]).flatMap((id) => {
    const { greeting, quest, trade } = personOf(id);
    return [greeting, quest?.ask, quest?.thanks, trade?.sale, trade?.praise].flatMap((text) => (text === undefined ? [] : [{ text, id }]));
  }),
];

describe.each(frames)('Dialog with %s', (_, frame) => {
  const layout = layoutDialog(frame);

  it('is on the screen, at the bottom as well as at the top', () => {
    expect(layout.left).toBeGreaterThanOrEqual(0);
    expect((layout.left + layout.width) * frame.zoom).toBeLessThanOrEqual(frame.width);
    expect(layout.high).toBeGreaterThanOrEqual(0);
    expect(layout.low).toBeGreaterThan(layout.high);
  });

  it('shows every text on at most two pages without losing a letter', () => {
    for (const { text, id } of texts) {
      const glyphs = layoutText(text, id, 999, layout.textWidth);
      const pages = pagesIn(glyphs, layout.lines);
      expect(pages.length).toBeLessThanOrEqual(2);
      expect(pages.flat()).toHaveLength(glyphs.length);
      expect(Math.max(...pages.flat().map(({ line }) => line))).toBeLessThan(layout.lines);
      expect(Math.max(...glyphs.map(({ x, width }) => x + width))).toBeLessThanOrEqual(layout.textWidth);
    }
  });
});

describe('makeRoom', () => {
  const panel = { low: 80, high: 4, height: 60 };

  it('leaves the picture alone where the speaker is in sight', () => {
    expect(makeRoom(panel, 50, -100, 100)).toEqual({ isLow: true, shift: 0 });
    expect(makeRoom(panel, 120, -100, 100)).toEqual({ isLow: false, shift: 0 });
  });

  it('moves the picture as far as the scene allows', () => {
    expect(makeRoom(panel, 72, -100, 100)).toEqual({ isLow: true, shift: 6 });
    expect(makeRoom(panel, 72, -100, 0)).toEqual({ isLow: false, shift: -16 });
    expect(makeRoom(panel, 72, 0, 0)).toEqual({ isLow: true, shift: 0 });
  });
});
