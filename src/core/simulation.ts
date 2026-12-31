import { collectHearts, flyArrows, hurtPlayer, startAttack, swingSword } from './combat';
import { moveMonsters, spawnMonsters } from './monsters';
import {
  contains,
  DIRECTIONS,
  moveInPlace,
  sceneAt,
  type Direction,
  type Place,
  type Point,
  type Spot,
} from './place';
import { currentSolid, moveInScene, openChests, pushBlock, resetBlocks, unlockGates } from './puzzle';
import { collectGoods, continueTalk, startTalk, villagerAhead } from './villagers';
import type {
  GameEvent,
  GameState,
  PlayerCommand,
  PlayerState,
  SimulationConfig,
  StepResult,
  Transition,
} from './state';

export type * from './state';

const FIRST_SEED = 1;

export function createInitialState(config: SimulationConfig): GameState {
  const { maxHealth } = config.combat;
  return {
    ...appearAt(config.start, { health: maxHealth, maxHealth }, [], config),
    coins: Object.fromEntries(
      Object.entries(config.places).map(([id, place]) => [id, place?.coins ?? []]),
    ),
    score: 0,
    keys: {},
    unlocked: {},
    pulled: {},
    opened: {},
    bag: {},
    taken: {},
    helped: [],
    nextId: 0,
    seed: FIRST_SEED,
  };
}

/** Rechnet genau einen Zeitschritt. Gleiche Eingaben ergeben immer das gleiche Ergebnis. */
export function step(
  state: GameState,
  command: PlayerCommand,
  config: SimulationConfig,
  stepSeconds: number,
): StepResult {
  if (state.transition) {
    return { state: continueTransition(state, state.transition, config, stepSeconds), events: [] };
  }
  const place = findPlace(config, state.place);
  if (state.talk) return continueTalk(state, state.talk, command, config, place, stepSeconds);
  const rested = tickPlayer(state, stepSeconds);
  const { action, knock } = rested.player;

  const door =
    !action &&
    !knock &&
    place.doors.find(
      ({ trigger, direction }) => contains(trigger, state.player) && isHeading(command, direction),
    );
  if (door) {
    return {
      state: {
        ...rested,
        ...appearAt(door.target, state.player, [], config),
        transition: { kind: 'door', remaining: config.doorSeconds },
      },
      events: [{ type: 'door-used' }],
    };
  }

  if (command.attack === 'sword' && !action && !knock) {
    // Wer vor jemandem steht, redet, statt zuzuschlagen.
    const facing = turn(state.player.facing, command);
    const turned = { ...rested, player: { ...rested.player, facing } };
    const villager = villagerAhead(turned, config, place);
    if (villager >= 0) return startTalk(turned, villager, config, place);
  }

  const events: GameEvent[] = [];
  const apply = ({ state: next, events: more }: StepResult): GameState => {
    events.push(...more);
    return next;
  };

  let next = apply(movePlayer(rested, command, config, place, stepSeconds));
  next = apply(moveMonsters(next, config, place, stepSeconds));
  next = apply(swingSword(next, config, place));
  next = apply(flyArrows(next, config, place, stepSeconds));
  next = apply(hurtPlayer(next, config));
  next = apply(collectCoins(next, config));
  next = apply(collectGoods(next, config, place));
  next = apply(collectHearts(next, config, stepSeconds));
  next = apply(openChests(next, config, place));
  next = apply(unlockGates(next, config, place));

  if (next.player.health <= 0) {
    const { maxHealth } = next.player;
    return {
      state: {
        ...next,
        ...appearAt(next.entry, { health: maxHealth, maxHealth }, next.defeated, config),
        transition: { kind: 'door', remaining: config.doorSeconds },
      },
      events: [...events, { type: 'player-fainted' }],
    };
  }
  return { state: enterScene(next, place, config), events };
}

function tickPlayer(state: GameState, stepSeconds: number): GameState {
  const { action, knock, ...player } = state.player;
  const tick = <T extends { readonly remaining: number }>(timer?: T): T | undefined =>
    timer && timer.remaining > stepSeconds
      ? { ...timer, remaining: timer.remaining - stepSeconds }
      : undefined;
  const [nextAction, nextKnock] = [tick(action), tick(knock)];
  return {
    ...state,
    player: {
      ...player,
      invulnerable: Math.max(0, player.invulnerable - stepSeconds),
      ...(nextAction && { action: nextAction }),
      ...(nextKnock && { knock: nextKnock }),
    },
  };
}

function movePlayer(
  state: GameState,
  command: PlayerCommand,
  config: SimulationConfig,
  place: Place,
  stepSeconds: number,
): StepResult {
  const { player } = state;
  const { tileSize } = place;
  const solid = currentSolid(place, state);

  if (player.knock) {
    const { x, y } = player.knock.direction;
    const distance = config.combat.knockSpeed * stepSeconds;
    const delta = { x: x * distance, y: y * distance };
    const position = moveInScene(player, delta, config.playerSize, place, solid, state.scene);
    return { state: { ...state, player: { ...player, ...position } }, events: [] };
  }
  if (player.action) return { state, events: [] };

  const facing = turn(player.facing, command);
  if (command.attack) {
    return startAttack({ ...state, player: { ...player, facing } }, command.attack, config);
  }

  // Diagonale Bewegung darf nicht schneller sein als gerade.
  const length = Math.max(1, Math.hypot(command.moveX, command.moveY));
  const distance = (config.playerSpeed * stepSeconds) / length;
  const position = moveInPlace(
    player,
    { x: command.moveX * distance, y: command.moveY * distance },
    config.playerSize,
    { tileSize, solid },
  );
  const moving = command.moveX !== 0 || command.moveY !== 0;
  const moved = { ...state, player: { ...player, ...position, facing, moving } };
  return pushBlock(moved, command, config, place, stepSeconds);
}

