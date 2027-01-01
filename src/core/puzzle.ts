import { villagerTiles } from './villager-tiles';
import { standingObstacles } from './breakables';
import { own } from './gear';
import { shownTiles } from './lantern';
import { clearedTiles } from './obstacles';
import {
  chestTiles,
  contains,
  DIRECTIONS,
  isSameTile,
  moveInPlace,
  sceneAt,
  touches,
  type Area,
  type Direction,
  type Gate,
  type Place,
  type Point,
  type Treasure,
} from './place';
import { addPiece } from './wardrobe';
import type { GameEvent, GameState, PlayerCommand, SimulationConfig, StepResult, Transition } from './state';

type Grid = Place['solid'];

/** Distance of the blocks from the edge of the scene in tiles. */
const BLOCK_MARGIN = 2;

export function isSwitchOn(place: Place, state: GameState, index: number): boolean {
  const target = place.switches[index];
  if (!target) return false;
  if (target.kind !== 'plate') return state.pulled[state.place]?.includes(index) ?? false;
  return [state.player, ...state.blocks, ...state.grown].some((point) =>
    isSameTile(point, target.position, place.tileSize),
  );
}

/** The gate opens only when the picture has arrived, otherwise nobody would see it. */
function isAwaited({ transition }: GameState, index: number): boolean {
  return transition?.kind === 'reveal' && transition.phase === 'there' && transition.gate === index;
}

export function isGateOpen(place: Place, state: GameState, index: number): boolean {
  if (state.unlocked[state.place]?.includes(index)) return true;
  if (isAwaited(state, index)) return false;
  const opens = place.gates[index]?.opens;
  if (opens?.by === 'deed') {
    return state.deeds.includes(opens.deed) && !(opens.until !== undefined && state.deeds.includes(opens.until));
  }
  return opens?.by === 'switches' && opens.switches.every((id) => isSwitchOn(place, state, id));
}

/** A puzzle only counts as solved without the player on the plate. Then the gate stays open forever. */
function isSolved(place: Place, state: GameState, switches: readonly number[]): boolean {
  const away = { ...state, player: { ...state.player, x: -1, y: -1 } };
  return switches.every((id) => isSwitchOn(place, away, id));
}

/** A moved block is back at its place on the next visit, unless it lies on a plate. */
export function resetBlocks(state: GameState, place: Place, scene: number): readonly Point[] {
  return state.blocks.map((block, index) => {
    const home = place.blocks[index];
    const isOnPlate = place.switches.some(
      ({ kind, position }) => kind === 'plate' && isSameTile(block, position, place.tileSize),
    );
    return home && !isOnPlate && sceneAt(place, home) === scene ? home : block;
  });
}

/** Blocks stay away from the edge so that they do not block a passage. */
function isNearBorder(place: Place, from: Point, target: Point): boolean {
  const area = place.scenes[sceneAt(place, from)];
  const margin = BLOCK_MARGIN * place.tileSize;
  return (
    !area ||
    target.x < area.x + margin ||
    target.y < area.y + margin ||
    target.x > area.x + area.width - margin ||
    target.y > area.y + area.height - margin
  );
}

/** Whatever flies passes over water, chasms and other low things. */
export function isBlockedInAir(state: GameState, place: Place, { x, y }: Point): boolean {
  const [column, row] = [Math.floor(x / place.tileSize), Math.floor(y / place.tileSize)];
  return (currentSolid(place, state)[row]?.[column] ?? true) && !(place.low[row]?.[column] ?? false);
}

/** Obstacles of the map including blocks and closed gates. Frozen water carries the player. */
export function currentSolid(place: Place, state: GameState): Grid {
  const gates = place.gates.filter((_, index) => !isGateOpen(place, state, index));
  const solid = withTiles(place.solid, place.tileSize, [...state.frozen, ...clearedTiles(place, state), ...shownTiles(place, state)], false);
  return withObstacles({ ...place, solid }, [
    ...gates.flatMap(({ tiles }) => tiles),
    ...state.blocks,
    ...standingObstacles(place, state),
    ...villagerTiles(place, state),
  ]);
}

