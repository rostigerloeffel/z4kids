import {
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
import type { GameEvent, GameState, PlayerCommand, SimulationConfig, StepResult } from './state';

type Grid = Place['solid'];

/** Abstand der Blöcke vom Rand der Szene in Kacheln. */
const BLOCK_MARGIN = 2;

export function isSwitchOn(place: Place, state: GameState, index: number): boolean {
  const target = place.switches[index];
  if (!target) return false;
  if (target.kind === 'lever') return state.pulled[state.place]?.includes(index) ?? false;
  return [state.player, ...state.blocks].some((point) =>
    isSameTile(point, target.position, place.tileSize),
  );
}

export function isGateOpen(place: Place, state: GameState, index: number): boolean {
  if (state.unlocked[state.place]?.includes(index)) return true;
  const opens = place.gates[index]?.opens;
  return opens?.by === 'switches' && opens.switches.every((id) => isSwitchOn(place, state, id));
}

/** Gelöst ist ein Rätsel erst ohne die Figur auf der Platte. Dann bleibt das Tor für immer offen. */
function isSolved(place: Place, state: GameState, switches: readonly number[]): boolean {
  const away = { ...state, player: { ...state.player, x: -1, y: -1 } };
  return switches.every((id) => isSwitchOn(place, away, id));
}

/** Ein verschobener Block steht beim nächsten Betreten wieder an seinem Platz, außer auf einer Platte. */
export function resetBlocks(state: GameState, place: Place, scene: number): readonly Point[] {
  return state.blocks.map((block, index) => {
    const home = place.blocks[index];
    const isOnPlate = place.switches.some(
      ({ kind, position }) => kind === 'plate' && isSameTile(block, position, place.tileSize),
    );
    return home && !isOnPlate && sceneAt(place, home) === scene ? home : block;
  });
}

/** Blöcke bleiben vom Rand weg, damit sie keinen Durchgang versperren. */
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

/** Hindernisse der Karte samt Blöcken und geschlossenen Toren. */
export function currentSolid(place: Place, state: GameState): Grid {
  const gates = place.gates.filter((_, index) => !isGateOpen(place, state, index));
  return withObstacles(place, [...gates.flatMap(({ tiles }) => tiles), ...state.blocks]);
}

/** Wie `currentSolid`, aber Tore gelten immer als zu: Monster bleiben, wo sie hingehören. */
export function monsterSolid(place: Place, state: GameState): Grid {
  return withObstacles(place, [...place.gates.flatMap(({ tiles }) => tiles), ...state.blocks]);
}

function withObstacles({ solid, tileSize }: Place, obstacles: readonly Point[]): Grid {
  if (obstacles.length === 0) return solid;
  const rows = new Map<number, boolean[]>();
  for (const { x, y } of obstacles) {
    const row = Math.floor(y / tileSize);
    const line = rows.get(row) ?? [...(solid[row] ?? [])];
    line[Math.floor(x / tileSize)] = true;
    rows.set(row, line);
  }
  return solid.map((line, row) => rows.get(row) ?? line);
}

/** Schiebt einen Block um eine Kachel, wenn die Figur lange genug gerade dagegen läuft. */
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
    (currentSolid(place, state)[Math.floor(target.y / tileSize)]?.[Math.floor(target.x / tileSize)] ??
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

/** Legt alle Hebel um, deren Kachel die Fläche berührt, und zeigt danach das Tor. */
export function pullLevers(
  state: GameState,
  hit: Area,
  config: SimulationConfig,
  place: Place,
): StepResult {
  const half = place.tileSize / 2;
  const pulled = place.switches.flatMap(({ kind, position }, index) =>
    kind === 'lever' &&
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
  const gate = place.gates.find(
    ({ opens }) => opens.by === 'switches' && opens.switches.some((id) => indices.includes(id)),
  );
  const at = gate && middle(gate.tiles);
  return {
    state: {
      ...state,
      pulled: { ...state.pulled, [state.place]: [...(state.pulled[state.place] ?? []), ...indices] },
      ...(at && { transition: { kind: 'reveal', at, remaining: config.puzzle.revealSeconds } }),
    },
    events: pulled.map(({ position }) => ({ type: 'lever-pulled', at: position })),
  };
}

/** Hält gelöste Tore offen. Öffnet Türen, vor denen die Figur mit Schlüssel steht, und Tore geräumter Szenen. */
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
  const opened = place.gates.flatMap(({ tiles, opens }, index): Opened[] => {
    if (state.unlocked[state.place]?.includes(index)) return [];
    const at = middle(tiles);
    if (opens.by === 'switches') {
      return isSolved(place, state, opens.switches) ? [{ index, at, by: opens.by }] : [];
    }
    if (opens.by === 'monsters') {
      const isCleared = sceneAt(place, at) === state.scene && state.monsters.length === 0;
      return isCleared ? [{ index, at, by: opens.by }] : [];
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

/** Eine berührte Truhe öffnet sich und gibt ihren Inhalt sofort her. */
export function openChests(state: GameState, config: SimulationConfig, place: Place): StepResult {
  const events: GameEvent[] = [];
  let next = state;
  place.chests.forEach(({ position, content }, index) => {
    const opened = next.opened[next.place] ?? [];
    if (
      opened.includes(index) ||
      !touches(next.player, config.playerSize + 4, position, place.tileSize)
    ) {
      return;
    }
    next = receive({ ...next, opened: { ...next.opened, [next.place]: [...opened, index] } }, content);
    events.push({ type: 'chest-opened', at: position, content });
  });
  return { state: next, events };
}

/** Schreibt der Figur eine Belohnung gut. */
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
  }
}

/** Bewegt etwas in der Szene, ohne dass es sie verlässt. */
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

function middle(points: readonly Point[]): Point {
  return {
    x: points.reduce((sum, { x }) => sum + x, 0) / points.length,
    y: points.reduce((sum, { y }) => sum + y, 0) / points.length,
  };
}
