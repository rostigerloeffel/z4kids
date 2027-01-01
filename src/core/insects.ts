import { collectSpecies, pickSpecies } from './collecting';
import { inFront, overlapsSquare } from './combat';
import { contains, DIRECTIONS, type Area, type Place, type Point } from './place';
import { currentSolid } from './puzzle';
import { nextRandom } from './random';
import type { GameState, Insect, SimulationConfig, StepResult, Swarm } from './state';
import { isDressedAs } from './wardrobe';

/** So many ideas where to go before it takes whatever way there is. */
const ATTEMPTS = 10;

/** Open ground that is connected, so that an insect never ends up where nobody gets to. */
interface Ground {
  readonly tiles: readonly Point[];
  readonly has: (point: Point) => boolean;
}

/** A flight from where the insect is. */
interface Flight {
  readonly to: Point;
  readonly bend: number;
}

/** Starts a swing. What the net touches meanwhile is caught, see `tendNet`. */
export function swingNet(state: GameState, config: SimulationConfig): StepResult {
  const action = { tool: 'net', remaining: config.insects.net.seconds, aim: insectAhead(state, config)?.id } as const;
  return {
    state: { ...state, player: { ...state.player, moving: false, pushing: 0, action } },
    events: [{ type: 'net-swung' }],
  };
}

/**
 * Catches one insect per swing, a miss costs nothing. Whoever was in front of the net when the key was pressed
 * does not get away while it is raised. Otherwise it is the nearest one.
 */
export function tendNet(state: GameState, config: SimulationConfig): StepResult {
  const { swarm } = state;
  const { action, ...player } = state.player;
  if (!swarm || action?.tool !== 'net' || action.species !== undefined) return { state, events: [] };
  const { net } = config.insects;
  const isLifted = net.seconds - action.remaining < net.liftSeconds;
  const caught = isLifted ? undefined : (swarm.insects.find(({ id }) => id === action.aim) ?? insectAhead(state, config));
  if (!caught) return { state, events: [] };
  const insects = swarm.insects.filter((insect) => insect !== caught);
  const { state: next, events } = collectSpecies({ ...state, player, swarm: { ...swarm, insects } }, caught.species, config);
  if (next.talk) return { state: next, events };
  const shown = { tool: 'net', remaining: net.showSeconds, species: caught.species.id } as const;
  return { state: { ...next, player: { ...next.player, action: shown } }, events };
}

/** The nearest insect that a swing would catch right now. */
export function insectAhead(state: GameState, config: SimulationConfig): Insect | undefined {
  const { swarm, scene, player } = state;
  const area = netArea(state, config);
  const [nearest] = (swarm?.insects ?? [])
    .filter((insect) => insect.scene === scene && overlapsSquare(area, insect, config.insects.size))
    .sort((a, b) => distance(a, player) - distance(b, player));
  return nearest;
}

/** Begins at the back of the player, so that nothing right at the feet is missed. */
function netArea({ player }: GameState, { insects: { net }, playerSize }: SimulationConfig): Area {
  const { x, y } = DIRECTIONS[player.facing];
  const back = playerSize / 2;
  return inFront({ x: player.x - x * back, y: player.y - y * back }, player.facing, net.reach + back, net.width);
}

/** Fills a scene with insects as soon as it is entered. */
export function inhabit(state: GameState, config: SimulationConfig, place: Place): GameState {
  const { swarm, scene } = state;
  if (swarm?.scene === scene) return state;
  const isInhabited = (place.insects[scene]?.length ?? 0) > 0;
  if (!isInhabited && !swarm) return state;
  const { count: [fewest, most], tilesPerInsect, arrivalSeconds } = config.insects;
  const ground = groundAround(state.player, state, place);
  const size = isInhabited ? Math.min(most, Math.max(fewest, Math.round(ground.tiles.length / tilesPerInsect))) : 0;
  const left = state.transition?.kind === 'scroll' ? (swarm?.insects ?? []) : [];
  let next: GameState = { ...state, swarm: { scene, size, insects: left, arrival: arrivalSeconds } };
  for (let i = 0; i < size; i++) next = welcome(next, config, place, ground);
  return next;
}