/** Like `currentSolid`, but gates always count as closed: monsters stay where they belong. */
export function monsterSolid(place: Place, state: GameState): Grid {
  const holes = state.breaking.flatMap(({ index }) => place.cracks[index] ?? []);
  return withObstacles(place, [
    ...place.gates.flatMap(({ tiles }) => tiles),
    ...state.blocks,
    ...standingObstacles(place, state),
    ...villagerTiles(place, state),
    ...holes,
  ]);
}

/** Like `currentSolid`, but the player can walk over the edge of a chasm. */
export function walkSolid(place: Place, state: GameState): Grid {
  const solid = currentSolid(place, state);
  return place.pits.length === 0 ? solid : withTiles(solid, place.tileSize, place.pits, false);
}

function withObstacles({ solid, tileSize }: Place, obstacles: readonly Point[]): Grid {
  return withTiles(solid, tileSize, obstacles, true);
}

function withTiles(solid: Grid, tileSize: number, tiles: readonly Point[], value: boolean): Grid {
  if (tiles.length === 0) return solid;
  const rows = new Map<number, boolean[]>();
  for (const { x, y } of tiles) {
    const row = Math.floor(y / tileSize);
    const line = rows.get(row) ?? [...(solid[row] ?? [])];
    line[Math.floor(x / tileSize)] = value;
    rows.set(row, line);
  }
  return solid.map((line, row) => rows.get(row) ?? line);
}

/** Pushes a block by one tile when the player walks straight against it long enough. */
export function pushBlock(
  state: GameState,
  command: PlayerCommand,
  config: SimulationConfig,
  place: Place,
  stepSeconds: number,
): StepResult {
  const { player, blocks } = state;
  const settle = (): StepResult => ({
    state: player.pushing === 0 ? state : { ...state, player: { ...player, pushing: 0 } },
    events: [],
  });

  const isStraight = (command.moveX === 0) !== (command.moveY === 0);
  if (!isStraight || blocks.length === 0) return settle();

  const { tileSize } = place;
  const direction = DIRECTIONS[player.facing];
  const reach = config.playerSize / 2 + 1;
  const ahead = { x: player.x + direction.x * reach, y: player.y + direction.y * reach };
  const index = blocks.findIndex((block) => isSameTile(block, ahead, tileSize));
  const block = blocks[index];
  if (!block) return settle();

  const pushing = player.pushing + stepSeconds;
  if (pushing < config.puzzle.pushSeconds) {
    return { state: { ...state, player: { ...player, pushing } }, events: [] };
  }

  const target = { x: block.x + direction.x * tileSize, y: block.y + direction.y * tileSize };
  const isBlocked =
    isNearBorder(place, block, target) ||
    // Blocks never slide onto the ice.
    (currentSolid(place, { ...state, frozen: [] })[Math.floor(target.y / tileSize)]?.[Math.floor(target.x / tileSize)] ??
      true) ||
    state.monsters.some((monster) => touches(monster, tileSize, target, tileSize));
  if (isBlocked) return settle();
  return {
    state: {
      ...state,
      player: { ...player, pushing: 0 },
      blocks: blocks.map((other, i) => (i === index ? target : other)),
    },
    events: [{ type: 'block-pushed', at: target }],
  };
}

/** Pulls all levers whose tile touches the area. */
export function pullLevers(state: GameState, hit: Area, place: Place): StepResult {
  const levers = turnOn('lever', state, hit, place);
  const vanes = turnOn('vane', levers.state, hit, place);
  return { state: vanes.state, events: [...levers.events, ...vanes.events] };
}

/** A weathercock that has done its work still spins for fun. */
export function spinVanes(state: GameState, hit: Area, place: Place): GameEvent[] {
  const half = place.tileSize / 2;
  const reach = { x: hit.x - half, y: hit.y - half, width: hit.width + place.tileSize, height: hit.height + place.tileSize };
  return place.switches.flatMap(({ kind, position }, index) =>
    kind === 'vane' && isSwitchOn(place, state, index) && contains(reach, position) ? [{ type: 'vane-turned', at: position }] : [],
  );
}

/** Like `pullLevers`, but only fire can do it. */
export function lightTorches(state: GameState, hit: Area, place: Place): StepResult {
  const torches = turnOn('torch', state, hit, place);
  const hearths = turnOn('hearth', torches.state, hit, place);
  return { state: hearths.state, events: [...torches.events, ...hearths.events] };
}

