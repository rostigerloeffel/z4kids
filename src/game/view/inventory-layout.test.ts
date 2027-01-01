import { describe, expect, it } from 'vitest';
import type { Area } from '../../core/place';
import { layoutInventory, nextSlot } from './inventory-layout';

/** Screens of phones in pixels of the menu, and the fixed picture with a keyboard. */
const areas = [
  { width: 130, height: 281 },
  { width: 128, height: 227 },
  { width: 128, height: 188 },
  { width: 281, height: 130 },
  { width: 227, height: 128 },
  { width: 284, height: 135 },
  { width: 256, height: 224 },
].flatMap((size) =>
  (['gear', 'costumes'] as const).flatMap((side) =>
    [false, true].map((hasFlip) => ({ area: { x: 0, y: 0, ...size }, side, hasFlip, ...size })),
  ),
);

const overlaps = (a: Area, b: Area): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe.each(areas)('Inventory on $width x $height, $side, with other side: $hasFlip', ({ area, side, hasFlip }) => {
  const { stage, panels, slots, done, flip, home, map } = layoutInventory(area, side, hasFlip);
  const buttons = flip ? [done, flip, home, map] : [done, home, map];
  const upper = stage ? [stage, ...panels] : panels;
  const places = flip ? [...slots, flip, home, map] : [...slots, home, map];

  it('fits on the screen', () => {
    for (const { x, y, width, height } of [...upper, ...buttons]) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(x + width).toBeLessThanOrEqual(area.width);
      expect(y + height).toBeLessThanOrEqual(area.height);
    }
  });

  it('has no parts that cover each other', () => {
    for (const parts of [[...upper, ...buttons], [...(stage ? [stage] : []), ...slots, ...buttons]]) {
      parts.forEach((part, index) => {
        expect(parts.slice(index + 1).some((other) => overlaps(part, other))).toBe(false);
      });
    }
  });

  it('leads to everything with the arrow keys', () => {
    const filled = places.filter(({ kind }) => kind !== undefined);
    const reached = new Set(filled.slice(0, 1));
    for (const slot of reached) {
      for (const direction of ['up', 'down', 'left', 'right'] as const) reached.add(nextSlot(places, slot, direction));
    }
    expect(reached.size).toBe(filled.length);
  });

  it('has the button to the other side only when there is one', () => {
    expect(flip !== undefined).toBe(hasFlip);
  });
});

describe.each(areas.filter(({ side }) => side === 'gear'))('Both sides on $width x $height, with other side: $hasFlip', ({ area, hasFlip }) => {
  const gear = layoutInventory(area, 'gear', hasFlip);
  const costumes = layoutInventory(area, 'costumes', hasFlip);

  it('have their buttons at the same place', () => {
    const buttons = ({ done, flip, home, map }: typeof gear): unknown => ({ done, flip, home, map });
    expect(buttons(costumes)).toEqual(buttons(gear));
  });

  it('show the rod and the net with the gear', () => {
    const kinds = gear.slots.map(({ kind }) => kind);
    expect(kinds).toEqual(expect.arrayContaining(['bow', 'rod', 'net']));
    expect(costumes.slots.some(({ kind }) => kind === 'rod' || kind === 'net')).toBe(false);
  });

  it('only go without the stage on a tiny upright phone', () => {
    expect(costumes.stage).toBeDefined();
    expect(gear.stage === undefined).toBe(area.height > area.width && area.height < 200);
  });
});
