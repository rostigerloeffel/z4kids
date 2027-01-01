import { contains, DIRECTIONS, isSameTile, type Area, type BreakableKind, type Place, type Point } from './place';
import { nextRandom } from './random';
import type { GameEvent, GameState, SimulationConfig, StepResult } from './state';

/** Everything that still stands or has grown. One can walk through grass. */
export function standingObstacles(
  { breakables }: Place,
  { broken, grown }: Pick<GameState, 'broken' | 'grown'>,
): Point[] {
  const standing = breakables.flatMap(({ kind, position }, index) =>
    kind === 'grass' || broken.includes(index) ? [] : [position],
  );
  return [...standing, ...grown];
}

const CUT: readonly BreakableKind[] = ['bush', 'grass', 'crate'];
const SMASHED: readonly BreakableKind[] = ['pot', 'crate'];
const BURNT: readonly BreakableKind[] = ['bush', 'grass', 'crate', 'withered', 'icicle'];

const BLASTED: readonly BreakableKind[] = ['bush', 'grass', 'pot', 'crate'];

/** Blades cut bushes and grass and split crates. Pots withstand them, they are lifted. */
export function cutPlants(state: GameState, hit: Area, config: SimulationConfig, place: Place): StepResult {
  return remove(CUT, state, hit, config, place);
}

/** The hammer cuts nothing but smashes pots and crates. */
export function smashPots(state: GameState, hit: Area, config: SimulationConfig, place: Place): StepResult {
  return remove(SMASHED, state, hit, config, place);
}

/** Fire takes everything but pots. */
export function burnPlants(
  state: GameState,
  hit: Area,
  what: 'grass' | 'all',
  config: SimulationConfig,
  place: Place,
): StepResult {
  return remove(what === 'grass' ? ['grass'] : BURNT, state, hit, config, place);
}

/** A bomb shatters pots and crates as well, but only fire takes withered plants and ice. */
export function blastPlants(state: GameState, hit: Area, config: SimulationConfig, place: Place): StepResult {
  return remove(BLASTED, state, hit, config, place);
}

function remove(
  kinds: readonly BreakableKind[],
  state: GameState,
  hit: Area,
  config: SimulationConfig,
  place: Place,
): StepResult {
  const { tileSize } = place;
  const reach = {
    x: hit.x - tileSize / 2,
    y: hit.y - tileSize / 2,
    width: hit.width + tileSize,
    height: hit.height + tileSize,
  };
  let next = state;
  const events: GameEvent[] = [];
  place.breakables.forEach(({ kind, position }, index) => {
    if (!kinds.includes(kind) || !contains(reach, position) || state.broken.includes(index)) return;
    next = { ...next, broken: [...next.broken, index] };
    const result = shatter(next, kind, position, config);
    next = result.state;
    events.push(...result.events);
  });
  // Grown bushes hold nothing, otherwise the staff of the earth would be a source of coins.
  const gone = kinds.includes('bush') ? next.grown.filter((bush) => contains(reach, bush)) : [];
  if (gone.length > 0) next = { ...next, grown: next.grown.filter((bush) => !gone.includes(bush)) };
  events.push(...gone.map((at) => ({ type: 'object-broken', at, kind: 'bush' }) as const));
  return { state: next, events };
}

/** Index of the pot in front of the player, otherwise -1. */
export function potAhead(
  { player, broken }: Pick<GameState, 'player' | 'broken'>,
  { playerSize }: Pick<SimulationConfig, 'playerSize'>,
  { breakables, tileSize }: Pick<Place, 'breakables' | 'tileSize'>,
): number {
  if (player.carrying !== undefined) return -1;
  const { x, y } = DIRECTIONS[player.facing];
  const distance = (playerSize + tileSize) / 2;
  const ahead = { x: player.x + x * distance, y: player.y + y * distance };
  return breakables.findIndex(
    ({ kind, position }, index) =>
      kind === 'pot' && isSameTile(position, ahead, tileSize) && !broken.includes(index),
  );
}

export function liftPot(state: GameState, index: number): StepResult {
  const { x, y } = state.player;
  return {
    state: {
      ...state,
      broken: [...state.broken, index],
      player: { ...state.player, carrying: index },
    },
    events: [{ type: 'pot-lifted', at: { x, y } }],
  };
}

/** Something falls apart and sometimes leaves a heart or a coin. */
export function shatter(
  state: GameState,
  kind: BreakableKind,
  { x, y }: Point,
  config: SimulationConfig,
): StepResult {
  const { lootChance } = config.breaking;
  const { value, seed } = nextRandom(state.seed);
  const events: GameEvent[] = [{ type: 'object-broken', at: { x, y }, kind }];
  const chance = lootChance[kind];
  if (value >= chance) return { state: { ...state, seed }, events };
  const { health, maxHealth } = state.player;
  // Hearts only for those who need one.
  const isHeart = health < maxHealth && value < chance / 2;
  const loot = {
    id: state.nextId,
    kind: isHeart ? 'heart' : 'coin',
    x,
    y,
    remaining: config.combat.heartSeconds,
  } as const;
  return {
    state: { ...state, seed, nextId: state.nextId + 1, loot: [...state.loot, loot] },
    events,
  };
}
