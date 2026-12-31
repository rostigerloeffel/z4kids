import { sceneAt, type Place, type Point } from './place';
import type { GameEvent, GameState, SimulationConfig, StepResult } from './state';

/** Is the visible scene still in the dark? */
export function isDark({ scene, lit }: Pick<GameState, 'scene' | 'lit'>, { dark }: Place): boolean {
  return dark.includes(scene) && !lit.includes(scene);
}

/** Hidden footbridges carry the player as soon as their scene has been lit. */
export function shownTiles(place: Place, { lit }: Pick<GameState, 'lit'>): readonly Point[] {
  return lit.length === 0 ? [] : place.hidden.filter((tile) => lit.includes(sceneAt(place, tile)));
}

/**
 * Whoever carries the lantern lights the scene. It stays bright until the next door, so nobody
 * falls just because of choosing another item on a hidden footbridge.
 */
export function lightScene(state: GameState, place: Place): StepResult {
  if (state.gear.item !== 'lantern' || !isDark(state, place)) return { state, events: [] };
  return { state: { ...state, lit: [...state.lit, state.scene] }, events: [{ type: 'scene-lit' }] };
}

/** Lets the lantern flare up. Whoever shuns the light flies away from it. */
export function flashLantern(state: GameState, { items, combat }: SimulationConfig): StepResult {
  const { player } = state;
  const { handSeconds, lanternRadius, fleeSeconds } = items;
  const monsters = state.monsters.map((monster) => {
    const way = { x: monster.x - player.x, y: monster.y - player.y };
    const distance = Math.hypot(way.x, way.y);
    if (!combat.monsters[monster.kind].fleesLight || monster.bound || distance > lanternRadius) return monster;
    const heading = distance === 0 ? { x: 0, y: -1 } : { x: way.x / distance, y: way.y / distance };
    return { ...monster, mood: 'flee' as const, chasing: false, heading, remaining: fleeSeconds };
  });
  const events: GameEvent[] = [{ type: 'lantern-flashed', at: { x: player.x, y: player.y } }];
  return {
    state: {
      ...state,
      monsters,
      player: { ...player, moving: false, pushing: 0, action: { tool: 'lantern', remaining: handSeconds } },
    },
    events,
  };
}
