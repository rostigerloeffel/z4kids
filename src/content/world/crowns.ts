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
  /** All trees, some of them with another one right behind them. */
  readonly trees: readonly PlacedProp[];
  /** Tiles below crowns on which one can stand. */
  readonly opened: readonly Tile[];
}

/** A detour up to this many tiles away from a tree counts as walking around it. */
const DETOUR = 4;
/** Where no other tree fits, a longer one will do. */
const LONG_DETOUR = 14;
/** An empty gap inside a wood of up to this many tiles belongs to the wood. One may get into it or not. */
const NOOK = 6;

/**
 * Only trunks stop anybody, below every crown one gets to there is room. Where this would open a way through
 * a wood or past a bush, another tree closes up from behind: its trunk fills the room, and the crowns
 * overlap, so that one sees that there is no way. Where no tree fits, a rock takes its place.
 * The `fixed` trees stay as they are.
 */
export function arrangeTrees(planted: readonly PlacedProp[], fixed: readonly PlacedProp[], canopy: Canopy): Arrangement {
  const { solid, ground, isBlocked, canGrow, isUsed, opensLater, isTarget } = canopy;
  const trees = [...planted];
  const feet: PlacedProp[] = [];
  const opened = new Map<string, Tile>();
  const grown = new Set<string>();
  const trunks = new Set([...planted, ...fixed].flatMap(trunkOf).map(key));
  const crowns = new Map([...planted, ...fixed].flatMap((tree) => crownOf(tree).map((tile) => [key(tile), tree] as const)));
  const fixedCrowns = new Set(fixed.flatMap(crownOf).map(key));
  const nooks = new Set<string>();
  /** Parts of the map that nobody ever gets to, e.g. on a mountain. */
  const remote = new Set<string>();

  const sceneOf = ([column, row]: Tile): number =>
    canopy.scenes.findIndex(
      ({ area }) => column >= area.column && column < area.column + area.columns && row >= area.row && row < area.row + area.rows,
    );
  const isGround = (tile: Tile): boolean => solid[tile[1]]?.[tile[0]] === false && !isBlocked(tile) && !grown.has(key(tile));
  const isFree = (tile: Tile): boolean => opened.has(key(tile)) || (isGround(tile) && !nooks.has(key(tile)));
  /** On water and cliffs one sees why there is no way. */
  const isClosedCrown = (tile: Tile): boolean =>
    crowns.has(key(tile)) && ground[tile[1]]?.[tile[0]] === false && !trunks.has(key(tile)) && !opened.has(key(tile));
  /** Whether one could walk into the crown and would be stopped without seeing why. */
  const isOdd = (tile: Tile): boolean => isClosedCrown(tile) && besides(tile).some((next) => opensLater(next) || (isFree(next) && !remote.has(key(next))));

  const open = (tree: PlacedProp, detour = DETOUR): boolean => {
    const room = new Map(crownOf(tree).filter(isClosedCrown).map((tile) => [key(tile), tile]));
    // Right at the border of a scene the tree on the other side has to open as well.
    for (const tile of room.values()) {
      for (const far of besides(tile)) {
        if (sceneOf(far) === sceneOf(tile) || isFree(far) || room.has(key(far))) continue;
        const other = isClosedCrown(far) ? crowns.get(key(far)) : undefined;
        if (!other) return false;
        crownOf(other).filter(isClosedCrown).forEach((next) => room.set(key(next), next));
      }
    }
    const tiles = [...room.values()];
    if (!isJustAround(tiles, isFree, isTarget, detour)) return false;
    tiles.forEach((tile) => opened.set(key(tile), tile));
    spread(tiles.flatMap(besides), (tile) => nooks.has(key(tile))).forEach((_, name) => nooks.delete(name));
    return true;
  };

  /** Plants another tree whose trunk covers the crown. A tight one stands partly in the trunks of others. */
  const closeUp = (tree: PlacedProp, [column, row]: Tile, isTight = false): boolean => {
    const canTake = (tile: Tile): boolean => isGround(tile) && !opened.has(key(tile)) && canGrow(tile);
    const isWood = (tile: Tile): boolean => (isClosedCrown(tile) || trunks.has(key(tile))) && !fixedCrowns.has(key(tile));
    const spots = [...new Set([tree.column, column, column - 1])].map((left): PlacedProp => ({ prop: tree.prop, column: left, row: row - 1 }));
    const fitting = spots.filter((spot) => {
      const [trunk, crown] = [trunkOf(spot), crownOf(spot)];
      const taken = [...crown, ...trunk].filter(canTake);
      return (
        trunk.some((tile) => key(tile) === key([column, row])) &&
        trunk.every((tile) => (trunks.has(key(tile)) ? isTight && isWood(tile) : canTake(tile) || isClosedCrown(tile))) &&
        crown.every((tile) => canTake(tile) || isWood(tile)) &&
        new Set([...crown, ...trunk].map(sceneOf)).size === 1 &&
        taken.every((tile) => besides(tile).every((far) => sceneOf(far) === sceneOf(tile) || !isFree(far))) &&
        isJustAround(taken, isFree, isTarget, DETOUR)
      );
    });
    const room = (spot: PlacedProp): number => [...crownOf(spot), ...trunkOf(spot)].filter(canTake).length;
    const [spot] = fitting.sort((a, b) => room(a) - room(b));
    if (!spot) return false;
    [...crownOf(spot), ...trunkOf(spot)].filter(canTake).forEach((tile) => grown.add(key(tile)));
    const marks = trunkOf(spot).map((tile) => (trunks.has(key(tile)) ? '.' : '#')).join('');
    trunkOf(spot).forEach((tile) => trunks.add(key(tile)));
    crownOf(spot).forEach((tile) => {
      if (!crowns.has(key(tile))) crowns.set(key(tile), spot);
    });
    trees.push(marks === '##' ? spot : { ...spot, prop: { ...spot.prop, footprint: ['^^', marks] } });
    return true;
  };

  /** At the upper border of a scene only the foot of the tree behind is in the picture. */
  const closeTop = (tree: PlacedProp): boolean => {
    const crown = crownOf(tree);
    if (!crown.every((tile) => isClosedCrown(tile) && sceneOf(tile) !== sceneOf([tile[0], tile[1] - 1]))) return false;
    crown.forEach((tile) => trunks.add(key(tile)));
    feet.push({ ...tree, prop: footOf(tree.prop) });
    return true;
  };

  const harden = (tree: PlacedProp): void => {
    const index = trees.indexOf(tree);
    if (index < 0) return;
    const marks = crownOf(tree).map((tile) => (trunks.has(key(tile)) ? '.' : '#')).join('');
    trees[index] = { ...tree, prop: marks === '##' ? PROPS.boulder : { ...PROPS.boulder, footprint: [marks, '##'] } };
    crownOf(tree).forEach((tile) => trunks.add(key(tile)));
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
      const isAtBorder = tiles.some((tile) => besides(tile).some((next) => sceneOf(next) !== sceneOf(tile)));
      const kind = part.size <= NOOK && !isAtBorder ? nooks : remote;
      part.forEach((__, name) => kind.add(name));
    });
  });

  // Every step can make another crown accessible.
  for (let isDone = false; !isDone; ) {
    isDone = true;
    for (const tree of [...trees, ...fixed]) {
      const odd = crownOf(tree).find(isOdd);
      if (!odd) continue;
      const hasRoomBehind = crownOf(tree).some(([column, row]) => isFree([column, row - 1]));
      const isSolved = hasRoomBehind ? open(tree) || closeUp(tree, odd) : closeUp(tree, odd) || open(tree);
      if (isSolved || closeUp(tree, odd, true) || closeTop(tree) || open(tree, LONG_DETOUR)) isDone = false;
      else if (trees.includes(tree)) {
        harden(tree);
        isDone = false;
      }
    }
  }
  return { trees: [...trees, ...feet], opened: [...opened.values()] };
}

