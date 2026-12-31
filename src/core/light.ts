import { contains, DIRECTIONS, sceneAt, type Direction, type Place, type Point } from './place';
import { currentSolid, turnOn } from './puzzle';
import { isShieldUp } from './shield';
import type { GameState, SimulationConfig, StepResult } from './state';

/** Straight piece of a light beam. */
export interface Ray {
  readonly from: Point;
  readonly to: Point;
}

interface Light {
  readonly rays: readonly Ray[];
  /** Tiles that stop the light. */
  readonly hits: readonly Point[];
}

/**
 * Follows the light of all shining crystals in the visible scene. It passes over water, chasms and
 * everybody, only the mirror shield turns it: to wherever the player looks.
 */
export function traceLight(state: GameState, place: Place): Light {
  const beams = place.beams.filter(({ position }) => sceneAt(place, position) === state.scene);
  const area = place.scenes[state.scene];
  if (beams.length === 0 || !area) return { rays: [], hits: [] };
  const { tileSize, low } = place;
  const solid = currentSolid(place, state);
  const isStopped = ({ x, y }: Point): boolean => {
    const [column, row] = [Math.floor(x / tileSize), Math.floor(y / tileSize)];
    return (solid[row]?.[column] ?? true) && !(low[row]?.[column] ?? false);
  };
  const shine = (from: Point, direction: Direction): { readonly ray: Ray; readonly hit: Point } => {
    const { x, y } = DIRECTIONS[direction];
    let hit = { x: from.x + x * tileSize, y: from.y + y * tileSize };
    while (contains(area, hit) && !isStopped(hit)) hit = { x: hit.x + x * tileSize, y: hit.y + y * tileSize };
    // Up to the edge of the tile that stops it.
    const column = Math.floor(hit.x / tileSize) + (x < 0 ? 1 : 0);
    const row = Math.floor(hit.y / tileSize) + (y < 0 ? 1 : 0);
    const to = { x: x === 0 ? hit.x : column * tileSize, y: y === 0 ? hit.y : row * tileSize };
    return { ray: { from, to }, hit };
  };

  const { player, gear } = state;
  const hasMirror = gear.shield === 'mirror' && isShieldUp(state);
  const lights = beams.flatMap(({ position, direction }) => {
    const straight = shine(position, direction);
    const { x, y } = DIRECTIONS[direction];
    const { to } = straight.ray;
    const distance = (player.x - position.x) * x + (player.y - position.y) * y;
    const beside = Math.abs((player.x - position.x) * y) + Math.abs((player.y - position.y) * x);
    const length = Math.abs(to.x - position.x) + Math.abs(to.y - position.y);
    const isMirrored = hasMirror && distance > 0 && distance < length && beside <= tileSize / 2;
    // Whoever turns the back to the light holds the shield away from it.
    if (!isMirrored || player.facing === direction) return [straight];
    const at = { x: x === 0 ? position.x : player.x, y: y === 0 ? position.y : player.y };
    return [{ ray: { from: position, to: at }, hit: undefined }, shine(at, player.facing)];
  });
  return { rays: lights.map(({ ray }) => ray), hits: lights.flatMap(({ hit }) => hit ?? []) };
}

/** A crystal that catches the light keeps shining. */
export function shineOnCrystals(state: GameState, config: SimulationConfig, place: Place): StepResult {
  let next: StepResult = { state, events: [] };
  for (const { x, y } of traceLight(state, place).hits) {
    const lit = turnOn('crystal', next.state, { x: x - 1, y: y - 1, width: 2, height: 2 }, config, place);
    next = { state: lit.state, events: [...next.events, ...lit.events] };
  }
  return next;
}
