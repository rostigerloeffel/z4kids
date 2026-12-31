import { describe, expect, it } from 'vitest';
import { PANEL } from '../../content/tilesets/armm1998';
import { fixedFrame, fullFrame } from './frame';

const ROOM = { width: 256, height: 224 };
const FIELD = { width: 512, height: 448 };
const insets = { top: 0, right: 0, bottom: 0, left: 0 };
const covered = { bottom: 0, buttonsBottom: 0, buttonsSide: 0 };
const screens = [
  { width: 750, height: 1266 },
  { width: 1334, height: 662 },
  { width: 1170, height: 2300 },
  { width: 2532, height: 1020 },
  { width: 1082, height: 2047 },
  { width: 2048, height: 1400 },
];

describe('fixedFrame', () => {
  it('shows the same section in whole steps', () => {
    expect(fixedFrame({ width: 1920, height: 1080 })).toMatchObject({ width: 1024, height: 896, worldZoom: 4, overlayZoom: 4 });
    expect(fixedFrame({ width: 200, height: 100 }).worldZoom).toBe(1);
  });
});

describe('fullFrame', () => {
  it.each(screens)('fills $width x $height with the scene alone, in whole steps', (screen) => {
    for (const scene of [ROOM, FIELD]) {
      const { width, height, worldZoom } = fullFrame(screen, scene, covered, insets);
      expect({ width, height }).toEqual(screen);
      expect(Number.isInteger(worldZoom)).toBe(true);
      expect(width / worldZoom).toBeLessThanOrEqual(scene.width);
      expect(height / worldZoom).toBeLessThanOrEqual(scene.height);
    }
  });

  it.each(screens)('leaves room for a dialog on $width x $height', (screen) => {
    const { overlayZoom } = fullFrame(screen, ROOM, covered, insets);
    expect(overlayZoom * PANEL.width).toBeLessThanOrEqual(screen.width);
  });

  it('shows more of the world outdoors than in a room', () => {
    const phone = { width: 750, height: 1266 };
    expect(fullFrame(phone, FIELD, covered, insets).worldZoom).toBeLessThan(
      fullFrame(phone, ROOM, covered, insets).worldZoom,
    );
  });
});
