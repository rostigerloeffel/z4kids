import { describe, expect, it } from 'vitest';
import { sceneAt } from '../core/place';
import { BALANCING } from './balancing';
import { BESTIARY, type Haunt } from './bestiary';
import { landscapeOf } from './insects';
import { waterOf } from './species';
import { MAPS, PLACES } from './world';

const CAVES = ['crystal', 'mine', 'grotto', 'roots', 'ice'];
const SLOPES = ['mountain-lake', 'waterfall', 'hills', 'ice-peaks', 'canyon', 'lookout'];

/** Does a scene with this tileset look like the haunt the book names? */
const MATCHES: Readonly<Record<Haunt, (sheet: string, scene: string) => boolean>> = {
  meadow: (_, scene) => landscapeOf(scene) === 'meadow',
  forest: (_, scene) => landscapeOf(scene) === 'forest',
  beach: (_, scene) => waterOf(scene) === 'sea',
  mountains: (_, scene) => SLOPES.includes(scene),
  snow: (sheet) => sheet === 'snow',
  desert: (sheet) => sheet === 'desert',
  cave: (sheet) => CAVES.includes(sheet),
  mine: (sheet) => sheet === 'mine',
  'sea-cave': (sheet) => sheet === 'grotto',
  'root-cave': (sheet) => sheet === 'roots',
  'sand-temple': (sheet) => sheet === 'sandstone',
  'ice-temple': (sheet) => sheet === 'icetemple',
  castle: (sheet) => sheet === 'castle',
};

const living = Object.entries(PLACES).flatMap(([id, place]) =>
  (place?.monsters ?? []).map(({ kind, position }) => ({
    kind,
    sheet: String(MAPS[id]?.sheet),
    scene: MAPS[id]?.scenes[place ? sceneAt(place, position) : -1]?.id ?? '',
  })),
);

describe('Monster book', () => {
  it('has one page for every monster there is', () => {
    expect(BESTIARY.map(({ id }) => id).sort()).toEqual(Object.keys(BALANCING.combat.monsters).sort());
    expect(new Set(living.map(({ kind }) => kind)).size).toBe(BESTIARY.length);
  });

  it.each(BESTIARY)('sends nobody to a place without a $id', ({ id, haunts }) => {
    expect(haunts.length).toBeLessThanOrEqual(2);
    for (const haunt of haunts) {
      expect(living.some(({ kind, sheet, scene }) => kind === id && MATCHES[haunt](sheet, scene))).toBe(true);
    }
  });
});
