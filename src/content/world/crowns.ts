import type { PlacedProp } from '../tilesets/armm1998/props';
import type { Tile, TileArea } from './terrain';

/** What one needs to know to open the crowns of a finished map. */
export interface Canopy {
  readonly scenes: readonly { readonly area: TileArea }[];
  /** Obstacles with all crowns closed. */
  readonly solid: readonly (readonly boolean[])[];
  /** Water, cliffs and rock, without anything that stands on them. */
  readonly ground: readonly (readonly boolean[])[];
  /** Free tiles that something closes for now, e.g. a bush or a gate. */
  readonly isBlocked: (tile: Tile) => boolean;
}

/** A detour up to this many tiles away from a tree counts as walking around it. */
const DETOUR = 4;

/**
 * The tiles behind trees on which one can stand: below a crown with free ground behind it. One never gets
 * anywhere this way that is not just around the tree anyway. So woods stay closed, secrets secret and
 * no bush, gate or border of a scene can be bypassed.
 */
export function openCrowns(trees: readonly PlacedProp[], { scenes, solid, ground, isBlocked }: Canopy): Tile[] {
  const opened = new Set<string>();
  const isFree = (tile: Tile): boolean => solid[tile[1]]?.[tile[0]] === false && !isBlocked(tile);
  const isOpen = (tile: Tile): boolean => isFree(tile) || opened.has(key(tile));
  const isInside = ([column, row]: Tile): boolean =>
    scenes.some(
      ({ area }) =>
        column > area.column && column < area.column + area.columns - 1 && row > area.row && row < area.row + area.rows,
    );
  const canOpen = ([column, row]: Tile): boolean =>
    ground[row]?.[column] === false && isInside([column, row]) && isFree([column, row - 1]);

  return trees.flatMap((tree) => {
    const crown = crownOf(tree).filter(canOpen);
    if (crown.length === 0 || !isJustAround(crown, isOpen)) return [];
    crown.forEach((tile) => opened.add(key(tile)));
    return crown;
  });
}

function crownOf({ prop, column, row }: PlacedProp): Tile[] {
  return (prop.footprint ?? []).flatMap((line, dy) =>
    Array.from(line).flatMap((mark, dx): Tile[] => (mark === '^' ? [[column + dx, row + dy]] : [])),
  );
}

/** Whether all free tiles around these are connected nearby without them. */
function isJustAround(crown: readonly Tile[], isOpen: (tile: Tile) => boolean): boolean {
  const own = new Set(crown.map(key));
  const isNear = ([column, row]: Tile): boolean =>
    crown.some(([c, r]) => Math.abs(column - c) <= DETOUR && Math.abs(row - r) <= DETOUR);
  const around = crown.flatMap(besides).filter((tile) => isOpen(tile) && !own.has(key(tile)));
  const seen = new Set<string>();
  const open = around.slice(0, 1);
  for (let tile = open.pop(); tile; tile = open.pop()) {
    if (seen.has(key(tile))) continue;
    seen.add(key(tile));
    open.push(...besides(tile).filter((next) => isNear(next) && isOpen(next) && !own.has(key(next))));
  }
  return around.every((tile) => seen.has(key(tile)));
}

function besides([column, row]: Tile): Tile[] {
  return [[column + 1, row], [column - 1, row], [column, row + 1], [column, row - 1]];
}

function key([column, row]: Tile): string {
  return `${String(column)},${String(row)}`;
}