function collectCoins(state: GameState, config: SimulationConfig): StepResult {
  const isReached = (coin: Point): boolean =>
    Math.hypot(coin.x - state.player.x, coin.y - state.player.y) <= config.coinReach;
  const coins = state.coins[state.place] ?? [];
  const collected = coins.filter(isReached);
  if (collected.length === 0) return { state, events: [] };
  return {
    state: {
      ...state,
      score: state.score + collected.length,
      coins: { ...state.coins, [state.place]: coins.filter((coin) => !isReached(coin)) },
    },
    events: collected.map((at) => ({ type: 'coin-collected', at })),
  };
}

/** Beginnt den Übergang, sobald die Figur die Grenze zur Nachbarszene überschritten hat. */
function enterScene(state: GameState, place: Place, config: SimulationConfig): GameState {
  const scene = sceneAt(place, state.player);
  const from = place.scenes[state.scene];
  if (scene < 0 || scene === state.scene || !from) {
    return state;
  }
  const { x, y } = state.player;
  const direction = {
    x: x < from.x ? -1 : x >= from.x + from.width ? 1 : 0,
    y: y < from.y ? -1 : y >= from.y + from.height ? 1 : 0,
  };
  return {
    ...state,
    scene,
    blocks: resetBlocks(state, place, scene),
    // Beim Schwenk sind beide Szenen zu sehen, also auch die Monster beider Szenen.
    monsters: [...state.monsters, ...spawnMonsters(place, scene, state.defeated, config)],
    arrows: [],
    hearts: [],
    transition: {
      kind: 'scroll',
      fromScene: state.scene,
      direction,
      remaining: config.scrollSeconds,
    },
  };
}

function continueTransition(
  state: GameState,
  transition: Transition,
  config: SimulationConfig,
  stepSeconds: number,
): GameState {
  const remaining = transition.remaining - stepSeconds;

  let player: PlayerState = { ...state.player, moving: false };
  if (transition.kind === 'scroll') {
    const place = findPlace(config, state.place);
    const distance =
      (config.scrollDistance * Math.min(stepSeconds, transition.remaining)) / config.scrollSeconds;
    const position = moveInPlace(
      player,
      { x: transition.direction.x * distance, y: transition.direction.y * distance },
      config.playerSize,
      { tileSize: place.tileSize, solid: currentSolid(place, state) },
    );
    player = { ...player, ...position, moving: true };
  }
  if (remaining > 0) return { ...state, player, transition: { ...transition, remaining } };

  const rest = { ...state, transition: undefined };
  if (transition.kind !== 'scroll') return { ...rest, player };
  const { x, y, facing } = player;
  return {
    ...rest,
    player,
    entry: { place: state.place, position: { x, y }, facing },
    monsters: state.monsters.filter(({ scene }) => scene === state.scene),
  };
}

/** Alles, was an einer Stelle neu beginnt. Gesammeltes und gelöste Rätsel gehören nicht dazu. */
function appearAt(
  spot: Spot,
  { health, maxHealth }: Pick<PlayerState, 'health' | 'maxHealth'>,
  defeated: readonly number[],
  config: SimulationConfig,
): Pick<
  GameState,
  'place' | 'scene' | 'entry' | 'player' | 'blocks' | 'monsters' | 'defeated' | 'arrows' | 'hearts'
> {
  const place = findPlace(config, spot.place);
  const scene = sceneAt(place, spot.position);
  return {
    place: spot.place,
    scene,
    entry: spot,
    player: {
      ...spot.position,
      facing: spot.facing,
      moving: false,
      health,
      maxHealth,
      invulnerable: 0,
      pushing: 0,
    },
    blocks: place.blocks,
    monsters: spawnMonsters(place, scene, defeated, config),
    defeated,
    arrows: [],
    hearts: [],
  };
}

function findPlace(config: SimulationConfig, id: string): Place {
  const place = config.places[id];
  if (!place) {
    throw new Error(`Den Ort "${id}" gibt es nicht.`);
  }
  return place;
}

function isHeading({ moveX, moveY }: PlayerCommand, direction: Direction): boolean {
  const { x, y } = DIRECTIONS[direction];
  return moveX * x + moveY * y > 0;
}

/** Bei diagonaler Bewegung bleibt die Blickrichtung stehen, solange sie noch passt. */
function turn(facing: Direction, { moveX, moveY }: PlayerCommand): Direction {
  const horizontal = moveX > 0 ? 'right' : moveX < 0 ? 'left' : undefined;
  const vertical = moveY > 0 ? 'down' : moveY < 0 ? 'up' : undefined;
  if (facing === horizontal || facing === vertical) {
    return facing;
  }
  return horizontal ?? vertical ?? facing;
}
