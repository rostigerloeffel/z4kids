import { burnFuse, placeBomb } from './bombs';
import { flyBoomerang, throwBoomerang } from './boomerang';
import { liftPot, potAhead } from './breakables';
import { continueDiscovery } from './collecting';
import { collectLoot, flyArrows, hurtPlayer, startAttack, swingWeapon } from './combat';
import { goneMonsters, noteDeeds } from './deeds';
import { drawChart } from './chart';
import { breakFloor, isOverHole, landing } from './falling';
import { castRod, tendLine } from './fishing';
import { climbAshore, meltFloes, rememberShore } from './floes';
import { isStaff, swapItem } from './gear';
import { moveHens, spawnHens } from './hens';
import { inhabit, moveInsects, swingNet, tendNet } from './insects';
import { flyHook, isPulled, throwHook } from './hook';
import { shineOnCrystals } from './light';
import { flashLantern, lightScene } from './lantern';
import { castSpell, flySpells } from './magic';
import { moveMonsters, spawnMonsters } from './monsters';
import { restArmor } from './armor';
import { breakOut } from './obstacles';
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
import { continueReveal, currentSolid, moveInScene, openChests, pushBlock, resetBlocks, showGate, unlockGates, walkSolid } from './puzzle';
import { moveVillagers, spawnVillagers } from './roaming';
import { isWithin } from './reach';
import { isRolling, rollLoot } from './rolling';
import { flyShots } from './shots';
import { buyWare, wareAhead } from './shop';
import { collectHearts, portalExit } from './spoils';
import { restAtSpring } from './springs';
import { continueTale, tellStory } from './story';
import { flyPot, throwPot } from './throwing';
import { continueTip, giveTip } from './tips';
import { collectGoods, continueTalk, startTalk, villagerAhead } from './villagers';
import { noticeCostume, PLAIN } from './wardrobe';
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
const STANDING: PlayerCommand = { moveX: 0, moveY: 0 };

export function createInitialState(config: SimulationConfig): GameState {
  const { maxHealth } = config.combat;
  const state = {
    ...appearAt(config.start, { health: maxHealth, maxHealth }, [], [], config),
    coins: Object.fromEntries(
      Object.entries(config.places).map(([id, place]) => [id, place?.coins ?? []]),
    ),
    score: 0,
    keys: {},
    unlocked: {},
    pulled: {},
    opened: {},
    cleared: {},
    bag: {},
    taken: {},
    helped: [],
    deeds: [],
    charted: {},
    catches: [],
    basket: {},
    kills: {},
    losses: {},
    isReminded: false,
    quiet: 0,
    lit: [],
    gear: { owned: ['sword'], weapon: 'sword' } as const,
    wardrobe: PLAIN,
    armorRest: 0,
    containers: 0,
    trophies: [],
    shieldDue: config.combat.shieldAfter,
    nextId: 0,
    rested: 0,
    seed: FIRST_SEED,
  };
  return breakOut(state, findPlace(config, state.place));
}

/** Computes exactly one time step. The same input always gives the same result. */
export function step(
  state: GameState,
  command: PlayerCommand,
  config: SimulationConfig,
  stepSeconds: number,
): StepResult {
  const { state: next, events } = proceed(state, command, config, stepSeconds);
  const place = findPlace(config, next.place);
  return { state: drawChart(inhabit(next, config, place), place, config), events: [...events, ...noticeCostume(state, next)] };
}

function proceed(
  state: GameState,
  command: PlayerCommand,
  config: SimulationConfig,
  stepSeconds: number,
): StepResult {
  if (state.transition) {
    return continueTransition(state, state.transition, config, stepSeconds);
  }
  const place = findPlace(config, state.place);
  if (state.talk?.part === 'tale') return continueTale(state, state.talk, command, config, stepSeconds);
  if (state.talk?.part === 'tip') return continueTip(state, state.talk, command, stepSeconds);
  if (state.talk?.part === 'catch') return continueDiscovery(state, state.talk, command, stepSeconds);
  if (state.talk) return continueTalk(state, state.talk, command, config, place, stepSeconds);
  const swapped = command.swap ? swapItem(state) : { state, events: [] };
  const { state: next, events } = act(swapped.state, command, config, place, stepSeconds);
  const told = next.talk || next.transition ? { state: next, events: [] } : tellStory(next, config, stepSeconds);
  return { state: told.state, events: [...swapped.events, ...events, ...told.events] };
}

