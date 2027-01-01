import { PROPS, type PlacedProp, type Prop } from '../tilesets/armm1998/props';
import type { Tile, TileArea } from './terrain';

/** What one needs to know to arrange the trees of a finished map. */
export interface Canopy {
  readonly scenes: readonly { readonly area: TileArea }[];
  /** Obstacles with all crowns closed. */
  readonly solid: readonly (readonly boolean[])[];
  /** Water, cliffs and rock, without anything that stands on them. */
  readonly ground: readonly (readonly boolean[])[];
  /** Free tiles that something closes for now, e.g. a bush or a gate. */
  readonly isBlocked: (tile: Tile) => boolean;
  /** Free ground on which another tree may grow. */
  readonly canGrow: (tile: Tile) => boolean;
  /** Closed until somebody removes what stands there. */
  readonly opensLater: (tile: Tile) => boolean;
  /** What one uses from a tile beside it, e.g. a chest. */
  readonly isTarget: (tile: Tile) => boolean;
  /** Where somebody gets to or has a reason to. */
  readonly isUsed: (tile: Tile) => boolean;
}

export interface Arrangement {
  readonly trees: readonly PlacedProp[];
  /** Tiles below crowns on which one can stand. */
  readonly opened: readonly Tile[];
}

/** A detour up to this many tiles away from a tree counts as walking around it. */
const DETOUR = 4;
/** A way may go if there is another one of this length. */
const LONG_DETOUR = 14;
/** An empty gap inside a wood of up to this many tiles belongs to the wood. One may get into it or not. */
const NOOK = 10;

/**
 * Only trunks stop anybody, below every crown one gets to there is room. Where this would open a way through
 * a wood or past a bush, another tree grows beside it, one row further up: its trunk stands at the end of the
 * room below the crown. So woods become staggered rows that are closed, and no tree covers another one.
 * Trees in the way make room, each one once, apart from `fixed` ones. Where no tree fits, a rock takes its place.
 */
