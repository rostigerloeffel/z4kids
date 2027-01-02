import { isBoss, traitsOf } from './bosses';
import type { Point } from './place';
import type { Bomb, GameState, MonsterState, Ride, SimulationConfig, TrainTraits } from './state';

/** A bomb this close to an open mouth is swallowed. */
const MOUTH_REACH = 22;
const GULP_SECONDS = 0.7;
/** A bomb this close to the rails lies in the way of the train, and this close to the boss it goes off. */
const RAIL_REACH = 14;
/** Until the train is there the fuse does not burn further down than this. */
const FUSE_SECONDS = 0.4;
/** Deep enough in the tunnel for the whole train. */
const DEPTH = 120;
/** Awake again it whistles so long before it drives on. */
const LEAVE_SECONDS = 0.9;
/** The rails turn with this radius. */
const BEND = 8;

/** Waits in the tunnels, whistles, and rushes through the room. */
export function driveTrain(monster: MonsterState, train: TrainTraits, speed: number, warnSeconds: number, stepSeconds: number, random: () => number): { readonly monster: MonsterState; readonly isComing: boolean } {
  const remaining = monster.remaining - stepSeconds;
  const { ride } = monster;
  if (!ride) {
    if (remaining > 0) return { monster: { ...monster, remaining }, isComing: false };
    const from = Math.floor(random() * train.tunnels.length);
    const to = (from + 1 + Math.floor(random() * (train.tunnels.length - 1))) % train.tunnels.length;
    const coming: MonsterState = { ...monster, mood: 'windup', chasing: true, remaining: warnSeconds, ride: { from, to, at: DEPTH - train.cartsAhead * train.gap - 2 * BEND } };
    return { monster: setOnRails(coming, train), isComing: true };
  }
  if (monster.mood === 'open' && remaining <= 0) {
    return { monster: { ...monster, mood: 'windup', chasing: true, remaining: LEAVE_SECONDS }, isComing: true };
  }
  if (monster.mood !== 'walk') {
    return { monster: remaining > 0 ? { ...monster, remaining } : { ...monster, mood: 'walk', chasing: true, remaining: 0 }, isComing: false };
  }
  const at = ride.at + speed * stepSeconds;
  if (at - train.cartsBehind * train.gap > lengthOf(ride, train) - DEPTH + 2 * BEND) {
    return { monster: { ...monster, ride: undefined, mood: 'rest', remaining: train.awaySeconds * (0.8 + 0.5 * random()) }, isComing: false };
  }
  return { monster: setOnRails({ ...monster, ride: { ...ride, at } }, train), isComing: false };
}

/** Distances of the other carts to the one of the boss. */
export function cartOffsets({ cartsAhead, cartsBehind, gap }: TrainTraits): readonly number[] {
  return Array.from({ length: cartsAhead + cartsBehind }, (_, index) => gap * (index < cartsAhead ? cartsAhead - index : cartsAhead - index - 1));
}

/** Puts the boss and all carts on the rails. */
function setOnRails(monster: MonsterState, train: TrainTraits): MonsterState {
  const { ride, home } = monster;
  if (!ride) return monster;
  const here = pointOn(ride, ride.at, train, home);
  const ahead = pointOn(ride, ride.at + 2, train, home);
  const heading = { x: Math.sign(Math.round(ahead.x - here.x)), y: Math.sign(Math.round(ahead.y - here.y)) };
  return { ...monster, ...here, heading, carts: cartOffsets(train).map((offset) => pointOn(ride, ride.at + offset, train, home)) };
}

/** Down from the first tunnel, along the lane and up into the second one. */
function cornersOf({ from, to }: Ride, { tunnels }: TrainTraits): readonly Point[] {
  const [start, end] = [tunnels[from] ?? { x: 0, y: 0 }, tunnels[to] ?? { x: 0, y: 0 }];
  return [{ x: start.x, y: start.y - DEPTH }, { x: start.x, y: 0 }, { x: end.x, y: 0 }, { x: end.x, y: end.y - DEPTH }];
}

