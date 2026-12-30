import { contains, moveInPlace, sceneAt, type Direction, type Place, type Point, type Spot } from './place';

/** Startwerte einer Simulation. Kommen aus `content/`, nie aus dem Kern selbst. */
export interface SimulationConfig {
  readonly places: Readonly<Partial<Record<string, Place>>>;
  readonly start: Spot;
  readonly playerSize: number;
  /** Einheiten pro Sekunde. */
  readonly playerSpeed: number;
  /** Abstand zwischen Figur und Münze, ab dem sie eingesammelt ist. */
  readonly coinReach: number;
  /** Dauer, in der das Bild zur Nachbarszene weiterrückt. */
  readonly scrollSeconds: number;
  /** Strecke, die die Figur dabei von selbst in die neue Szene läuft. */
  readonly scrollDistance: number;
  /** Pause nach einer Tür, bis die Figur wieder läuft. */
  readonly doorSeconds: number;
}

/** Absicht des Spielers für einen Schritt. Jede Achse liegt zwischen -1 und 1. */
export interface PlayerCommand {
  readonly moveX: number;
  readonly moveY: number;
}

export interface PlayerState extends Point {
  readonly facing: Direction;
  readonly moving: boolean;
}

/** Solange ein Übergang läuft, wirken keine Eingaben. */
export type Transition =
  | {
      readonly kind: 'scroll';
      readonly fromScene: number;
      readonly direction: Point;
      readonly remaining: number;
    }
  | { readonly kind: 'door'; readonly remaining: number };

export interface GameState {
  readonly place: string;
  /** Nummer der sichtbaren Szene in `places[place].scenes`. */
  readonly scene: number;
  readonly player: PlayerState;
  readonly transition?: Transition;
  /** Münzen, die noch liegen, je Ort. */
  readonly coins: Readonly<Partial<Record<string, readonly Point[]>>>;
}

/** Einmalige Vorkommnisse, auf die die Darstellung reagieren kann. */
export type GameEvent =
  | { readonly type: 'coin-collected'; readonly at: Point }
  | { readonly type: 'door-used' };

export interface StepResult {
  readonly state: GameState;
  readonly events: readonly GameEvent[];
}

export function createInitialState(config: SimulationConfig): GameState {
  return {
    ...appearAt(config.start, config),
    coins: Object.fromEntries(
      Object.entries(config.places).map(([id, place]) => [id, place?.coins ?? []]),
    ),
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
  const facing = turn(state.player.facing, command);

  const door = place.doors.find(
    ({ trigger, direction }) =>
      contains(trigger, state.player) && isHeading(command, direction),
  );
  if (door) {
    return {
      state: {
        ...appearAt(door.target, config),
        coins: state.coins,
        transition: { kind: 'door', remaining: config.doorSeconds },
      },
      events: [{ type: 'door-used' }],
    };
  }

  // Diagonale Bewegung darf nicht schneller sein als gerade.
  const length = Math.max(1, Math.hypot(command.moveX, command.moveY));
  const distance = (config.playerSpeed * stepSeconds) / length;
  const position = moveInPlace(
    state.player,
    { x: command.moveX * distance, y: command.moveY * distance },
    config.playerSize,
    place,
  );

  const isReached = (coin: Point): boolean =>
    Math.hypot(coin.x - position.x, coin.y - position.y) <= config.coinReach;
  const coins = state.coins[state.place] ?? [];
  const collected = coins.filter(isReached);

  const moved: GameState = {
    ...state,
    player: { ...position, facing, moving: command.moveX !== 0 || command.moveY !== 0 },
    coins:
      collected.length > 0
        ? { ...state.coins, [state.place]: coins.filter((coin) => !isReached(coin)) }
        : state.coins,
  };
  return {
    state: enterScene(moved, place, config),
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
    const distance =
      (config.scrollDistance * Math.min(stepSeconds, transition.remaining)) / config.scrollSeconds;
    const position = moveInPlace(
      player,
      { x: transition.direction.x * distance, y: transition.direction.y * distance },
      config.playerSize,
      findPlace(config, state.place),
    );
    player = { ...player, ...position, moving: true };
  }
  const { place, scene, coins } = state;
  return remaining > 0
    ? { ...state, player, transition: { ...transition, remaining } }
    : { place, scene, coins, player };
}

function appearAt(spot: Spot, config: SimulationConfig): Omit<GameState, 'coins'> {
  return {
    place: spot.place,
    scene: sceneAt(findPlace(config, spot.place), spot.position),
    player: { ...spot.position, facing: spot.facing, moving: false },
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
  switch (direction) {
    case 'up':
      return moveY < 0;
    case 'down':
      return moveY > 0;
    case 'left':
      return moveX < 0;
    case 'right':
      return moveX > 0;
  }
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
