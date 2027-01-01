import { describe, expect, it } from 'vitest';
import { LAND_IDS, MAPS, storeysOf } from '../../content/world';
import type { Area } from '../../core/place';
import { fitChart, layoutChart, MAX_STOREYS, TABS } from './chart-layout';

/** Screens of phones in pixels of the menu, and the fixed picture with a keyboard. */
const areas = [
  { width: 130, height: 281 },
  { width: 128, height: 227 },
  { width: 128, height: 188 },
  { width: 281, height: 130 },
  { width: 227, height: 128 },
  { width: 284, height: 135 },
  { width: 256, height: 224 },
].map((size) => ({ x: 0, y: 0, ...size }));
/** A pixel of the menu is at least 2 CSS pixels wide, and a thumb needs 48 of them. */
const THUMB = 24;

const overlaps = (a: Area, b: Area): boolean =>
  a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

describe.each(areas)('Map on $width x $height', (area) => {
  const { paper, tabs, storeys, done } = layoutChart(area);
  const buttons = [...tabs, ...storeys, done];

  it('fits on the screen without parts that cover each other', () => {
    [paper, ...buttons].forEach((part, index, parts) => {
      expect(part.x).toBeGreaterThanOrEqual(0);
      expect(part.y).toBeGreaterThanOrEqual(0);
      expect(part.x + part.width).toBeLessThanOrEqual(area.width);
      expect(part.y + part.height).toBeLessThanOrEqual(area.height);
      expect(parts.slice(index + 1).some((other) => overlaps(part, other))).toBe(false);
    });
  });

  it('has buttons that a thumb hits', () => {
    expect(Math.min(...buttons.flatMap(({ width, height }) => [width, height]))).toBeGreaterThanOrEqual(THUMB);
  });

  it.each(Object.keys(MAPS))('shows all of %s in whole pixels of the screen', (id) => {
    const menuZoom = 4;
    const floors = storeysOf(id);
    const size = {
      width: 2 * Math.max(...floors.map(({ area: { columns } }) => columns)),
      height: 2 * Math.max(...floors.map(({ area: { rows } }) => rows)),
    };
    const { x, y, width, height, zoom } = fitChart(paper, size, menuZoom);
    expect(zoom).toBeGreaterThan(0);
    for (const length of [x, y, zoom]) expect(length * menuZoom).toBeCloseTo(Math.round(length * menuZoom));
    expect(x).toBeGreaterThanOrEqual(paper.x);
    expect(y).toBeGreaterThanOrEqual(paper.y);
    expect(x + width).toBeLessThanOrEqual(paper.x + paper.width);
    expect(y + height).toBeLessThanOrEqual(paper.y + paper.height);
  });
});

describe('Buttons of the map', () => {
  it('are enough for every land and every floor', () => {
    expect(LAND_IDS.length + 1).toBeLessThanOrEqual(TABS);
    for (const id of Object.keys(MAPS)) expect(storeysOf(id).length).toBeLessThanOrEqual(MAX_STOREYS);
  });
});