/** Insects flutter from perch to perch and sit there for a while. Whoever comes too close on the move startles them. */
export function moveInsects(state: GameState, config: SimulationConfig, place: Place, stepSeconds: number): GameState {
  const { swarm, scene } = state;
  if (!swarm) return state;
  const here = swarm.insects.filter((insect) => insect.scene === scene);
  let next = withSwarm(state, { ...swarm, insects: here });
  for (const insect of here) {
    const { insect: moved, seed } = live(insect, next, config, place, stepSeconds);
    const insects = (next.swarm?.insects ?? []).map((other) => (other.id === insect.id ? moved : other));
    next = { ...withSwarm(next, { ...swarm, insects }), seed };
  }
  if (here.length >= swarm.size) return next;
  const arrival = swarm.arrival - stepSeconds;
  const insects = next.swarm?.insects ?? [];
  if (arrival > 0) return withSwarm(next, { ...swarm, insects, arrival });
  const waiting = withSwarm(next, { ...swarm, insects, arrival: config.insects.arrivalSeconds });
  return welcome(waiting, config, place, groundAround(state.player, state, place));
}

function withSwarm(state: GameState, swarm: Swarm): GameState {
  return { ...state, swarm };
}

function live(
  insect: Insect,
  state: GameState,
  config: SimulationConfig,
  place: Place,
  stepSeconds: number,
): { readonly insect: Insect; readonly seed: number } {
  const { restSeconds, shyness } = config.insects;
  const { seed } = state;
  const remaining = insect.remaining - stepSeconds;
  const rest = (): { insect: Insect; seed: number } => {
    const dice = createDice(seed);
    return { insect: { ...settled(insect), remaining: dice.between(restSeconds) }, seed: dice.seed() };
  };
  if (insect.phase === 'fly') {
    if (remaining <= 0) return rest();
    const { from, to, bend, seconds } = insect;
    return { insect: { ...insect, ...onCurve(from, to, bend, 1 - remaining / seconds), remaining }, seed };
  }
  const { distance: shy, hesitateSeconds } = shyness[insect.species.rarity];
  const isDisturbed = state.player.moving && distance(insect, state.player) < shy * (isDressedAs(state, 'ranger') ? config.costumes.alertness : 1);
  if (insect.phase === 'startled') {
    if (!isDisturbed) return rest();
    return remaining > 0 ? { insect: { ...insect, remaining }, seed } : (takeOff(insect, true, state, config, place) ?? rest());
  }
  if (isDisturbed) return { insect: { ...insect, phase: 'startled', remaining: hesitateSeconds }, seed };
  return remaining > 0 ? { insect: { ...insect, remaining }, seed } : (takeOff(insect, false, state, config, place) ?? rest());
}

/** Away from the player when fleeing, maybe closer when they stand still. */
function takeOff(
  insect: Insect,
  isFleeing: boolean,
  state: GameState,
  config: SimulationConfig,
  place: Place,
): { readonly insect: Insect; readonly seed: number } | undefined {
  const { flight, bend: bends, speed, fleeSpeed, perchChance, curiosity } = config.insects;
  const { player } = state;
  const from = { x: insect.x, y: insect.y };
  const ground = groundAround(from, state, place);
  const dice = createDice(state.seed);
  const isCurious = !isFleeing && !player.moving && dice.roll() < curiosity;
  const perches = perchesOf(state, place).filter((perch) => {
    const length = distance(from, perch);
    return length >= flight[0] && length <= flight[1];
  });
  const isOpen = ({ to, bend }: Flight): boolean =>
    isVacant(to, insect.id, state, place) &&
    distance(to, player) > (isFleeing ? distance(from, player) : config.playerSize) &&
    isClear(from, to, bend, ground, place);
  const ways = Array.from({ length: ATTEMPTS }, (): Flight => {
    const perch = dice.roll() < perchChance ? dice.pick(perches) : undefined;
    const [angle, length] = [dice.roll() * 2 * Math.PI, dice.between(flight)];
    const to = perch ?? { x: from.x + Math.cos(angle) * length, y: from.y + Math.sin(angle) * length };
    return { to, bend: (dice.roll() < 0.5 ? -1 : 1) * dice.between(bends) * distance(from, to) };
  }).filter(isOpen);
  const toPlayer = (way: Flight): number => distance(way.to, player);
  if (isFleeing) ways.sort((a, b) => toPlayer(b) - toPlayer(a));
  else if (isCurious) ways.sort((a, b) => toPlayer(a) - toPlayer(b));
  // In a narrow corner a hop has to do.
  const way = ways[0] ?? findFlight(from, flight, ground, config, isOpen) ?? findFlight(from, [place.tileSize, flight[0]], ground, config, isOpen);
  if (!way) return undefined;
  const seconds = distance(from, way.to) / (isFleeing ? fleeSpeed : speed);
  const facing = way.to.x < from.x ? 'left' : 'right';
  return { insect: { ...settled(insect), ...way, phase: 'fly', from, facing, seconds, remaining: seconds }, seed: dice.seed() };
}

