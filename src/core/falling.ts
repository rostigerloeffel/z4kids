import { shownTiles } from './lantern';
import { isSameTile, type Drop, type Place, type Point, type Spot } from './place';
import type { GameState, SimulationConfig, StepResult } from './state';

/** The middle of the player decides, so nobody falls just by brushing an edge. */
export function isOverHole(state: GameState, place: Place): boolean {
  // Knockback must not feel like a push into the abyss.
  return !state.player.knock && isHole(state, place, state.player);
}

/** Whether the floor is open there, now that some of it may have given way. */
export function isHole(state: GameState, place: Place, point: Point): boolean {
  const { pits, cracks, shafts, tileSize } = place;
  const holes = state.breaking.flatMap(({ index, remaining }) => (remaining <= 0 ? (cracks[index] ?? []) : []));
  const isOver = (tile: Point): boolean => isSameTile(point, tile, tileSize);
  if (shafts.some(({ position }) => isOver(position))) return true;
  return [...pits, ...holes].some(isOver) && !shownTiles(place, state).some(isOver);
}

/** Cracked floor gives way a moment after the first step, so there is time to jump clear. */
export function breakFloor(
  state: GameState,
  { fall }: SimulationConfig,
  { cracks, tileSize }: Place,
  stepSeconds: number,
): StepResult {
  if (cracks.length === 0) return { state, events: [] };
  const breaking = state.breaking.map(({ index, remaining }) => ({
    index,
    remaining: Math.max(0, remaining - stepSeconds),
  }));
  const index = cracks.findIndex((crack) => isSameTile(state.player, crack, tileSize));
  const crack = cracks[index];
  if (!crack || breaking.some((other) => other.index === index)) {
    return { state: { ...state, breaking }, events: [] };
  }
  return {
    state: { ...state, breaking: [...breaking, { index, remaining: fall.crackSeconds }] },
    events: [{ type: 'floor-cracked', at: crack }],
  };
}

/** The middle of the tile right below a hole. */
export function below(hole: Point, { offset }: Drop, tileSize: number): Point {
  const middle = (value: number): number => (Math.floor(value / tileSize) + 0.5) * tileSize;
  return { x: middle(hole.x) + offset.x, y: middle(hole.y) + offset.y };
}

/** Where the fall ends. The last half heart is never lost. */
export function landing(
  { place: id, scene, entry, player }: GameState,
  { drops, shafts, tileSize }: Place,
): { readonly spot: Spot; readonly health: number; readonly isDrop: boolean } {
  const { health, facing } = player;
  const shaft = shafts.find(({ position }) => isSameTile(player, position, tileSize));
  if (shaft) return { spot: shaft.target, health, isDrop: true };
  const drop = drops.find((other) => other.scene === scene);
  return drop
    ? { spot: { place: id, position: below(player, drop, tileSize), facing }, health, isDrop: true }
    : { spot: entry, health: Math.max(1, health - 1), isDrop: false };
}
