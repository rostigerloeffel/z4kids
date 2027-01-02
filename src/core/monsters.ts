import { isBoss, open, spotsOf, traitsOf } from './bosses';
import { rollBall } from './balls';
import { playCups } from './cups';
import { slideHeaps } from './heaps';
import { playOutburst } from './outbursts';
import { sceneAt, type Place, type Point } from './place';
import { monsterSolid, moveInScene, towards } from './puzzle';
import { nextRandom } from './random';
import { isInFront } from './shield';
import { aimShot } from './shots';
import { cartOffsets, driveTrain } from './train';
import { isDressedAs } from './wardrobe';
import type {
  GameEvent,
  GameState,
  MonsterState,
  Shot,
  SimulationConfig,
  StepResult,
} from './state';

type Traits = ReturnType<typeof traitsOf>;

/** Wide enough to slip through between two shots. */
const FAN_ANGLE = Math.PI / 5;
/** So many shots fly to all sides at once. */
const RING = 8;

/** Monsters of a scene at their places, without the ones that are gone. */
export function spawnMonsters(
  place: Place,
  scene: number,
  defeated: readonly number[],
  config: SimulationConfig,
): MonsterState[] {
  return place.monsters.flatMap(({ kind, position }, id): MonsterState[] => {
    if (defeated.includes(id) || sceneAt(place, position) !== scene) return [];
    const { health, sleeps, restSeconds } = config.combat.monsters[kind];
    const { train } = traitsOf({ kind }, config);
    const carts = train && cartOffsets(train).map(() => position);
    return [
      {
        ...position,
        id,
        kind,
        scene,
        home: position,
        facing: 'down',
        health,
        mood: sleeps ? 'sleep' : 'rest',
        // Start staggered so that a group does not move in lockstep.
        remaining: restSeconds * (1 + (id % 3) / 3),
        heading: { x: 0, y: 0 },
        chasing: false,
        ...(carts && { carts }),
      },
    ];
  });
}

