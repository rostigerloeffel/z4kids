import { clearedTiles } from './obstacles';
import { isSameTile, touches, type Place, type Point } from './place';
import type { Floe, GameState, SimulationConfig, StepResult } from './state';

/** Remembers the last dry tile as soon as the player steps on the ice. */
export function rememberShore(before: GameState, after: GameState, { tileSize }: Place): GameState {
  if (isOnIce(before, tileSize) || !isOnIce(after, tileSize)) return after;
  const middle = (value: number): number => (Math.floor(value / tileSize) + 0.5) * tileSize;
  return { ...after, shore: { x: middle(before.player.x), y: middle(before.player.y) } };
}

/** Ice melts after a while. Whoever still stands on it falls into the water. */
export function meltFloes(
  state: GameState,
  config: SimulationConfig,
  place: Place,
  stepSeconds: number,
): StepResult {
  if (state.frozen.length === 0) return { state, events: [] };
  const { player } = state;
  const { tileSize } = place;
  // A felled tree carries the player, whatever happens to the ice below.
  const bridges = clearedTiles(place, state);
  const frozen: Floe[] = [];
  let isSinking = false;
  for (const floe of state.frozen) {
    const remaining = Math.max(0, floe.remaining - stepSeconds);
    const isBelow = isSameTile(player, floe, tileSize);
    // It holds while only a foot is on it, otherwise the player would be stuck in the bank.
    const isHeld = isBelow ? player.knock !== undefined : touches(player, config.playerSize, floe, tileSize);
    if (remaining > 0 || isHeld) frozen.push({ ...floe, remaining });
    else isSinking ||= isBelow && !bridges.some((tile) => isSameTile(tile, floe, tileSize));
  }
  const melted = { ...state, frozen };
  if (!isSinking) return { state: melted, events: [] };
  return {
    state: {
      ...melted,
      player: { ...player, moving: false, pushing: 0 },
      transition: { kind: 'fall', into: 'water', remaining: config.fall.fallSeconds },
    },
    events: [{ type: 'player-splashed', at: { x: player.x, y: player.y } }],
  };
}

/** Back on dry land. It costs nothing, and everything around stays as it was. */
export function climbAshore(state: GameState, config: SimulationConfig): StepResult {
  const { shore, player } = state;
  const { knock, action, ...calm } = player;
  const isBusy = knock !== undefined || action !== undefined;
  const { x, y }: Point = shore ?? state.entry.position;
  return {
    state: {
      ...state,
      shore: undefined,
      player: { ...(isBusy ? calm : player), x, y, invulnerable: config.combat.invulnerableSeconds },
      transition: { kind: 'door', remaining: config.doorSeconds },
    },
    events: [{ type: 'player-landed', from: 'water' }],
  };
}

function isOnIce({ player, frozen }: GameState, tileSize: number): boolean {
  return frozen.some((floe) => isSameTile(player, floe, tileSize));
}
