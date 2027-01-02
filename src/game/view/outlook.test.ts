import { describe, expect, it } from 'vitest';
import { BALANCING } from '../../content/balancing';
import { PLACES } from '../../content/world';
import { center, hopsOf } from '../../content/world/solver';
import { createPlace, EMPTY_GRID } from '../../core/fixtures';
import { sceneAt, type Direction, type Place } from '../../core/place';
import { DEFAULT_FRAME, fixedFrame, type Frame } from './frame';
import { leanTo, postAcross } from './outlook';
import { windowOn } from './window';

const { hookRange } = BALANCING.items;
/** Nine tiles on the short side, as small as the picture ever gets. */
const UPRIGHT: Frame = { ...DEFAULT_FRAME, width: 1170, height: 1992, zoom: 8, buttonsBottom: 512 };
const ACROSS: Frame = { ...DEFAULT_FRAME, width: 2532, height: 1170, zoom: 8 };
const SCREENS = { upright: UPRIGHT, across: ACROSS, keyboard: fixedFrame({ width: 1280, height: 960 }) };

const places = Object.entries(PLACES).flatMap(([id, place]) => (place && place.posts.length > 0 ? [{ id, place }] : []));

/** Every floor tile from which the hook flies over a gap to a post. */
function throwsIn(place: Place) {
  return place.posts.flatMap((post) =>
    hopsOf({ ...place, posts: [post] }).flatMap(({ landing, way }) => {
      const first = way[0];
      if (!first || place.solid[landing[1]]?.[landing[0]] !== false) return [];
      const [x, y] = [landing[0] - first[0], landing[1] - first[1]];
      const facing: Direction = x > 0 ? 'right' : x < 0 ? 'left' : y > 0 ? 'down' : 'up';
      const isLow = ([column, row]: readonly [number, number]): boolean => place.low[row]?.[column] === true;
      const gap = way.findIndex(isLow);
      const from = gap < 0 ? undefined : way.slice(gap).find((tile) => !isLow(tile));
      return from && place.solid[from[1]]?.[from[0]] === false ? [{ post, hero: { ...center(place, from), facing } }] : [];
    }),
  );
}

describe('postAcross', () => {
  const columns = [6, 7];
  const gap = EMPTY_GRID.map((line) => line.map((_, column) => columns.includes(column)));
  const field = createPlace({ low: gap, posts: [{ x: 95, y: 45 }] });

  it('finds the post on the other side', () => {
    expect(postAcross(field, { x: 45, y: 45, facing: 'right' }, 50)).toEqual({ x: 95, y: 45 });
    expect(postAcross(field, { x: 45, y: 55, facing: 'down' }, 50)).toEqual({ x: 95, y: 45 });
  });

  it('ignores posts behind the back, far away, far aside or without a gap in between', () => {
    expect(postAcross(field, { x: 45, y: 45, facing: 'left' }, 50)).toBeUndefined();
    expect(postAcross(field, { x: 15, y: 45, facing: 'right' }, 50)).toBeUndefined();
    expect(postAcross(field, { x: 45, y: 75, facing: 'right' }, 50)).toBeUndefined();
    expect(postAcross({ ...field, low: EMPTY_GRID }, { x: 45, y: 45, facing: 'right' }, 50)).toBeUndefined();
  });
});

describe.each(Object.entries(SCREENS))('On a screen of the kind %s', (_, frame) => {
  it.each(places)('hero and post are both in the picture before each throw in $id', ({ place }) => {
    const found = throwsIn(place);
    expect(found.length).toBeGreaterThan(0);
    found.forEach(({ post, hero }) => {
      expect(postAcross(place, hero, hookRange)).toEqual(post);
      const lean = leanTo(hero, post, frame);
      const scene = place.scenes[sceneAt(place, hero)];
      if (!scene) throw new Error('The hero stands in no scene');
      const { x, y, width, height } = windowOn(scene, { x: hero.x + lean.x, y: hero.y + lean.y }, frame);
      const bottom = y + Math.min(height, (frame.height - frame.buttonsBottom) / frame.zoom);
      [hero, post].forEach((point) => {
        expect(point.x - 8).toBeGreaterThanOrEqual(x);
        expect(point.x + 8).toBeLessThanOrEqual(x + width);
        expect(point.y - 16).toBeGreaterThanOrEqual(y);
        // A button may cover the foot of a post, never its ring.
        expect(point.y).toBeLessThanOrEqual(bottom);
      });
    });
  });
});