export function moveMonsters(
  state: GameState,
  config: SimulationConfig,
  place: Place,
  stepSeconds: number,
): StepResult {
  if (state.monsters.length === 0) return { state, events: [] };
  const solid = monsterSolid(place, state);
  let { seed, nextId } = state;
  const shots = [...state.shots];
  const events: GameEvent[] = [];
  // Nobody hears a ranger coming, only bosses do.
  const alertness = isDressedAs(state, 'ranger') ? config.costumes.alertness : 1;

  const monsters = state.monsters.map((monster) => {
    const traits = traitsOf(monster, config);
    const walk = (direction: Point, speed: number): Point =>
      moveInScene(
        monster,
        { x: direction.x * speed * stepSeconds, y: direction.y * speed * stepSeconds },
        traits.size,
        place,
        solid,
        monster.scene,
      );

    if (monster.bound) {
      const { hurt, bound, ...rest } = monster;
      const left = (timer: { readonly remaining: number }): number => timer.remaining - stepSeconds;
      return {
        ...rest,
        ...(hurt && left(hurt) > 0 && { hurt: { ...hurt, remaining: left(hurt) } }),
        ...(left(bound) > 0 && { bound: { ...bound, remaining: left(bound) } }),
      };
    }

    if (monster.hurt) {
      const { direction } = monster.hurt;
      const remaining = monster.hurt.remaining - stepSeconds;
      const { hurt, ...rest } = monster;
      return {
        ...rest,
        // Whoever keeps its place is not pushed either.
        ...walk(direction, traits.chaseSpeed > 0 && !isBoss(monster, config) ? config.combat.monsterKnockSpeed : 0),
        ...(remaining > 0 && { hurt: { ...hurt, remaining } }),
      };
    }

    const random = (): number => {
      const next = nextRandom(seed);
      seed = next.seed;
      return next.value;
    };
    if (monster.outburst) {
      const played = playOutburst(monster, monster.outburst, config, state.player, stepSeconds, walk, random);
      const { x, y } = played.monster;
      if (monster.outburst.elapsed === 0 && played.monster.outburst?.elapsed) events.push({ type: 'monster-alerted', at: { x, y }, kind: monster.kind });
      if (played.spray) {
        const shot = aimShot(played.monster, state.player, 0, traits.isHot ?? false, config);
        const thrown = played.spray.kind === 'aimed' ? fan(shot, 3) : ring(shot, played.spray.isShifted);
        shots.push(...thrown.map((one) => ({ ...one, id: nextId++ })));
        events.push({ type: 'shot-thrown', at: { x, y } });
      }
      events.push(...played.landed.map((at): GameEvent => ({ type: 'shot-stopped', at: { x: at.x, y: at.y } })));
      return played.monster;
    }
    if (monster.heaps) {
      const move = (from: Point, way: Point, size: number): Point => moveInScene(from, way, size, place, solid, monster.scene);
      return { ...slideHeaps(monster, state.player, config, stepSeconds, move, random), chasing: true };
    }
    if (traits.balls && monster.ball) return rollBall(monster, traits.balls, traits.restSeconds, stepSeconds);
    if (traits.cups && (monster.cups || monster.mood === 'walk' || (monster.mood === 'rest' && monster.remaining <= stepSeconds))) {
      const played = playCups(monster, traits.cups, traits.chaseSpeed, traits.windupSeconds, stepSeconds, random);
      if (played.cups && !monster.cups) events.push({ type: 'cups-placed', at: monster.home });
      if (played.mood === 'windup') events.push({ type: 'monster-alerted', at: { x: played.x, y: played.y }, kind: monster.kind });
      return played;
    }
    if (traits.train) {
      const driven = driveTrain(monster, traits.train, traits.chaseSpeed, traits.windupSeconds, stepSeconds, random);
      if (driven.isComing) events.push({ type: 'monster-alerted', at: { x: driven.monster.x, y: driven.monster.y }, kind: monster.kind });
      return driven.monster;
    }
    const remaining = monster.remaining - stepSeconds;
    if (traits.throws && monster.mood === 'windup' && remaining <= 0) {
      const shot = aimShot(monster, state.player, 0, traits.isHot ?? false, config);
      shots.push(...fan(shot, traits.shots ?? 1).map((one) => ({ ...one, id: nextId++ })));
      events.push({ type: 'shot-thrown', at: { x: monster.x, y: monster.y } });
      return { ...monster, mood: 'rest' as const, remaining: traits.restSeconds };
    }
    if (monster.mood === 'sleep' || remaining <= 0) {
      // A boss never gets tired of the player, its room is small enough.
      const leash = isBoss(monster, config) ? Infinity : config.combat.leash;
      const sight = isBoss(monster, config) ? traits.sight : traits.sight * alertness;
      const next = changeMood(monster, { ...traits, sight }, state.player, leash, random);
      if (next.mood === 'open') events.push({ type: 'boss-opened', at: { x: next.x, y: next.y } });
      if (next.mood !== 'windup') return next;
      const others = spotsOf(next, config).filter((spot) => Math.hypot(spot.x - next.x, spot.y - next.y) > 1);
      // Rather to the side or behind the player, who has to turn around for every attack.
      const hidden = others.filter(({ x, y }) => !isInFront(state.player.facing, { x: x - state.player.x, y: y - state.player.y }));
      const spots = hidden.length > 0 ? hidden : others;
      const moved = { ...next, ...spots[Math.floor(random() * spots.length)] };
      events.push({ type: 'monster-alerted', at: { x: moved.x, y: moved.y }, kind: moved.kind });
      return moved;
    }
    if (monster.mood !== 'walk' && monster.mood !== 'flee') return { ...monster, remaining };
    const speed = monster.chasing || monster.mood === 'flee' ? traits.chaseSpeed : traits.speed;
    const moved = { ...monster, ...walk(monster.heading, speed), remaining };
    if (!isBoss(monster, config)) return moved;
    const { heading } = monster;
    const isStuck = (way: number, done: number): boolean => Math.abs(way) * speed * stepSeconds > 2 * Math.abs(done) + 0.01;
    const [stuckX, stuckY] = [isStuck(heading.x, moved.x - monster.x), isStuck(heading.y, moved.y - monster.y)];
    if (!stuckX && !stuckY) return moved;
    if (traits.movement === 'roll') {
      return { ...moved, heading: { x: stuckX ? -heading.x : heading.x, y: stuckY ? -heading.y : heading.y } };
    }
    if (traits.movement !== 'straight' || !monster.chasing) return moved;
    // The run ends at the wall.
    if (traits.opensBy !== 'crash') return { ...moved, remaining: 0 };
    events.push({ type: 'boss-opened', at: { x: moved.x, y: moved.y } });
    return open(moved, config);
  });
  return { state: { ...state, monsters, shots, seed, nextId }, events };
}