function lengthOf(ride: Ride, train: TrainTraits): number {
  const corners = cornersOf(ride, train);
  return corners.reduce((sum, corner, index) => sum + distance(corner, corners[index - 1] ?? corner), 0);
}

function pointOn(ride: Ride, at: number, train: TrainTraits, home: Point): Point {
  const corners = cornersOf(ride, train);
  const along = (left: number): Point => {
    let rest = left;
    for (let index = 1; index < corners.length; index++) {
      const [a, b] = [corners[index - 1] ?? home, corners[index] ?? home];
      const length = distance(a, b);
      if (rest <= length || index === corners.length - 1) return { x: a.x + ((b.x - a.x) * rest) / length, y: a.y + ((b.y - a.y) * rest) / length };
      rest -= length;
    }
    return home;
  };
  // Within a curve it cuts the corner like the rails do.
  let done = 0;
  for (const [index, corner] of corners.slice(1, -1).entries()) {
    done += distance(corners[index] ?? corner, corner);
    if (Math.abs(at - done) >= BEND) continue;
    const share = (at - done + BEND) / (2 * BEND);
    const [a, b] = [along(done - BEND), along(done + BEND)];
    const mix = (p: number, q: number, s: number): number => (1 - share) ** 2 * p + 2 * share * (1 - share) * q + share ** 2 * s;
    return { x: home.x + mix(a.x, corner.x, b.x), y: home.y + mix(a.y, corner.y, b.y) };
  }
  const { x, y } = along(at);
  return { x: home.x + x, y: home.y + y };
}

/** What has come out of the tunnels so far. Deep in there nothing hits it and it hits nobody. */
export function isInTunnel({ home, ride }: MonsterState, { x, y }: Point, { tunnels }: TrainTraits): boolean {
  return !ride || tunnels.some((tunnel) => Math.abs(home.x + tunnel.x - x) < 1 && y < home.y + tunnel.y);
}

/** What hurts by touch. A train only does while it is moving. */
export function hurtfulParts(monster: MonsterState, parts: readonly Point[]): readonly Point[] {
  // Chests only bump into somebody while they change places.
  if (monster.cups) return monster.cups.swap ? parts : [];
  return !monster.carts || monster.mood === 'walk' ? parts : [];
}

/** On the rails a bomb waits for the boss and goes off right below it. A hungry boss takes it for coal and swallows it. */
export function meetBomb(state: GameState, bomb: Bomb, config: SimulationConfig): { readonly state: GameState; readonly bomb: Bomb; readonly isSwallowed: boolean } {
  for (const monster of state.monsters) {
    if (monster.scene !== state.scene || !isBoss(monster, config)) continue;
    const { train, eatsBombs } = traitsOf(monster, config);
    if (train && monster.ride && !monster.ride.isWary && monster.mood !== 'open' && isOnRails(monster, bomb, train)) {
      const isBelow = distance(monster, bomb) <= RAIL_REACH && !isInTunnel(monster, monster, train);
      return { state, bomb: { ...bomb, remaining: isBelow ? 0 : Math.max(bomb.remaining, FUSE_SECONDS) }, isSwallowed: false };
    }
    const isHungry = eatsBombs === true && !monster.outburst && (monster.mood === 'walk' || monster.mood === 'windup');
    if (bomb.isEaten || !isHungry || distance(monster, bomb) > MOUTH_REACH) continue;
    const full: MonsterState = { ...monster, mood: 'rest', chasing: false, remaining: 2 * GULP_SECONDS };
    return {
      state: { ...state, monsters: state.monsters.map((one) => (one === monster ? full : one)) },
      bomb: { x: monster.x, y: monster.y, remaining: GULP_SECONDS, isEaten: true },
      isSwallowed: true,
    };
  }
  return { state, bomb, isSwallowed: false };
}

/** Only on the rails that the train still has ahead. */
function isOnRails({ ride, home }: MonsterState, bomb: Point, train: TrainTraits): boolean {
  if (!ride) return false;
  const length = lengthOf(ride, train);
  for (let at = ride.at; at <= length; at += BEND) {
    if (distance(pointOn(ride, at, train, home), bomb) <= RAIL_REACH) return true;
  }
  return false;
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