/** What makes a switch show that it is on. */
const TURNED = { lever: 'lever-pulled', vane: 'vane-turned', torch: 'torch-lit', hearth: 'torch-lit', crystal: 'crystal-lit' } as const;

export function turnOn(
  wanted: keyof typeof TURNED,
  state: GameState,
  hit: Area,
  place: Place,
): StepResult {
  const half = place.tileSize / 2;
  const pulled = place.switches.flatMap(({ kind, position }, index) =>
    kind === wanted &&
    !isSwitchOn(place, state, index) &&
    hit.x < position.x + half &&
    hit.x + hit.width > position.x - half &&
    hit.y < position.y + half &&
    hit.y + hit.height > position.y - half
      ? [{ index, position }]
      : [],
  );
  if (pulled.length === 0) return { state, events: [] };

  const indices = pulled.map(({ index }) => index);
  return {
    state: {
      ...state,
      pulled: { ...state.pulled, [state.place]: [...(state.pulled[state.place] ?? []), ...indices] },
    },
    events: pulled.map(({ position }) => ({ type: TURNED[wanted], at: position })),
  };
}

/** Has the scene of the gate been cleared? */
function isCleared(place: Place, state: GameState, { tiles }: Gate): boolean {
  return sceneAt(place, middle(tiles)) === state.scene && state.monsters.length === 0;
}

/** Is the gate about to open for good? A gate that somebody on a plate already holds open is no news. */
function isOpening(place: Place, before: GameState, state: GameState, gate: Gate, index: number): boolean {
  if (state.unlocked[state.place]?.includes(index)) return false;
  const { opens } = gate;
  if (opens.by === 'monsters') return isCleared(place, state, gate);
  return opens.by === 'switches' && isSolved(place, state, opens.switches) && !isGateOpen(place, before, index);
}

/**
 * Shows a gate that opens because a puzzle is solved or the scene is cleared, unless it is in the picture
 * anyway. A lever, torch or crystal shows its gate even if others are still missing.
 */
export function showGate(
  before: GameState,
  state: GameState,
  view: Area | undefined,
  { puzzle }: SimulationConfig,
  place: Place,
): GameState {
  const known = before.pulled[state.place] ?? [];
  const turned = (state.pulled[state.place] ?? []).filter((id) => !known.includes(id));
  const isTurned = ({ opens }: Gate): boolean => opens.by === 'switches' && opens.switches.some((id) => turned.includes(id));
  const index = place.gates.findIndex(
    (gate, id) =>
      (isTurned(gate) || isOpening(place, before, state, gate, id)) &&
      !(view && gate.tiles.some((tile) => isInside(view, tile, place.tileSize))),
  );
  const tiles = place.gates[index]?.tiles;
  if (!tiles) return state;
  const at = middle(tiles);
  const [shortest, longest] = puzzle.panSeconds;
  const way = Math.hypot(at.x - state.player.x, at.y - state.player.y) / puzzle.panSpeed;
  const panSeconds = Math.min(Math.max(way, shortest), longest);
  return { ...state, transition: { kind: 'reveal', phase: 'there', gate: index, at, panSeconds, remaining: panSeconds } };
}

/** The picture has arrived at the gate, has seen enough of it or is back at the player. */
export function continueReveal(
  state: GameState,
  reveal: Extract<Transition, { kind: 'reveal' }>,
  config: SimulationConfig,
  place: Place,
): StepResult {
  switch (reveal.phase) {
    case 'there': {
      const transition = { ...reveal, phase: 'hold', remaining: config.puzzle.holdSeconds } as const;
      return unlockGates({ ...state, transition }, config, place);
    }
    case 'hold':
      return { state: { ...state, transition: { ...reveal, phase: 'back', remaining: reveal.panSeconds } }, events: [] };
    case 'back':
      return { state: { ...state, transition: undefined }, events: [] };
  }
}

