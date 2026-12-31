import { isSameTile, type Place, type Spot } from './place';
import type { GameState, SimulationConfig, StepResult } from './state';

/** The middle of the player decides, so nobody falls just by brushing an edge. */
export function isOverHole({ player, breaking }: GameState, { pits, cracks, tileSize }: Place): boolean {
  // Knockback must not feel like a push into the abyss.
  if (player.knock) return false;
  const holes = breaking.flatMap(({ index, remaining }) => (remaining <= 0 ? (cracks[index] ?? []) : []));
  return [...pits, ...holes].some((hole) => isSameTile(player, hole, tileSize));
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

/** Where the fall ends. The last half heart is never lost. */
export function landing(
  { place: id, scene, entry, player: { health, facing } }: GameState,
  { drops }: Place,
): { readonly spot: Spot; readonly health: number; readonly isDrop: boolean } {
  const drop = drops.find((other) => other.scene === scene);
  return drop
    ? { spot: { place: id, position: drop.landing, facing }, health, isDrop: true }
    : { spot: entry, health: Math.max(1, health - 1), isDrop: false };
}