export function arrangeTrees(
  planted: readonly PlacedProp[],
  fixed: readonly PlacedProp[],
  canopy: Canopy,
): Arrangement {
  const { solid, ground, isBlocked, canGrow, isUsed, opensLater, isTarget } = canopy;
  const trees = new Set(planted);
  const movable = new Set(planted);
  /** The tree on every tile, and whether its trunk is there. */
  const wood = new Map<string, { readonly tree: PlacedProp; readonly isTrunk: boolean }>();
  const opened = new Map<string, Tile>();
  /** Free tiles that nobody gets to, e.g. on a mountain or in the middle of a wood. */
  const remote = new Set<string>();

  const put = (tree: PlacedProp): void => {
    crownOf(tree).forEach((tile) => wood.set(key(tile), { tree, isTrunk: false }));
    trunkOf(tree).forEach((tile) => wood.set(key(tile), { tree, isTrunk: true }));
  };
  [...trees, ...fixed].forEach(put);
  const hadWood = new Set(wood.keys());

  const sceneOf = ([column, row]: Tile): number =>
    canopy.scenes.findIndex(
      ({ area }) => column >= area.column && column < area.column + area.columns && row >= area.row && row < area.row + area.rows,
    );
  const isSolid = (tile: Tile): boolean => (hadWood.has(key(tile)) ? ground : solid)[tile[1]]?.[tile[0]] !== false;
  const isGround = (tile: Tile): boolean => !isSolid(tile) && !isBlocked(tile) && !wood.has(key(tile));
  const isFree = (tile: Tile): boolean => opened.has(key(tile)) || isGround(tile);
  /** On water and cliffs one sees why there is no way. */
  const isClosedCrown = (tile: Tile): boolean =>
    wood.get(key(tile))?.isTrunk === false && ground[tile[1]]?.[tile[0]] === false && !opened.has(key(tile));
  /** Whether one could walk into the crown and would be stopped without seeing why. */
  const isOdd = (tile: Tile): boolean =>
    isClosedCrown(tile) && besides(tile).some((next) => opensLater(next) || (isFree(next) && !remote.has(key(next))));
  const isOneSided = (tile: Tile): boolean =>
    besides(tile).some((far) => sceneOf(far) !== sceneOf(tile) && isFree(far) !== isFree(tile));

  /** Whether it does not matter who gets to a tile. */
  const isNook = (start: Tile): boolean => {
    const part = spread([start], isFree, NOOK);
    return (
      part.size <= NOOK &&
      [...part.values()].every(
        (tile) => !isUsed(tile) && !isOneSided(tile) && !besides(tile).some((next) => isBlocked(next) || isTarget(next)),
      )
    );
  };

  /** Carries out a change unless it opens or closes a way, or leaves an invisible wall at the border of a scene. */
  const attempt = (tiles: readonly Tile[], change: () => void, undo: () => void): boolean => {
    const before = waysAround(tiles, isFree, isTarget, DETOUR, isNook);
    change();
    if (tiles.some(isOneSided) || !isSame(before, waysAround(tiles, isFree, isTarget, DETOUR), () => waysAround(tiles, isFree, isTarget, LONG_DETOUR))) {
      undo();
      return false;
    }
    // Whatever is connected to accessible ground now is accessible as well.
    const entries = tiles.flatMap((tile) => [tile, ...besides(tile)]).filter((tile) => isFree(tile) && !remote.has(key(tile)));
    spread(entries.flatMap(besides), (tile) => remote.has(key(tile)) && isFree(tile)).forEach((_, name) => remote.delete(name));
    return true;
  };

  const open = (tree: PlacedProp): boolean => {
    const room = new Map(crownOf(tree).filter(isClosedCrown).map((tile) => [key(tile), tile]));
    // Right at the border of a scene the tree on the other side has to open as well.
    for (const tile of room.values()) {
      for (const far of besides(tile)) {
        const other = sceneOf(far) !== sceneOf(tile) && isClosedCrown(far) ? wood.get(key(far))?.tree : undefined;
        if (other) crownOf(other).filter(isClosedCrown).forEach((next) => room.set(key(next), next));
      }
    }
    const tiles = [...room.values()];
    return attempt(
      tiles,
      () => {
        tiles.forEach((tile) => opened.set(key(tile), tile));
      },
      () => {
        tiles.forEach((tile) => opened.delete(key(tile)));
      },
    );
  };

  /** Replaces trees by another one, or by nothing. */
  const swap = (old: readonly PlacedProp[], tree?: PlacedProp): boolean => {
    const own = tree ? tilesOf(tree) : [];
    const freed = new Set(old.flatMap(tilesOf).map(key));
    const canStand = (tile: Tile): boolean => freed.has(key(tile)) || (isGround(tile) && canGrow(tile));
    if (!own.every(canStand) || new Set(own.map(sceneOf)).size > 1) return false;
    const crowns = old.flatMap(crownOf).filter((tile) => opened.has(key(tile)));
    const isDone = attempt(
      [...new Map([...own, ...old.flatMap(tilesOf)].map((tile) => [key(tile), tile])).values()],
      () => {
        old.flatMap(tilesOf).forEach((tile) => {
          wood.delete(key(tile));
          opened.delete(key(tile));
        });
        if (tree) put(tree);
      },
      () => {
        own.forEach((tile) => wood.delete(key(tile)));
        old.forEach(put);
        crowns.forEach((tile) => opened.set(key(tile), tile));
      },
    );
    if (!isDone) return false;
    old.forEach((one) => trees.delete(one));
    if (tree) trees.add(tree);
    return true;
  };

  /** Plants a tree at the first of these spots that will do. Trees in the way have to go, except those that have moved before. */
  const plant = (prop: Prop, spots: readonly Tile[], old: readonly PlacedProp[] = []): boolean =>
    spots
      .map(([column, row]): PlacedProp => {
        const isAtTop = sceneOf([column, row]) !== sceneOf([column, row + 1]);
        // At the upper border of a scene only the foot of the tree is in the picture.
        return isAtTop ? { prop: footOf(prop), column, row: row + 1 } : { prop, column, row };
      })
      .map((spot) => ({ spot, old: [...new Set([...old, ...tilesOf(spot).flatMap((tile) => wood.get(key(tile))?.tree ?? [])])] }))
      .filter((plan) => plan.old.every((tree) => movable.has(tree)))
      .sort((a, b) => a.old.length - b.old.length)
      .some((plan) => swap(plan.old, plan.spot));

  /** The trunk of another tree at the end of the room below the crown. */
  const stagger = ({ prop, column, row }: PlacedProp): boolean => plant(prop, [[column + 2, row - 1], [column - 2, row - 1]]);

  const shift = (tree: PlacedProp): boolean => {
    const { prop, column, row } = tree;
    return plant(prop, [[column, row - 1], [column, row + 1], [column - 1, row], [column + 1, row]], [tree]);
  };

  const harden = (tree: PlacedProp): boolean => {
    if (!trees.delete(tree)) return false;
    const rock = { ...tree, prop: PROPS.boulder };
    put(rock);
    trees.add(rock);
    return true;
  };

  const sorted = new Set<string>();
  solid.forEach((line, row) => {
    line.forEach((_, column) => {
      const start: Tile = [column, row];
      if (sorted.has(key(start)) || !isGround(start)) return;
      const part = spread([start], isGround);
      const tiles = [...part.values()];
      part.forEach((__, name) => sorted.add(name));
      if (tiles.some((tile) => isUsed(tile) || besides(tile).some(isBlocked))) return;
      part.forEach((__, name) => remote.add(name));
    });
  });

  // Every step can make another crown accessible.
  for (let isDone = false; !isDone; ) {
    isDone = true;
    for (const tree of [...trees, ...fixed]) {
      const isGone = !trees.has(tree) && !fixed.includes(tree);
      if (isGone || !crownOf(tree).some(isOdd)) continue;
      if (open(tree) || stagger(tree) || shift(tree) || (movable.has(tree) && swap([tree])) || harden(tree)) isDone = false;
    }
  }
  return { trees: [...trees], opened: [...opened.values()] };
}

