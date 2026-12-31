import { isSameTile, type Area, type Obstacle, type ObstacleKind, type Place, type Point } from './place';
import type { GameState, StepResult } from './state';

/** Tiles that are free because their obstacle is gone. */
export function clearedTiles({ obstacles }: Place, { place, cleared }: Pick<GameState, 'place' | 'cleared'>): Point[] {
  return (cleared[place] ?? []).flatMap((index) => obstacles[index]?.opens ?? []);
}

/** Removes the obstacles of these kinds in the area forever. */
export function clearObstacles(
  kinds: readonly ObstacleKind[],
  state: GameState,
  hit: Area,
  place: Place,
): StepResult {
  const middle = { x: hit.x + hit.width / 2, y: hit.y + hit.height / 2 };
  return clear(state, place, ({ kind, tiles }) =>
    kinds.includes(kind) &&
    tiles.some(
      (tile) =>
        Math.abs(tile.x - middle.x) < (hit.width + place.tileSize) / 2 &&
        Math.abs(tile.y - middle.y) < (hit.height + place.tileSize) / 2,
    ),
  );
}

/** Whoever comes out of a door that is blocked from outside pushes the obstacle away, nobody gets stuck in it. */
export function breakOut(state: GameState, place: Place): GameState {
  return clear(state, place, ({ tiles }) => tiles.some((tile) => isSameTile(tile, state.player, place.tileSize))).state;
}

function clear(state: GameState, { obstacles }: Place, isHit: (obstacle: Obstacle) => boolean): StepResult {
  const cleared = state.cleared[state.place] ?? [];
  const gone = obstacles.flatMap((obstacle, index) => (!cleared.includes(index) && isHit(obstacle) ? [index] : []));
  if (gone.length === 0) return { state, events: [] };
  return {
    state: { ...state, cleared: { ...state.cleared, [state.place]: [...cleared, ...gone] } },
    events: gone.flatMap((index) => {
      const obstacle = obstacles[index];
      return obstacle ? [{ type: 'obstacle-cleared', at: middleOf(obstacle.tiles), kind: obstacle.kind }] : [];
    }),
  };
}

function middleOf(points: readonly Point[]): Point {
  return {
    x: points.reduce((sum, { x }) => sum + x, 0) / points.length,
    y: points.reduce((sum, { y }) => sum + y, 0) / points.length,
  };
}