function act(
  state: GameState,
  wish: PlayerCommand,
  config: SimulationConfig,
  place: Place,
  stepSeconds: number,
): StepResult {
  const fished = tendLine(tickPlayer(state, stepSeconds), wish, config, place, stepSeconds);
  const line = after(fished, tendNet(fished.state, config));
  const rested = line.state;
  if (rested.talk) return line;
  // Whoever holds the rod stands still, and the key has already done its work.
  const isFishing = state.fishing !== undefined && (rested.fishing ?? rested.player.action) !== undefined;
  const { use, ...rest } = isFishing ? STANDING : wish;
  // Without an item its key does nothing, unless there is a pot to throw.
  const isIdle = use === 'item' && !state.gear.item && state.player.carrying === undefined;
  const command: PlayerCommand = { ...rest, ...(use && !isIdle && { use }) };
  const { action, knock } = rested.player;

  const door =
    !action &&
    !knock &&
    place.doors.find(
      ({ trigger, direction }) => contains(trigger, state.player) && isHeading(command, direction),
    );
  if (door) return after(line, door.stairs ? climb(rested, door.target, door.stairs, place, config) : enter(rested, door.target, config));

  const exit = action || knock ? undefined : portalExit(rested, place);
  if (exit) {
    return after(line, { state: enter(rested, exit, config).state, events: [{ type: 'portal-used', at: exit.position }] });
  }

  if (command.use === 'weapon' && !action && !knock) {
    // Whoever stands in front of someone talks instead of striking, in front of a ware they buy it.
    const facing = turn(state.player.facing, command);
    const turned = { ...rested, player: { ...rested.player, facing } };
    const villager = villagerAhead(turned, config);
    if (villager >= 0) return after(line, startTalk(turned, villager, config, place));
    const ware = place.wares[wareAhead(turned, place, config)];
    if (ware) return after(line, buyWare(turned, ware));
  }

  if (command.use && !action && !knock) {
    const hands = useHands(rested, command, config, place);
    if (hands) return after(line, hands);
  }

  const events: GameEvent[] = [...line.events];
  const apply = ({ state: next, events: more }: StepResult): GameState => {
    events.push(...more);
    return next;
  };

  let next = apply(lightScene(apply(restArmor(rested, stepSeconds)), place));
  next = apply(movePlayer(next, command, config, place, stepSeconds));
  next = apply(flyHook(next, config, place, stepSeconds));
  const isFlying = isPulled(next);
  if (!isFlying) next = apply(meltFloes(rememberShore(rested, next, place), config, place, stepSeconds));
  if (next.transition) return { state: { ...next, fishing: undefined }, events };
  if (!isFlying) next = apply(breakFloor(next, config, place, stepSeconds));
  if (!isFlying && isOverHole(next, place)) {
    const player = { ...next.player, moving: false, pushing: 0 };
    const transition = { kind: 'fall', into: 'hole', remaining: config.fall.fallSeconds } as const;
    return { state: { ...next, player, transition, fishing: undefined }, events: [...events, { type: 'player-fell' }] };
  }
  next = moveVillagers(next, config, place, stepSeconds);
  next = apply(moveMonsters(next, config, place, stepSeconds));
  next = moveInsects(next, config, place, stepSeconds);
  next = apply(moveHens(next, config, place, stepSeconds));
  next = apply(swingWeapon(next, config, place, stepSeconds));
  next = apply(flyArrows(next, config, place, stepSeconds));
  next = apply(flySpells(next, config, place, stepSeconds));
  next = apply(flyPot(next, config, place, stepSeconds));
  next = apply(flyBoomerang(next, config, place, stepSeconds));
  next = apply(burnFuse(next, config, place, stepSeconds));
  next = apply(flyShots(next, config, place, stepSeconds));
  if (!isFlying) next = apply(hurtPlayer(next, config));
  next = apply(restAtSpring(next, config, place, stepSeconds));
  next = rollLoot(next, config, place, stepSeconds);
  next = apply(collectCoins(next, config));
  next = apply(collectGoods(next, config, place));
  next = apply(collectLoot(next, config, stepSeconds));
  next = apply(openChests(next, config, place));
  next = apply(collectHearts(next, config, place));
  next = apply(shineOnCrystals(next, place));
  next = showGate(rested, next, wish.view, config, place);
  next = apply(unlockGates(next, config, place));
  next = apply(noteDeeds(next, config, place));

  if (next.player.health <= 0) {
    const { maxHealth } = next.player;
    const tip = giveTip(next, config);
    return {
      state: {
        ...tip.state,
        ...appearAt(next.entry, { health: maxHealth, maxHealth }, next.defeated, next.deeds, config),
        transition: { kind: 'door', remaining: config.doorSeconds },
      },
      events: [...events, { type: 'player-fainted' }, ...tip.events],
    };
  }
  return { state: enterScene(next, place, config), events };
}

