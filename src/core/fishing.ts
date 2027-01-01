import { collectSpecies, pickSpecies, speciesAt } from './collecting';
import { clearedTiles } from './obstacles';
import { contains, DIRECTIONS, isSameTile, type Place, type Point } from './place';
import { isBlockedInAir } from './puzzle';
import { nextRandom } from './random';
import type { Fishing, GameEvent, GameState, PlayerCommand, SimulationConfig, StepResult } from './state';

/** Casts the line. Without water ahead it is only a gesture. */
export function castRod(state: GameState, command: PlayerCommand, config: SimulationConfig, place: Place): StepResult {
  const { handSeconds, castSeconds } = config.fishing;
  const player = { ...state.player, moving: false, pushing: 0 };
  const float = waterAhead(state, config, place);
  if (!float || speciesAt(place, state.scene, float).length === 0) {
    return { state: { ...state, player: { ...player, action: { tool: 'rod', remaining: handSeconds } } }, events: [{ type: 'rod-swung' }] };
  }
  return {
    state: { ...state, player, fishing: { ...float, phase: 'cast', remaining: castSeconds, isPushing: isMoving(command) } },
    events: [{ type: 'rod-cast', at: float }],
  };
}

/**
 * Continues as long as the line is in the water. Whoever walks off, gets hit or takes something else
 * into the hand just pulls it in. Nothing is ever lost.
 */
export function tendLine(
  state: GameState,
  command: PlayerCommand,
  config: SimulationConfig,
  place: Place,
  stepSeconds: number,
): StepResult {
  const { fishing, player, gear } = state;
  if (!fishing) return { state, events: [] };
  if (player.knock || gear.item !== 'rod') return pullIn(state, fishing);
  // A catch counts even if the player already leans towards the way back.
  if (command.use && fishing.phase === 'bite') {
    const caught = collectSpecies({ ...state, fishing: undefined }, fishing.species, config);
    return caught.state.talk ? caught : { ...caught, state: holdRod(caught.state, config.fishing.showSeconds, fishing.species.id) };
  }
  if (isLeaving(state, fishing, command)) return pullIn(state, fishing);
  // Right after a miss the press was meant for the fish.
  if (command.use && (fishing.phase === 'wait' || fishing.phase === 'nibble')) {
    const pulled = pullIn(state, fishing);
    return { ...pulled, state: holdRod(pulled.state, config.fishing.handSeconds) };
  }
  const remaining = fishing.remaining - stepSeconds;
  const isPushing = fishing.isPushing && isMoving(command);
  if (remaining > 0) return { state: { ...state, fishing: { ...fishing, remaining, isPushing } }, events: [] };
  return nextPhase(state, { ...fishing, isPushing }, config, place);
}

function nextPhase(state: GameState, fishing: Fishing, config: SimulationConfig, place: Place): StepResult {
  const { nibbleSeconds, biteSeconds, escapeSeconds, waitSeconds } = config.fishing;
  const at = { x: fishing.x, y: fishing.y };
  const enter = (next: Fishing, ...events: GameEvent[]): StepResult => ({ state: { ...state, fishing: next }, events });
  switch (fishing.phase) {
    case 'wait':
      return enter({ ...fishing, phase: 'nibble', remaining: nibbleSeconds }, { type: 'float-nudged', at });
    case 'nibble':
      return enter({ ...fishing, phase: 'bite', remaining: biteSeconds }, { type: 'fish-bit', at });
    case 'bite':
      return enter({ ...fishing, phase: 'escape', remaining: escapeSeconds }, { type: 'fish-escaped', at });
    case 'cast':
    case 'escape': {
      const { species, seed } = pickSpecies(state, speciesAt(place, state.scene, at), config.collecting);
      if (!species) return pullIn(state, fishing);
      const { value, seed: next } = nextRandom(seed);
      const [shortest, longest] = waitSeconds;
      const remaining = shortest + value * (longest - shortest) - nibbleSeconds;
      const { isPushing } = fishing;
      return {
        state: { ...state, seed: next, fishing: { ...at, phase: 'wait', species, remaining, isPushing } },
        events: fishing.phase === 'cast' ? [{ type: 'float-landed', at }] : [],
      };
    }
  }
}

/** Center of the furthest water tile within reach. The line flies over land, but not through walls. */
function waterAhead(state: GameState, config: SimulationConfig, place: Place): Point | undefined {
  const { player, scene } = state;
  const { tileSize, water, scenes } = place;
  // Ice, a felled tree, or a post or switch standing in the water.
  const covered = [...state.frozen, ...clearedTiles(place, state), ...place.posts, ...place.switches.map(({ position }) => position)];
  const direction = DIRECTIONS[player.facing];
  const middle = (value: number): number => (Math.floor(value / tileSize) + 0.5) * tileSize;
  const area = scenes[scene];
  let float: Point | undefined;
  for (let tiles = 1; tiles <= config.fishing.castTiles; tiles++) {
    const tile = {
      x: middle(player.x + direction.x * tiles * tileSize),
      y: middle(player.y + direction.y * tiles * tileSize),
    };
    const isInside = area !== undefined && contains(area, tile);
    const isWater =
      (water[Math.floor(tile.y / tileSize)]?.[Math.floor(tile.x / tileSize)] ?? false) &&
      !covered.some((other) => isSameTile(other, tile, tileSize));
    if (!isInside || isBlockedInAir(state, place, tile) || (float && !isWater)) break;
    if (isWater) float = tile;
  }
  return float;
}

function pullIn(state: GameState, { x, y }: Fishing): StepResult {
  return { state: { ...state, fishing: undefined }, events: [{ type: 'line-pulled-in', at: { x, y } }] };
}

function holdRod(state: GameState, remaining: number, species?: string): GameState {
  const action = { tool: 'rod', remaining, ...(species !== undefined && { species }) } as const;
  return { ...state, player: { ...state.player, action } };
}

/** Whoever has walked up to the water may still press towards it after casting. */
function isLeaving({ player }: GameState, { isPushing }: Fishing, command: PlayerCommand): boolean {
  const { x, y } = DIRECTIONS[player.facing];
  const isTowardsWater = command.moveX * x + command.moveY * y > 0;
  return isMoving(command) && !(isPushing && isTowardsWater);
}

function isMoving({ moveX, moveY }: PlayerCommand): boolean {
  return moveX !== 0 || moveY !== 0;
}
