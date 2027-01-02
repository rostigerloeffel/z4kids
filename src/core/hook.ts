import { tearOut } from './balls';
import { isBoss, isUnder, traitsOf } from './bosses';
import { hitMonsters } from './combat';
import { partsOf } from './parts';
import { contains, DIRECTIONS, isSameTile, touches, type Place, type Point } from './place';
import { isBlockedInAir, monsterSolid } from './puzzle';
import type { GameEvent, GameState, Hook, SimulationConfig, StepResult } from './state';

/** Throws the hook on its chain. The hands are busy until it is back. */
export function throwHook(state: GameState, config: SimulationConfig): StepResult {
  const { player } = state;
  const { x, y, facing } = player;
  const { handSeconds, hookRange } = config.items;
  return {
    state: {
      ...state,
      player: { ...player, moving: false, pushing: 0, action: { tool: 'hook', remaining: handSeconds } },
      hook: { x, y, direction: facing, range: hookRange, phase: 'out' },
    },
    events: [{ type: 'hook-shot' }],
  };
}

/** While the chain pulls the player, nothing below matters: neither chasms nor thin ice. */
export function isPulled({ hook }: GameState): boolean {
  return hook?.phase === 'pull';
}

/** The post that the hook would grab if the player threw it now. Monsters may still get in its way. */
export function postAhead(state: GameState, config: SimulationConfig, place: Place): Point | undefined {
  const { player, scene } = state;
  const { x, y } = DIRECTIONS[player.facing];
  const area = place.scenes[scene];
  const stride = place.tileSize / 4;
  for (let distance = stride; distance <= config.items.hookRange; distance += stride) {
    const at = { x: player.x + x * distance, y: player.y + y * distance };
    const post = place.posts.find((tile) => isSameTile(tile, at, place.tileSize));
    if (post) return post;
    if (!area || !contains(area, at) || isBlockedInAir(state, place, at)) return undefined;
  }
  return undefined;
}

/**
 * Out over water and chasms. At a post it pulls the player across, small monsters come along on the
 * way back, big ones are dazed. Whatever is loose stays where it is.
 */
export function flyHook(state: GameState, config: SimulationConfig, place: Place, stepSeconds: number): StepResult {
  const { hook, player } = state;
  if (!hook) return { state, events: [] };
  // A hit makes the player let go.
  if (player.knock && hook.phase !== 'pull') return { state: { ...state, hook: undefined }, events: [] };
  const { handSeconds } = config.items;
  const busy = { ...state, player: { ...player, action: { tool: 'hook' as const, remaining: handSeconds } } };
  switch (hook.phase) {
    case 'out':
      return flyOut(busy, hook, config, place, stepSeconds);
    case 'pull':
      return pullPlayer(busy, hook, config, stepSeconds);
    case 'back':
      return flyBack(busy, hook, config, place, stepSeconds);
  }
}