/** Any open flight to the middle of a tile within this range of lengths, a short one first. */
function findFlight(
  from: Point,
  [shortest, longest]: readonly [number, number],
  { tiles }: Ground,
  { insects: { bend } }: SimulationConfig,
  isOpen: (flight: Flight) => boolean,
): Flight | undefined {
  return tiles
    .map((to) => ({ to, length: distance(from, to) }))
    .filter(({ length }) => length >= shortest && length <= longest)
    .sort((a, b) => a.length - b.length)
    .flatMap(({ to, length }) => [-1, 1].map((side) => ({ to, bend: side * bend[0] * length })))
    .find(isOpen);
}

/** One more insect, where possible far enough from the player that it does not pop up in front of them. */
function welcome(state: GameState, config: SimulationConfig, place: Place, ground: Ground): GameState {
  const { swarm, scene, player, nextId } = state;
  const { perchChance, arrivalDistance, restSeconds, flight } = config.insects;
  const { species, seed } = pickSpecies(state, place.insects[scene] ?? [], config.collecting);
  if (!swarm || !species) return state;
  const dice = createDice(seed);
  const perches = perchesOf(state, place).filter(ground.has);
  // Not in rank and file, but still on its tile.
  const jitter = (): number => (dice.roll() - 0.5) * 0.6 * place.tileSize;
  const spots = Array.from({ length: ATTEMPTS }, () => {
    const perch = dice.roll() < perchChance ? dice.pick(perches) : undefined;
    const tile = dice.pick(ground.tiles);
    return perch ?? (tile && { x: tile.x + jitter(), y: tile.y + jitter() });
  })
    .filter((spot) => spot !== undefined)
    .filter((spot) => isVacant(spot, nextId, state, place));
  // Nobody starts in a corner that is too narrow for a flight.
  const isRoomy = (from: Point): boolean =>
    findFlight(from, flight, ground, config, ({ to, bend }) => isClear(from, to, bend, ground, place)) !== undefined;
  const farthest = [...spots].sort((a, b) => distance(b, player) - distance(a, player));
  const spot =
    spots.find((other) => distance(other, player) >= arrivalDistance && isRoomy(other)) ?? farthest.find(isRoomy) ?? farthest[0];
  if (!spot) return { ...state, seed: dice.seed() };
  const insect: Insect = {
    id: nextId,
    species,
    scene,
    x: spot.x,
    y: spot.y,
    facing: dice.roll() < 0.5 ? 'left' : 'right',
    phase: 'rest',
    // Not everybody sets off at once.
    remaining: restSeconds[1] * dice.roll(),
  };
  return { ...state, nextId: nextId + 1, seed: dice.seed(), swarm: { ...swarm, insects: [...swarm.insects, insect] } };
}

function settled({ id, species, scene, facing, remaining, ...insect }: Insect): Insect {
  const { x, y } = insect.phase === 'fly' ? insect.to : insect;
  return { id, species, scene, facing, remaining, x, y, phase: 'rest' };
}

/** Bushes and grass until they are cut, and whatever else the map offers. */
function perchesOf({ broken }: GameState, { perches, breakables }: Place): Point[] {
  const plants = breakables.filter(({ kind }, index) => (kind === 'bush' || kind === 'grass') && !broken.includes(index));
  return [...perches, ...plants.map(({ position }) => position)];
}

/** Two insects never share a spot. */
function isVacant(spot: Point, id: number, { swarm, scene }: GameState, { tileSize }: Place): boolean {
  return (swarm?.insects ?? []).every(
    (other) => other.id === id || other.scene !== scene || distance(other.phase === 'fly' ? other.to : other, spot) >= tileSize,
  );
}

