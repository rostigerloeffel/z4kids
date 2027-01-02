import { traitsOf } from './bosses';
import { DIRECTIONS, type Point } from './place';
import type { Cups, CupTraits, GameState, MonsterState, SimulationConfig } from './state';

/** Everybody sees where it hides before the shuffle begins. */
const LOOK_SECONDS = 1;
/** Swapping chests pass each other in front and behind. */
const DETOUR = 16;
/** So far off the way of a blow a chest may stand to be meant. */
const AIM_WIDTH = 24;

/** The place of a chest right now, in the middle of a swap too. */
export function cupSpots({ home, cups }: MonsterState, { count, gap }: CupTraits): readonly Point[] {
  if (!cups) return [];
  const { swap } = cups;
  const at = (slot: number): Point => ({ x: home.x + (slot - (count - 1) / 2) * gap, y: home.y });
  return Array.from({ length: count }, (_, slot) => {
    if (!swap || (slot !== swap.from && slot !== swap.to)) return at(slot);
    const [start, end] = slot === swap.from ? [at(swap.from), at(swap.to)] : [at(swap.to), at(swap.from)];
    const side = slot === swap.from ? 1 : -1;
    const share = (1 - Math.cos(Math.PI * swap.done)) / 2;
    return { x: start.x + (end.x - start.x) * share, y: start.y + side * DETOUR * Math.sin(Math.PI * swap.done) };
  });
}

/** Back to the middle, below a chest, shuffled, and out again if nobody finds it. */
export function playCups(monster: MonsterState, traits: CupTraits, speed: number, warnSeconds: number, stepSeconds: number, random: () => number): MonsterState {
  const { home, cups } = monster;
  if (!cups) {
    const way = { x: home.x - monster.x, y: home.y - monster.y };
    const length = Math.hypot(way.x, way.y);
    const step = speed * stepSeconds;
    if (length > step) return { ...monster, mood: 'walk', chasing: false, x: monster.x + (way.x / length) * step, y: monster.y + (way.y / length) * step };
    const under = Math.floor(traits.count / 2);
    return follow({ ...monster, mood: 'rest', chasing: false, remaining: 0, cups: { under, swapsLeft: traits.swaps, waiting: LOOK_SECONDS } }, traits);
  }
  const { swap, swapsLeft } = cups;
  const waiting = cups.waiting - stepSeconds;
  if (swap) {
    const done = swap.done + stepSeconds / traits.swapSeconds;
    if (done < 1) return follow({ ...monster, cups: { ...cups, swap: { ...swap, done } } }, traits);
    const under = cups.under === swap.from ? swap.to : cups.under === swap.to ? swap.from : cups.under;
    const settled: Cups = { under, swapsLeft: swapsLeft - 1, waiting: swapsLeft > 1 ? 0 : traits.waitSeconds };
    return follow({ ...monster, cups: settled }, traits);
  }
  if (waiting > 0) return { ...monster, cups: { ...cups, waiting } };
  if (swapsLeft === 0) return leaveCup(monster, warnSeconds);
  const from = Math.floor(random() * traits.count);
  const to = (from + 1 + Math.floor(random() * (traits.count - 1))) % traits.count;
  return { ...monster, cups: { ...cups, waiting: 0, swap: { from, to, done: 0 } } };
}

/** It moves along with its chest. */
function follow(monster: MonsterState, traits: CupTraits): MonsterState {
  const spot = cupSpots(monster, traits)[monster.cups?.under ?? 0];
  return spot ? { ...monster, x: spot.x, y: spot.y } : monster;
}

/** Out of the chest, and it is angry. */
export function leaveCup(monster: MonsterState, warnSeconds: number): MonsterState {
  return { ...monster, cups: undefined, mood: 'windup', chasing: true, remaining: warnSeconds };
}

/** The chest that a blow of the player meets. Nobody can look below them while they are still moving. */
export function guessCup({ player }: GameState, monster: MonsterState, config: Pick<SimulationConfig, 'combat'>): { readonly at: Point; readonly isRight: boolean } | undefined {
  const { cups: traits } = traitsOf(monster, config);
  const { cups } = monster;
  if (!traits || !cups || cups.swapsLeft > 0) return undefined;
  const way = DIRECTIONS[player.facing];
  const inTheWay = cupSpots(monster, traits).flatMap((at, slot) => {
    const [dx, dy] = [at.x - player.x, at.y - player.y];
    const [ahead, aside] = [dx * way.x + dy * way.y, Math.abs(dx * way.y - dy * way.x)];
    return ahead > -AIM_WIDTH / 2 && aside <= AIM_WIDTH ? [{ at, slot, far: ahead + 2 * aside }] : [];
  });
  const [first] = inTheWay.sort((a, b) => a.far - b.far);
  return first && { at: first.at, isRight: first.slot === cups.under };
}