/** The lower row of a tree. */
export function footOf({ sheet, frames }: Prop): Prop {
  return { sheet, frames: frames.slice(-1), footprint: ['##'] };
}

function crownOf(tree: PlacedProp): Tile[] {
  return marked(tree, '^');
}

function trunkOf(tree: PlacedProp): Tile[] {
  return marked(tree, '#');
}

function tilesOf(tree: PlacedProp): Tile[] {
  return [...crownOf(tree), ...trunkOf(tree)];
}

function marked({ prop, column, row }: PlacedProp, wanted: string): Tile[] {
  return (prop.footprint ?? []).flatMap((line, dy) =>
    Array.from(line).flatMap((mark, dx): Tile[] => (mark === wanted ? [[column + dx, row + dy]] : [])),
  );
}

/** For every tile the others to which a way leads. */
type Ways = ReadonlyMap<string, ReadonlySet<string>>;

/** For every free tile and target around these tiles the free ones to which a way leads nearby. */
function waysAround(
  tiles: readonly Tile[],
  isFree: (tile: Tile) => boolean,
  isTarget: (tile: Tile) => boolean,
  detour: number,
  isNook: (tile: Tile) => boolean = () => false,
): Ways {
  const changed = new Set(tiles.map(key));
  const around = new Map(tiles.flatMap(besides).filter((tile) => !changed.has(key(tile))).map((tile) => [key(tile), tile]));
  const [columns, rows] = [tiles.map(([column]) => column), tiles.map(([, row]) => row)];
  const [left, right] = [Math.min(...columns) - detour, Math.max(...columns) + detour];
  const [top, bottom] = [Math.min(...rows) - detour, Math.max(...rows) + detour];
  const canWalk = (tile: Tile): boolean =>
    tile[0] >= left && tile[0] <= right && tile[1] >= top && tile[1] <= bottom && isFree(tile);
  const ways = new Map<string, ReadonlySet<string>>();
  around.forEach((tile, name) => {
    const isOpen = isFree(tile);
    // Another tile of the same area knows them already.
    if (ways.has(name) || (!isOpen && !isTarget(tile)) || (isOpen && isNook(tile))) return;
    const reached = spread(isOpen ? [tile] : besides(tile), canWalk);
    const own = new Set([...around.keys()].filter((other) => reached.has(other)));
    ways.set(name, own);
    if (isOpen) own.forEach((other) => ways.set(other, own));
  });
  return ways;
}

/** Whether no new way has appeared, and none has gone without another one not too `far` away. */
function isSame(before: Ways, after: Ways, far: () => Ways): boolean {
  const pairs = [...before].flatMap(([name, ways]) => [...before.keys()].map((other) => ({ name, other, wasThere: ways.has(other) })));
  const isThere = (ways: Ways, name: string, other: string): boolean => ways.get(name)?.has(other) === true;
  if (pairs.some(({ name, other, wasThere }) => !wasThere && isThere(after, name, other))) return false;
  const gone = pairs.filter(({ name, other, wasThere }) => wasThere && !isThere(after, name, other));
  if (gone.length === 0) return true;
  const detours = far();
  return gone.every(({ name, other }) => isThere(detours, name, other));
}

/** All tiles connected to the first ones. Stops soon after `limit` tiles. */
function spread(from: readonly Tile[], canWalk: (tile: Tile) => boolean, limit = Infinity): ReadonlyMap<string, Tile> {
  const seen = new Map<string, Tile>();
  const open = from.filter(canWalk);
  for (let tile = open.pop(); tile && seen.size <= limit; tile = open.pop()) {
    if (seen.has(key(tile))) continue;
    seen.set(key(tile), tile);
    open.push(...besides(tile).filter((next) => !seen.has(key(next)) && canWalk(next)));
  }
  return seen;
}

function besides([column, row]: Tile): Tile[] {
  return [[column + 1, row], [column - 1, row], [column, row + 1], [column, row - 1]];
}

function key([column, row]: Tile): string {
  return `${String(column)},${String(row)}`;
}
