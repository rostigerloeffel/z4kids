import { describe, expect, it } from 'vitest';
import { MAPS } from '../world';
import { musicFor, type MusicName } from '.';

const scenes = Object.entries(MAPS).flatMap(([place, map]) =>
  (map?.scenes ?? []).map(({ id }) => ({ place, id })),
);
const musicIn = (scene: string): MusicName | undefined => {
  const found = scenes.find(({ id }) => id === scene);
  return found && musicFor(found.place, found.id);
};

describe('Music', () => {
  it.each([
    ['village', 'village'],
    ['snow-village', 'village'],
    ['shop', 'village'],
    ['river-meadows', 'meadow'],
    ['deep-forest', 'forest'],
    ['cliff-beach', 'coast'],
    ['castle-hall', 'mountains'],
    ['glacier', 'snow'],
    ['cactus-field', 'desert'],
    ['golden-wood', 'autumn'],
    ['crystal-cave', 'cave'],
  ])('fits the place in "%s"', (scene, music) => {
    expect(musicIn(scene)).toBe(music);
  });

  it('tells caves and temples apart', () => {
    expect(musicFor('mine', '')).toBe('cave');
    expect(musicFor('ice-temple', '')).toBe('temple');
  });

  it('falls back to village music only for houses', () => {
    const quiet = scenes.filter(({ place, id }) => musicFor(place, id) === 'village');
    expect(new Set(quiet.map(({ id }) => id))).toEqual(
      new Set([
        'village', 'snow-village', 'caravan-camp', 'autumn-hamlet',
        'home', 'shop', 'tailor', 'elder', 'shed', 'farmhouse', 'hut', 'snow-lodge', 'caravan-house', 'herb-house', 'wood-hut',
      ]),
    );
  });
});