/** Behind a door everything starts anew. */
function enter(state: GameState, target: Spot, config: SimulationConfig): StepResult {
  const arrived: GameState = {
    ...state,
    ...appearAt(target, state.player, [], state.deeds, config),
    lit: [],
    transition: { kind: 'door', remaining: config.doorSeconds },
  };
  return { state: breakOut(arrived, findPlace(config, arrived.place)), events: [{ type: 'door-used' }] };
}

/** Another storey is still the same place, so whoever is defeated stays away. */
function climb(state: GameState, target: Spot, to: 'up' | 'down', place: Place, config: SimulationConfig): StepResult {
  const fresh = appearAt(target, state.player, state.defeated, state.deeds, config);
  return {
    state: {
      ...state,
      ...fresh,
      blocks: resetBlocks(state, place, fresh.scene),
      transition: { kind: 'door', remaining: config.doorSeconds },
    },
    events: [{ type: 'stairs-used', to }],
  };
}

function after({ events }: StepResult, next: StepResult): StepResult {
  return { state: next.state, events: [...events, ...next.events] };
}

/** With a pot in front or above the head the key lifts or throws instead of striking. */
function useHands(
  state: GameState,
  command: PlayerCommand,
  config: SimulationConfig,
  place: Place,
): StepResult | undefined {
  const facing = turn(state.player.facing, command);
  const turned = { ...state, player: { ...state.player, facing } };
  const { carrying } = state.player;
  if (carrying !== undefined) return throwPot(turned, carrying, config);
  // The hammer smashes it instead.
  const isLifting = command.use === 'weapon' && state.gear.weapon !== 'hammer';
  const pot = isLifting ? potAhead(turned, config, place) : -1;
  return pot >= 0 ? liftPot(turned, pot) : undefined;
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
  if (command.use) {
    const turned = { ...state, player: { ...player, facing } };
    const { weapon, item } = state.gear;
    const tool = command.use === 'item' ? item : weapon;
    if (isStaff(tool)) return castSpell(turned, tool, config);
    if (tool === 'boomerang') return throwBoomerang(turned, config);
    if (tool === 'hook') return throwHook(turned, config);
    if (tool === 'lantern') return flashLantern(turned, config);
    if (tool === 'bombs') return placeBomb(turned, config, place);
    if (tool === 'rod') return castRod(turned, command, config, place);
    if (tool === 'net') return swingNet(turned, config);
    if (tool) return startAttack(turned, tool, config);
  }

  // Diagonal movement must not be faster than straight movement.
  const length = Math.max(1, Math.hypot(command.moveX, command.moveY));
  const distance = (config.playerSpeed * stepSeconds) / length;
  const position = moveInPlace(
    player,
    { x: command.moveX * distance, y: command.moveY * distance },
    config.playerSize,
    { tileSize, solid: walkSolid(place, state) },
  );
  const moving = command.moveX !== 0 || command.moveY !== 0;
  const moved = { ...state, player: { ...player, ...position, facing, moving } };
  return pushBlock(moved, command, config, place, stepSeconds);
}

