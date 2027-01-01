import { describe, expect, it } from 'vitest';
import { PROPS, type Prop } from '../tilesets/armm1998/props';
import { MAPS } from '.';

const maps = Object.entries(MAPS).flatMap(([id, map]) => (map ? [{ id, ...map }] : []));

const props: readonly (readonly [string, Prop])[] = Object.entries(PROPS);

describe('fires', () => {
  it('flicker and shine, all except the slabs below the kettle', () => {
    const burning = props.filter(([name, { sheet, light }]) => name !== 'hearth' && (sheet === 'flames' || light));
    expect(burning.length).toBeGreaterThan(0);
    for (const [name, { light, animation }] of burning) {
      expect(light, name).toBeDefined();
      expect(new Set(animation).size, name).toBeGreaterThan(1);
    }
  });

  it('keep burning on a table', () => {
    const placed = maps.flatMap(({ props: all }) => all.filter(({ prop }) => prop.sheet === 'flames'));
    expect(placed.filter(({ prop }) => !prop.light || !prop.animation)).toEqual([]);
  });

  it('never replace the torch of a wall by the still one of the caves', () => {
    const stillTorch = 200;
    const still = maps.flatMap(({ props: placed }) =>
      placed.filter(({ prop }) => prop.sheet === 'cave' && prop.frames.flat().includes(stillTorch)),
    );
    expect(still).toEqual([]);
  });

  it('do not burn where the lantern is needed', () => {
    for (const { id, dark, scenes, props: placed } of maps) {
      for (const index of dark) {
        const scene = scenes[index];
        if (!scene) continue;
        const { column, row, columns, rows } = scene.area;
        const inside = placed.filter(
          (item) => item.prop.light && item.column >= column && item.column < column + columns && item.row >= row && item.row < row + rows,
        );
        expect(inside, `${id} ${scene.id}`).toEqual([]);
      }
    }
  });
});