/** Keeps solved gates open. Opens doors in front of a player with a key, and gates of cleared scenes. */
export function unlockGates(state: GameState, config: SimulationConfig, place: Place): StepResult {
  let keys = state.keys[state.place] ?? 0;
  const { player } = state;
  const direction = DIRECTIONS[player.facing];
  const ahead = { x: player.x + direction.x * 4, y: player.y + direction.y * 4 };

  interface Opened {
    readonly index: number;
    readonly at: Point;
    readonly by: Gate['opens']['by'];
  }
  const opened = place.gates.flatMap((gate, index): Opened[] => {
    const { tiles, opens } = gate;
    // The story opens and closes its gates itself.
    if (opens.by === 'deed' || state.unlocked[state.place]?.includes(index) || isAwaited(state, index)) return [];
    const at = middle(tiles);
    if (opens.by === 'switches') {
      return isSolved(place, state, opens.switches) ? [{ index, at, by: opens.by }] : [];
    }
    if (opens.by === 'monsters') {
      return isCleared(place, state, gate) ? [{ index, at, by: opens.by }] : [];
    }
    const isAtDoor = tiles.some((tile) => touches(ahead, config.playerSize, tile, place.tileSize));
    if (keys === 0 || !player.moving || !isAtDoor) return [];
    keys -= 1;
    return [{ index, at, by: opens.by }];
  });
  if (opened.length === 0) return { state, events: [] };
  return {
    state: {
      ...state,
      keys: { ...state.keys, [state.place]: keys },
      unlocked: {
        ...state.unlocked,
        [state.place]: [...(state.unlocked[state.place] ?? []), ...opened.map(({ index }) => index)],
      },
    },
    events: opened.map(({ at, by }) => ({ type: 'gate-opened', at, by })),
  };
}

/** A touched chest opens and gives its content at once. */
export function openChests(state: GameState, config: SimulationConfig, place: Place): StepResult {
  const events: GameEvent[] = [];
  let next = state;
  place.chests.forEach((chest, index) => {
    const { content } = chest;
    const opened = next.opened[next.place] ?? [];
    const tiles = chestTiles(chest, place.tileSize);
    const isReached = tiles.some((tile) => touches(next.player, config.playerSize + 4, tile, place.tileSize));
    if (opened.includes(index) || !isReached) return;
    next = receive({ ...next, opened: { ...next.opened, [next.place]: [...opened, index] } }, content);
    events.push({ type: 'chest-opened', at: middle(tiles), content });
  });
  return { state: next, events };
}

/** Credits a reward to the player. */
export function receive(state: GameState, content: Treasure): GameState {
  switch (content.kind) {
    case 'coins':
      return { ...state, score: state.score + content.amount };
    case 'key':
      return {
        ...state,
        keys: { ...state.keys, [state.place]: (state.keys[state.place] ?? 0) + 1 },
      };
    case 'heart':
      return { ...state, player: { ...state.player, health: state.player.maxHealth } };
    case 'container': {
      const maxHealth = state.player.maxHealth + 2;
      return { ...state, containers: state.containers + 1, player: { ...state.player, maxHealth, health: maxHealth } };
    }
    case 'costume':
      return { ...state, wardrobe: addPiece(state.wardrobe, content.piece) };
    case 'gear':
      return { ...state, gear: own(state.gear, content.gear) };
  }
}

/** Moves something within the scene without leaving it. */
export function moveInScene(
  from: Point,
  delta: Point,
  size: number,
  place: Place,
  solid: Grid,
  scene: number,
): Point {
  const moved = moveInPlace(from, delta, size, { tileSize: place.tileSize, solid });
  const area = place.scenes[scene];
  if (!area) return moved;
  const half = size / 2;
  return {
    x: Math.min(Math.max(moved.x, area.x + half), area.x + area.width - half),
    y: Math.min(Math.max(moved.y, area.y + half), area.y + area.height - half),
  };
}

export function towards(direction: Point): Direction {
  if (Math.abs(direction.x) > Math.abs(direction.y)) return direction.x > 0 ? 'right' : 'left';
  return direction.y < 0 ? 'up' : 'down';
}

/** Is the whole tile within the area? */
function isInside(area: Area, { x, y }: Point, tileSize: number): boolean {
  const half = tileSize / 2;
  return (
    x - half >= area.x && x + half <= area.x + area.width && y - half >= area.y && y + half <= area.y + area.height
  );
}

function middle(points: readonly Point[]): Point {
  return {
    x: points.reduce((sum, { x }) => sum + x, 0) / points.length,
    y: points.reduce((sum, { y }) => sum + y, 0) / points.length,
  };
}