/** Never in a straight line: an arc to one side. `share` runs from 0 to 1. */
function onCurve(from: Point, to: Point, bend: number, share: number): Point {
  const [dx, dy] = [to.x - from.x, to.y - from.y];
  const side = (bend * Math.sin(Math.PI * share)) / (Math.hypot(dx, dy) || 1);
  return { x: from.x + dx * share - dy * side, y: from.y + dy * share + dx * side };
}

function isClear(from: Point, to: Point, bend: number, ground: Ground, { tileSize }: Place): boolean {
  const samples = Math.ceil((16 * distance(from, to)) / tileSize);
  // A little room on all sides, otherwise it would cut a corner between two samples.
  const room = tileSize / 16;
  return Array.from({ length: samples }, (_, index) => onCurve(from, to, bend, (index + 1) / samples)).every(({ x, y }) =>
    [-room, room].every((side) => ground.has({ x: x + side, y }) && ground.has({ x, y: y + side })),
  );
}

/**
 * Everything one can walk to from here without leaving the scene. Bushes do not count as a barrier, they
 * can be cut. Water, the border of the scene, doors and cracked floor are no place for insects.
 */
function groundAround(from: Point, state: GameState, place: Place): Ground {
  const { tileSize, water, breakables, cracks, doors } = place;
  const area = place.scenes[state.scene];
  const bushes = breakables.flatMap(({ kind }, index) => (kind === 'bush' ? [index] : []));
  const solid = currentSolid(place, { ...state, broken: [...state.broken, ...bushes] });
  const tileOf = ({ x, y }: Point): readonly [number, number] => [Math.floor(x / tileSize), Math.floor(y / tileSize)];
  const keyOf = (column: number, row: number): string => `${String(column)},${String(row)}`;
  const start = tileOf(from);
  const open: (readonly [number, number])[] = [start];
  const reached = new Map([[keyOf(...start), start]]);
  for (let tile = open.pop(); tile; tile = open.pop()) {
    const [column, row] = tile;
    for (const near of [[column + 1, row], [column - 1, row], [column, row + 1], [column, row - 1]] as const) {
      const [c, r] = near;
      const isInside = area !== undefined && contains(area, { x: (c + 0.5) * tileSize, y: (r + 0.5) * tileSize });
      if (!isInside || solid[r]?.[c] !== false || water[r]?.[c] === true || reached.has(keyOf(c, r))) continue;
      reached.set(keyOf(c, r), near);
      open.push(near);
    }
  }
  const cracked = new Set(cracks.map((crack) => keyOf(...tileOf(crack))));
  const isGood = ([column, row]: readonly [number, number]): boolean => {
    const { x, y } = { x: (column + 0.5) * tileSize, y: (row + 0.5) * tileSize };
    return (
      area !== undefined &&
      contains({ x: area.x + tileSize, y: area.y + tileSize, width: area.width - 2 * tileSize, height: area.height - 2 * tileSize }, { x, y }) &&
      solid[row]?.[column] === false &&
      water[row]?.[column] !== true &&
      !cracked.has(keyOf(column, row)) &&
      !doors.some(({ trigger }) => contains(trigger, { x, y }))
    );
  };
  const good = new Map([...reached].filter(([, tile]) => isGood(tile)));
  return {
    tiles: [...good.values()].map(([column, row]) => ({ x: (column + 0.5) * tileSize, y: (row + 0.5) * tileSize })),
    has: (point) => good.has(keyOf(...tileOf(point))),
  };
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

interface Dice {
  readonly roll: () => number;
  readonly between: (range: readonly [number, number]) => number;
  readonly pick: <T>(items: readonly T[]) => T | undefined;
  /** For whoever rolls next. */
  readonly seed: () => number;
}

function createDice(start: number): Dice {
  let seed = start;
  const roll = (): number => {
    const next = nextRandom(seed);
    ({ seed } = next);
    return next.value;
  };
  return {
    roll,
    between: ([least, most]) => least + roll() * (most - least),
    pick: (items) => items[Math.floor(roll() * items.length)],
    seed: () => seed,
  };
}
