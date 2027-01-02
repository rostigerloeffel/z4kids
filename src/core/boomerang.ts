import { isBoss, isUnder } from './bosses';
import { bind } from './magic';
import { partsOf } from './parts';
import { contains, DIRECTIONS, touches, type Place } from './place';
import { isBlockedInAir } from './puzzle';
import type { Boomerang, GameEvent, GameState, SimulationConfig, StepResult } from './state';

/** Throws the boomerang. There is only one, so nothing happens until it is back. */
export function throwBoomerang(state: GameState, config: SimulationConfig): StepResult {
  if (state.boomerang) return { state, events: [] };
  const { player } = state;
  const { x, y, facing } = player;
  const { handSeconds, boomerangRange } = config.items;
  return {
    state: {
      ...state,
      player: { ...player, moving: false, pushing: 0, action: { tool: 'boomerang', remaining: handSeconds } },
      boomerang: { x, y, direction: facing, range: boomerangRange },
    },
    events: [{ type: 'boomerang-thrown' }],
  };
}

/**
 * Out over water and chasms, back through everything straight into the hand. It turns around at
 * the first monster or wall. What it picks up on the way is up to `collectors`.
 */
export function flyBoomerang(
  state: GameState,
  config: SimulationConfig,
  place: Place,
  stepSeconds: number,
): StepResult {
  const { boomerang, player } = state;
  if (!boomerang) return { state, events: [] };
  const { boomerangSpeed, boomerangSize, stunSeconds } = config.items;
  const distance = boomerangSpeed * stepSeconds;

  if (boomerang.range <= 0) {
    const way = { x: player.x - boomerang.x, y: player.y - boomerang.y };
    const length = Math.hypot(way.x, way.y);
    if (length <= boomerangSize) return { state: { ...state, boomerang: undefined }, events: [{ type: 'boomerang-caught' }] };
    const share = distance / length;
    const back = { ...boomerang, x: boomerang.x + way.x * share, y: boomerang.y + way.y * share };
    return { state: { ...state, boomerang: back }, events: [] };
  }

  const { x, y } = DIRECTIONS[boomerang.direction];
  const moved: Boomerang = {
    ...boomerang,
    x: boomerang.x + x * distance,
    y: boomerang.y + y * distance,
    range: boomerang.range - distance,
  };
  const area = place.scenes[state.scene];
  if (!area || !contains(area, moved) || isBlockedInAir(state, place, moved)) {
    return { state: { ...state, boomerang: { ...boomerang, range: 0 } }, events: [{ type: 'boomerang-bounced', at: { x: boomerang.x, y: boomerang.y } }] };
  }
  const struck = state.monsters.filter((monster) =>
    !isUnder(monster, config) && partsOf(monster, config).some((part) => touches(part, config.combat.monsters[monster.kind].size, moved, boomerangSize)),
  );
  if (struck.length === 0) return { state: { ...state, boomerang: moved }, events: [] };
  // Whoever is frozen or tied down already stays so.
  const stunned = bind(state, struck.filter((monster) => !monster.bound && !isBoss(monster, config)), 'stun', stunSeconds);
  const events: readonly GameEvent[] = stunned.events;
  return { state: { ...stunned.state, boomerang: { ...moved, range: 0 } }, events };
}