/** The lower row of a tree. */
function footOf({ sheet, frames }: Prop): Prop {
  return { sheet, frames: frames.slice(1), footprint: ['##'] };
}

function crownOf(tree: PlacedProp): Tile[] {
  return marked(tree, '^');
}

function trunkOf(tree: PlacedProp): Tile[] {
  return marked(tree, '#');
}

function marked({ prop, column, row }: PlacedProp, wanted: string): Tile[] {
  return (prop.footprint ?? []).flatMap((line, dy) =>
    Array.from(line).flatMap((mark, dx): Tile[] => (mark === wanted ? [[column + dx, row + dy]] : [])),
  );
}

/** Whether one gets to everything around these tiles nearby without them. */
function isJustAround(
  tiles: readonly Tile[],
  isFree: (tile: Tile) => boolean,
  isTarget: (tile: Tile) => boolean,
  detour: number,
): boolean {
  const own = new Set(tiles.map(key));
  const isNear = ([column, row]: Tile): boolean =>
    tiles.some(([c, r]) => Math.abs(column - c) <= detour && Math.abs(row - r) <= detour);
  const around = tiles.flatMap(besides).filter((tile) => isFree(tile) && !own.has(key(tile)));
  const connected = spread(around.slice(0, 1), (tile) => isNear(tile) && isFree(tile) && !own.has(key(tile)));
  const isConnected = (tile: Tile): boolean => connected.has(key(tile));
  const targets = tiles.flatMap(besides).filter(isTarget);
  return around.every(isConnected) && targets.every((target) => besides(target).some(isConnected));
}

/** All tiles connected to the first ones. */
function spread(from: readonly Tile[], canWalk: (tile: Tile) => boolean): ReadonlyMap<string, Tile> {
  const seen = new Map<string, Tile>();
  const open = from.filter(canWalk);
  for (let tile = open.pop(); tile; tile = open.pop()) {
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
