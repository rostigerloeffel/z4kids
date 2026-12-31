import { describe, expect, it } from 'vitest';
import { baseOf } from '../tilesets/armm1998/props';
import { CLIFF_FRAMES } from '../tilesets/armm1998/terrain';
import { MAPS } from './index';

const maps = Object.entries(MAPS).flatMap(([id, map]) => (map ? [{ id, map }] : []));

describe.each(maps)('Layers of $id', ({ map }) => {
  it('never cover someone who stands in front of an object', () => {
    const covering = map.props.flatMap((placed) =>
      placed.prop.frames.flatMap((line, offset) =>
        line.flatMap((frame, x) => {
          const [column, row] = [placed.column + x, placed.row + offset];
          const isFront =
            frame >= 0 &&
            placed.prop.footprint?.[offset]?.[x] === '#' &&
            map.solid[row + 1]?.[column] === false;
          // The feet stand on the tile below, so everything that ends there may at most touch them.
          return isFront && baseOf(placed, offset) > row + 1 ? [`${String(column)},${String(row)}`] : [];
        }),
      ),
    );
    expect(covering).toEqual([]);
  });

  it('show every cliff down to its foot', () => {
    const [ground = []] = map.layers;
    const [upper, lower] = CLIFF_FRAMES.wall;
    const isIn = (frames: readonly number[] | undefined, frame: number | undefined): boolean =>
      frame !== undefined && (frames ?? []).includes(frame);
    const cut = ground.flatMap((line, row) =>
      line.flatMap((frame, column) =>
        row + 1 < ground.length && isIn(upper, frame) && !isIn(lower, ground[row + 1]?.[column])
          ? [`${String(column)},${String(row)}`]
          : [],
      ),
    );
    expect(cut).toEqual([]);
  });
});