function flyOut(
  state: GameState,
  hook: Hook,
  config: SimulationConfig,
  place: Place,
  stepSeconds: number,
): StepResult {
  const { hookSpeed, hookSize, stunSeconds, smallSize } = config.items;
  const { x, y } = DIRECTIONS[hook.direction];
  const distance = hookSpeed * stepSeconds;
  const moved: Hook = { ...hook, x: hook.x + x * distance, y: hook.y + y * distance, range: hook.range - distance };
  const back = (event: GameEvent[]): StepResult => ({
    state: { ...state, hook: { ...hook, phase: 'back' } },
    events: event,
  });

  const post = place.posts.find((tile) => isSameTile(tile, moved, place.tileSize));
  const at = { x: moved.x, y: moved.y };
  if (post) {
    const target = { x: post.x - x * place.tileSize, y: post.y - y * place.tileSize };
    return {
      state: { ...state, hook: { ...moved, phase: 'pull', target } },
      events: [{ type: 'hook-caught', at }],
    };
  }
  const area = place.scenes[state.scene];
  if (!area || !contains(area, moved) || isBlockedInAir(state, place, moved)) {
    return back([{ type: 'hook-bounced', at: { x: hook.x, y: hook.y } }]);
  }
  const caught = state.monsters.find(
    (monster) =>
      monster.mood !== 'heap' &&
      !isUnder(monster, config) &&
      partsOf(monster, config).some((part) => touches(part, config.combat.monsters[monster.kind].size, moved, hookSize)),
  );
  if (caught && isBoss(caught, config)) {
    // Helpless already, there is nothing left to tear at.
    if (caught.mood === 'open') return back([{ type: 'hook-bounced', at }]);
    const { state: after, events } = hitMonsters(state, [caught], DIRECTIONS[hook.direction], config, { damage: 0, by: 'hook' });
    const { balls } = traitsOf(caught, config);
    if (!balls) return { state: { ...after, hook: { ...moved, phase: 'back' } }, events };
    const torn = after.monsters.map((monster) => (monster.id === caught.id && monster.mood === 'open' ? tearOut(monster, moved, balls) : monster));
    return { state: { ...after, monsters: torn, hook: { ...moved, phase: 'back', caught: caught.id } }, events };
  }
  if (caught) {
    const isSmall = config.combat.monsters[caught.kind].size <= smallSize;
    return {
      state: {
        ...state,
        monsters: state.monsters.map((monster) =>
          monster === caught ? { ...monster, bound: { by: 'stun' as const, remaining: stunSeconds } } : monster,
        ),
        hook: { ...moved, phase: 'back', ...(isSmall && { caught: caught.id }) },
      },
      events: [{ type: 'hook-caught', at }],
    };
  }
  if (moved.range <= 0) return back([]);
  return { state: { ...state, hook: moved }, events: [] };
}

function pullPlayer(state: GameState, hook: Hook, config: SimulationConfig, stepSeconds: number): StepResult {
  const { player } = state;
  const { target } = hook;
  const next = target && approach(player, target, config.items.pullSpeed * stepSeconds);
  if (!next) return { state: { ...state, hook: undefined }, events: [] };
  const hasArrived = next.x === target.x && next.y === target.y;
  return {
    state: { ...state, player: { ...player, ...next }, hook: hasArrived ? undefined : hook },
    events: [],
  };
}

function flyBack(
  state: GameState,
  hook: Hook,
  config: SimulationConfig,
  place: Place,
  stepSeconds: number,
): StepResult {
  const { player } = state;
  const { hookSpeed, hookSize, stunSeconds } = config.items;
  const next = approach(hook, player, hookSpeed * stepSeconds);
  const monsters = state.monsters.map((monster) => {
    if (monster.id !== hook.caught) return monster;
    const { balls } = traitsOf(monster, config);
    if (isBoss(monster, config)) return balls && monster.ball ? tearOut(monster, next, balls) : monster;
    return { ...monster, ...next, bound: { by: 'stun' as const, remaining: stunSeconds } };
  });
  const distance = Math.hypot(player.x - next.x, player.y - next.y);
  // A monster ends up right in front of the player, unless there is a chasm.
  const { tileSize } = place;
  const isFloor = monsterSolid(place, state)[Math.floor(next.y / tileSize)]?.[Math.floor(next.x / tileSize)] === false;
  const reach = hook.caught !== undefined && isFloor ? tileSize : hookSize / 2;
  return {
    state: { ...state, monsters, hook: distance <= reach ? undefined : { ...hook, ...next } },
    events: [],
  };
}

function approach(from: Point, to: Point, distance: number): Point {
  const way = { x: to.x - from.x, y: to.y - from.y };
  const length = Math.hypot(way.x, way.y);
  if (length <= distance) return { x: to.x, y: to.y };
  return { x: from.x + (way.x / length) * distance, y: from.y + (way.y / length) * distance };
}
