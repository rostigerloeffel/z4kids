import { isUnder } from './bosses';
import { shatter } from './breakables';
import { hitMonsters } from './combat';
import { partsOf } from './parts';
import { contains, DIRECTIONS, touches, type Place } from './place';
import { isBlockedInAir, pullLevers } from './puzzle';
import type { GameEvent, GameState, SimulationConfig, StepResult } from './state';

/** Throws the carried pot in the direction the player is facing. Only one flies at a time, the next one waits in the hands. */
export function throwPot(state: GameState, pot: number, config: SimulationConfig): StepResult {
  if (state.thrown) return { state, events: [] };
  const { x, y, facing } = state.player;
  return {
    state: {
      ...state,
      player: { ...state.player, carrying: undefined },
      thrown: { pot, x, y, direction: facing, range: config.breaking.throwRange },
    },
    events: [{ type: 'pot-thrown' }],
  };
}

/** A flying pot breaks at the first monster, lever or obstacle, at the latest on the ground. */
export function flyPot(
  state: GameState,
  config: SimulationConfig,
  place: Place,
  stepSeconds: number,
): StepResult {
  const { thrown } = state;
  if (!thrown) return { state, events: [] };
  const { throwSpeed, throwSize } = config.breaking;
  const direction = DIRECTIONS[thrown.direction];
  const distance = throwSpeed * stepSeconds;
  const moved = {
    ...thrown,
    x: thrown.x + direction.x * distance,
    y: thrown.y + direction.y * distance,
    range: thrown.range - distance,
  };
  const events: GameEvent[] = [];
  let next: GameState = { ...state, thrown: undefined };

  const target = state.monsters.find((monster) =>
    !isUnder(monster, config) && partsOf(monster, config).some((part) => touches(part, config.combat.monsters[monster.kind].size, moved, throwSize)),
  );
  if (target) {
    const hit = hitMonsters(next, [target], direction, config, { damage: 1, by: 'pot' });
    next = hit.state;
    events.push(...hit.events);
  }
  const half = throwSize / 2;
  const area = { x: moved.x - half, y: moved.y - half, width: throwSize, height: throwSize };
  const levers = pullLevers(next, area, place);
  next = levers.state;
  events.push(...levers.events);

  const isBlocked = isBlockedInAir(state, place, moved);
  const scene = place.scenes[state.scene];
  const isInside = scene !== undefined && contains(scene, moved);
  if (!target && levers.events.length === 0 && !isBlocked && isInside && moved.range > 0) {
    return { state: { ...next, thrown: moved }, events };
  }
  // In front of an obstacle, otherwise a coin could end up inside it.
  const at = isBlocked || !isInside ? thrown : moved;
  const broken = shatter(next, 'pot', at, config);
  return { state: broken.state, events: [...events, ...broken.events] };
}