/** To all sides. Shifted, it goes through the gaps of the one before. */
function ring(shot: Shot, isShifted: boolean): Shot[] {
  return Array.from({ length: RING }, (_, index) => {
    const angle = ((index + (isShifted ? 0.5 : 0)) * 2 * Math.PI) / RING;
    return { ...shot, heading: { x: Math.cos(angle), y: Math.sin(angle) } };
  });
}

/** Spreads a shot out evenly to both sides. */
function fan(shot: Shot, count: number): Shot[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = (index - (count - 1) / 2) * FAN_ANGLE;
    const { x, y } = shot.heading;
    return { ...shot, heading: { x: x * Math.cos(angle) - y * Math.sin(angle), y: x * Math.sin(angle) + y * Math.cos(angle) } };
  });
}

function changeMood(
  monster: MonsterState,
  traits: Traits,
  player: Point,
  leash: number,
  random: () => number,
): MonsterState {
  const toPlayer = { x: player.x - monster.x, y: player.y - monster.y };
  const toHome = { x: monster.home.x - monster.x, y: monster.home.y - monster.y };
  const isTooFar = Math.hypot(toHome.x, toHome.y) > leash;
  const seesPlayer = !isTooFar && Math.hypot(toPlayer.x, toPlayer.y) <= traits.sight;

  switch (monster.mood) {
    case 'sleep':
      return seesPlayer
        ? { ...monster, mood: 'windup', chasing: true, remaining: traits.windupSeconds }
        : monster;
    case 'walk':
      if (traits.getsDizzy && monster.chasing) return { ...monster, mood: 'open', remaining: traits.openSeconds ?? 0 };
      // Whoever can sleep and sees nobody any more falls asleep again.
      return traits.sleeps && !seesPlayer && !isTooFar
        ? { ...monster, mood: 'sleep', chasing: false, remaining: 0 }
        : {
            ...monster,
            mood: 'rest',
            remaining: traits.restSeconds,
            // Whoever charges straight ahead or throws winds up before every attack. The others keep chasing.
            chasing: monster.chasing && seesPlayer && !isCharging(traits),
          };
    case 'rest':
      if (seesPlayer && !monster.chasing) {
        const facing = towards(toPlayer);
        return { ...monster, facing, mood: 'windup', chasing: true, remaining: traits.windupSeconds };
      }
      break;
    // It lost sight of the player in its fright.
    case 'flee':
    case 'heap':
    case 'open':
      return { ...monster, mood: 'rest', chasing: false, remaining: traits.restSeconds };
    case 'windup':
      break;
  }

  const angle = random() * 2 * Math.PI;
  const goal = seesPlayer
    ? toPlayer
    : isTooFar
      ? toHome
      : { x: Math.cos(angle), y: Math.sin(angle) };
  const heading = steer(goal, traits.movement);
  return {
    ...monster,
    mood: 'walk',
    chasing: seesPlayer,
    remaining: traits.walkSeconds * (0.8 + 0.4 * random()),
    heading,
    facing: towards(heading),
  };
}

function isCharging({ movement, throws, eatsBombs }: Traits): boolean {
  return movement === 'straight' || throws === true || eatsBombs === true;
}

function steer(goal: Point, movement: Traits['movement']): Point {
  const length = Math.hypot(goal.x, goal.y) || 1;
  const { x, y } = { x: goal.x / length, y: goal.y / length };
  switch (movement) {
    case 'any':
      return { x, y };
    // Never along an axis, otherwise it would roll to and fro on one line.
    case 'roll':
      return { x: Math.sign(x || 1) * Math.max(Math.abs(x), 0.5), y: Math.sign(y || 1) * Math.max(Math.abs(y), 0.5) };
    case 'straight':
      return Math.abs(x) > Math.abs(y) ? { x: Math.sign(x), y: 0 } : { x: 0, y: Math.sign(y) };
    case 'sideways':
      return { x: x < 0 ? -1 : 1, y: y * 0.35 };
  }
}
