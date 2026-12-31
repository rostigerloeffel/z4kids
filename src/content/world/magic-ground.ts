import { MAGIC_MARGIN } from '../../core/magic';
import type { Place } from '../../core/place';

/** Tiles as `column,row`. */
export interface MagicGround {
  /** Only fire removes what stands there. */
  readonly burnable: ReadonlySet<string>;
  /** Water that ice makes walkable. */
  readonly freezable: ReadonlySet<string>;
}

/** Where the staffs open a way, with the same rules as the core. The checks of the world build on it. */
export function magicGround({ tileSize, scenes, water, breakables }: Place): MagicGround {
  const key = (column: number, row: number): string => `${String(column)},${String(row)}`;
  const burnable = breakables
    .filter(({ kind }) => kind === 'withered' || kind === 'icicle')
    .map(({ position: { x, y } }) => key(Math.floor(x / tileSize), Math.floor(y / tileSize)));
  const freezable = scenes.flatMap(({ x, y, width, height }) => {
    const [left, top] = [x / tileSize + MAGIC_MARGIN, y / tileSize + MAGIC_MARGIN];
    const [right, bottom] = [(x + width) / tileSize - MAGIC_MARGIN, (y + height) / tileSize - MAGIC_MARGIN];
    const tiles: string[] = [];
    for (let row = top; row < bottom; row++) {
      for (let column = left; column < right; column++) {
        if (water[row]?.[column]) tiles.push(key(column, row));
      }
    }
    return tiles;
  });
  return { burnable: new Set(burnable), freezable: new Set(freezable) };
}