function collectCoins(state: GameState, config: SimulationConfig): StepResult {
  const isReached = (coin: Point): boolean =>
    isWithin(config.coinReach, state, coin) && !isRolling(state, coin);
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

/** Starts the transition as soon as the player has crossed the border to the neighbouring scene. */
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
    // Both scenes are visible while panning, so are the monsters of both.
    monsters: [...state.monsters, ...spawnMonsters(place, scene, [...state.defeated, ...goneMonsters(place, state.deeds)], config)],
    arrows: [],
    shots: [],
    spells: [],
    loot: [],
    thrown: undefined,
    boomerang: undefined,
    hook: undefined,
    fishing: undefined,
    bomb: undefined,
    breaking: [],
    flock: undefined,
    teased: 0,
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
): StepResult {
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
  if (remaining > 0) {
    return { state: { ...state, player, transition: { ...transition, remaining } }, events: [] };
  }

  if (transition.kind === 'reveal') {
    return continueReveal({ ...state, player }, transition, config, findPlace(config, state.place));
  }
  const rest = { ...state, transition: undefined };
  if (transition.kind === 'fall') return transition.into === 'water' ? climbAshore(rest, config) : land(rest, config);
  if (transition.kind !== 'scroll') return { state: { ...rest, player }, events: [] };
  const { x, y, facing } = player;
  return {
    state: {
      ...rest,
      player,
      entry: { place: state.place, position: { x, y }, facing },
      monsters: state.monsters.filter(({ scene }) => scene === state.scene),
    },
    events: [],
  };
}

/** Falling costs little: a room further down is an adventure, the entrance half a heart. */
function land(state: GameState, config: SimulationConfig): StepResult {
  const { spot, health, isDrop } = landing(state, findPlace(config, state.place));
  const isElsewhere = spot.place !== state.place;
  const place = findPlace(config, spot.place);
  const { maxHealth } = state.player;
  const fresh = appearAt(spot, { health, maxHealth }, isElsewhere ? [] : state.defeated, state.deeds, config);
  return {
    state: {
      ...state,
      ...fresh,
      ...(isElsewhere && { lit: [] }),
      player: { ...fresh.player, invulnerable: config.combat.invulnerableSeconds },
      blocks: isElsewhere ? fresh.blocks : resetBlocks(state, place, fresh.scene),
      transition: isDrop
        ? { kind: 'drop', remaining: config.fall.dropSeconds }
        : { kind: 'door', remaining: config.doorSeconds },
    },
    events: [{ type: 'player-landed', from: isDrop ? 'above' : 'hole' }],
  };
}

/** Everything that starts anew at a position. Collected things and solved puzzles are not part of it. */
function appearAt(
  spot: Spot,
  { health, maxHealth }: Pick<PlayerState, 'health' | 'maxHealth'>,
  defeated: readonly number[],
  deeds: readonly string[],
  config: SimulationConfig,
): Pick<
  GameState,
  'place' | 'scene' | 'entry' | 'player' | 'blocks' | 'villagers' | 'hens' | 'teased' | 'flock' | 'monsters' | 'defeated' | 'arrows' | 'shots' | 'spells' | 'frozen' | 'shore' | 'grown' | 'loot' | 'breaking' | 'broken' | 'thrown' | 'boomerang' | 'hook' | 'fishing' | 'swarm' | 'bomb'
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
    villagers: spawnVillagers(place, config),
    hens: spawnHens(place, config),
    teased: 0,
    flock: undefined,
    monsters: spawnMonsters(place, scene, [...defeated, ...goneMonsters(place, deeds)], config),
    defeated,
    arrows: [],
    shots: [],
    spells: [],
    frozen: [],
    shore: undefined,
    grown: [],
    loot: [],
    breaking: [],
    broken: [],
    thrown: undefined,
    boomerang: undefined,
    hook: undefined,
    fishing: undefined,
    swarm: undefined,
    bomb: undefined,
  };
}

function findPlace(config: SimulationConfig, id: string): Place {
  const place = config.places[id];
  if (!place) {
    throw new Error(`The place "${id}" does not exist.`);
  }
  return place;
}

function isHeading({ moveX, moveY }: PlayerCommand, direction: Direction): boolean {
  const { x, y } = DIRECTIONS[direction];
  return moveX * x + moveY * y > 0;
}

/** On diagonal movement the facing stays as long as it still fits. */
function turn(facing: Direction, { moveX, moveY }: PlayerCommand): Direction {
  const horizontal = moveX > 0 ? 'right' : moveX < 0 ? 'left' : undefined;
  const vertical = moveY > 0 ? 'down' : moveY < 0 ? 'up' : undefined;
  if (facing === horizontal || facing === vertical) {
    return facing;
  }
  return horizontal ?? vertical ?? facing;
}
