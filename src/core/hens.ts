import { contains, moveInPlace, sceneAt, touches, type Area, type Place, type Point } from './place';
import { monsterSolid } from './puzzle';
import { nextRandom } from './random';
import type { Bird, Flock, GameEvent, GameState, HenState, SimulationConfig, StepResult } from './state';

/** Hens of a place at home, in the order of `Place.hens`. */
export function spawnHens({ hens }: Place, { hens: { restSeconds } }: SimulationConfig): HenState[] {
  return hens.map(({ x, y }, index) => ({
    x,
    y,
    facing: index % 2 === 0 ? 'left' : 'right',
    mood: 'rest',
    // Start staggered so that they do not all set off at once.
    remaining: restSeconds[0] + (index % 4) * 0.3 * restSeconds[1],
    heading: { x: 0, y: 0 },
  }));
}

/**
 * Hens peck, stroll around their home and step aside for whoever comes too close. Nothing hurts them.
 * A weapon only makes them flutter away, and after too many of those the whole flock comes.
 */
export function moveHens(state: GameState, config: SimulationConfig, place: Place, stepSeconds: number): StepResult {
  if (place.hens.length === 0) return { state, events: [] };
  const { restSeconds, walkSeconds, speed, hurrySpeed, fleeSpeed, size, radius, shyness } = config.hens;
  const grid = { tileSize: place.tileSize, solid: monsterSolid(place, state) };
  const { player } = state;
  let { seed } = state;
  const random = (): number => {
    const next = nextRandom(seed);
    seed = next.seed;
    return next.value;
  };
  const between = ([from, to]: readonly [number, number]): number => from + random() * (to - from);

  const hens = state.hens.map((hen, index): HenState => {
    const home = place.hens[index];
    if (!home || sceneAt(place, home) !== state.scene) return hen;
    const remaining = hen.remaining - stepSeconds;
    const isCrowded = player.moving && Math.hypot(player.x - hen.x, player.y - hen.y) < shyness;
    if (hen.mood === 'rest' && isCrowded) {
      return { ...turned(hen, awayFrom(player, hen)), mood: 'hurry', remaining: walkSeconds[0] };
    }
    if (hen.mood === 'rest') {
      if (remaining > 0) return { ...hen, remaining };
      const isFar = Math.hypot(home.x - hen.x, home.y - hen.y) > radius;
      const angle = random() * 2 * Math.PI;
      const heading = isFar ? awayFrom(hen, home) : { x: Math.cos(angle), y: Math.sin(angle) };
      return { ...turned(hen, heading), mood: 'walk', remaining: between(walkSeconds) };
    }
    if (remaining <= 0) return { ...hen, mood: 'rest', remaining: between(restSeconds) };
    const distance = { walk: speed, hurry: hurrySpeed, flee: fleeSpeed }[hen.mood] * stepSeconds;
    const { heading } = hen;
    const to = moveInPlace(hen, { x: heading.x * distance, y: heading.y * distance }, size, grid);
    // Nobody else would chase them back from the next scene.
    if (sceneAt(place, to) !== state.scene) return { ...turned(hen, { x: -heading.x, y: -heading.y }), remaining };
    const isStuck = Math.hypot(to.x - hen.x, to.y - hen.y) < distance / 2;
    return { ...(isStuck ? turned(hen, { x: -heading.y, y: heading.x }) : hen), ...to, remaining };
  });
  return flyFlock({ ...state, hens, seed }, config, stepSeconds);
}

/** A weapon frightens the hens in its way. Right after that they are out of reach for a moment. */
export function teaseHens(state: GameState, hit: Area, config: SimulationConfig): StepResult {
  const { size, fleeSeconds, graceSeconds, patience, flock: storm } = config.hens;
  const half = size / 2;
  const reach = { x: hit.x - half, y: hit.y - half, width: hit.width + size, height: hit.height + size };
  const isHit = (hen: HenState): boolean =>
    contains(reach, hen) && !(hen.mood === 'flee' && hen.remaining > fleeSeconds - graceSeconds);
  const struck = state.hens.filter(isHit);
  if (struck.length === 0) return { state, events: [] };
  const hens = state.hens.map((hen): HenState =>
    struck.includes(hen) ? { ...turned(hen, awayFrom(state.player, hen)), mood: 'flee', remaining: fleeSeconds } : hen,
  );
  const events: GameEvent[] = struck.map(({ x, y }) => ({ type: 'hen-teased', at: { x, y } }));
  if (state.flock) return { state: { ...state, hens }, events };
  const teased = state.teased + struck.length;
  if (teased < patience) return { state: { ...state, hens, teased }, events };
  const flock: Flock = { remaining: storm.seconds, next: storm.delaySeconds, rest: 0, birds: [] };
  return { state: { ...state, hens, teased: 0, flock }, events: [...events, { type: 'flock-called' }] };
}

/** From all sides they flutter across the player. They only push, a joke costs no hearts. */
function flyFlock(state: GameState, config: SimulationConfig, stepSeconds: number): StepResult {
  const { flock } = state;
  if (!flock) return { state, events: [] };
  const { everySeconds, speed, distance, spread } = config.hens.flock;
  let { seed, nextId } = state;
  const random = (): number => {
    const roll = nextRandom(seed);
    seed = roll.seed;
    return roll.value;
  };
  const { player } = state;
  const remaining = flock.remaining - stepSeconds;
  let next = flock.next - stepSeconds;
  const way = speed * stepSeconds;
  const birds = flock.birds.flatMap((bird): Bird[] =>
    bird.range > way
      ? [{ ...bird, x: bird.x + bird.heading.x * way, y: bird.y + bird.heading.y * way, range: bird.range - way }]
      : [],
  );
  if (next <= 0 && remaining > 0) {
    next += everySeconds;
    const angle = random() * 2 * Math.PI;
    const from = { x: player.x + Math.cos(angle) * distance, y: player.y + Math.sin(angle) * distance };
    const aim = { x: player.x + (random() - 0.5) * spread, y: player.y + (random() - 0.5) * spread };
    birds.push({ ...from, id: nextId++, heading: awayFrom(from, aim), range: 2 * distance });
  }
  const after: GameState = {
    ...state,
    seed,
    nextId,
    flock: remaining > 0 || birds.length > 0 ? { remaining, next, birds, rest: Math.max(0, flock.rest - stepSeconds) } : undefined,
  };
  return bump(after, config);
}

function bump(state: GameState, config: SimulationConfig): StepResult {
  const { player, flock } = state;
  // Once the push is over the hero can take a few steps before the next one.
  if (!flock || flock.rest > 0 || player.knock || player.action) return { state, events: [] };
  const bird = flock.birds.find((other) => touches(other, config.hens.size, player, config.playerSize));
  if (!bird) return { state, events: [] };
  const knock = { direction: bird.heading, remaining: config.combat.knockSeconds };
  return {
    state: {
      ...state,
      player: { ...player, knock, moving: false, pushing: 0 },
      flock: { ...flock, rest: config.hens.flock.restSeconds },
    },
    events: [{ type: 'hen-bumped', at: { x: bird.x, y: bird.y } }],
  };
}

function turned(hen: HenState, heading: Point): HenState {
  return { ...hen, heading, facing: heading.x === 0 ? hen.facing : heading.x < 0 ? 'left' : 'right' };
}

/** Direction from one point to the other. */
function awayFrom(from: Point, to: Point): Point {
  const [x, y] = [to.x - from.x, to.y - from.y];
  const length = Math.hypot(x, y);
  return length === 0 ? { x: 1, y: 0 } : { x: x / length, y: y / length };
}
