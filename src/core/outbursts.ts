import { traitsOf } from './bosses';
import { fallApart } from './heaps';
import type { Point } from './place';
import type { Drop, Heap, MonsterState, Outburst, OutburstTraits, SimulationConfig } from './state';

/** So long the shadow of something falling is to be seen before it lands. */
export const FALL_SECONDS = 1;
/** Only right when it lands it hurts. */
const LANDING_SECONDS = 0.1;
/** Size of something falling. */
export const DROP_SIZE = 14;
/** Of a hop it is this long in the air, then it sits there for a moment. */
export const HOP_SHARE = 0.6;
/** Not every drop falls right onto the player. */
const STRAY = 26;
/** How fast sand gets into its circle, in pixels per second. */
const WHIRL_PULL = 150;
/** Circle of the sand around the middle of the room, and how fast it turns in radians per second. */
const WHIRL = { x: 60, y: 24, turn: 2.6 };

export interface Spray {
  /** `aimed` at the player, or evenly to all sides, the first time past whoever stands straight in front. */
  readonly kind: 'aimed' | 'around';
  readonly isShifted: boolean;
}

/** After every round a boss shakes the player off with something of its own. Nothing hurts it meanwhile. */
export function playOutburst(
  monster: MonsterState,
  outburst: Outburst,
  config: Pick<SimulationConfig, 'combat'>,
  player: Point,
  stepSeconds: number,
  walk: (heading: Point, speed: number) => Point,
  random: () => number,
): { readonly monster: MonsterState; readonly spray?: Spray; readonly landed: readonly Point[] } {
  const { outburst: traits, heaps, restSeconds } = traitsOf(monster, config);
  if (!traits) return { monster: { ...monster, outburst: undefined }, landed: [] };
  if (outburst.warning > 0) {
    return { monster: { ...monster, mood: 'windup', chasing: true, outburst: { ...outburst, warning: outburst.warning - stepSeconds } }, landed: [] };
  }
  const { beats, beatSeconds, kind } = traits;
  const elapsed = outburst.elapsed + stepSeconds;
  const beat = Math.floor(elapsed / beatSeconds);
  const isNew = outburst.elapsed === 0 || beat > Math.floor(outburst.elapsed / beatSeconds);
  const falling = outburst.drops.map((drop) => ({ ...drop, remaining: drop.remaining - stepSeconds }));
  const landed = falling.filter(({ remaining }) => remaining <= 0);
  const drops = falling.filter(({ remaining }) => remaining > 0);
  if (beat >= beats && drops.length === 0) {
    const flags = heaps && monster.heaps?.flatMap((heap, index) => fallApart(heap, heaps).slice(index, index + 1));
    return { monster: { ...monster, outburst: undefined, mood: 'rest', chasing: false, remaining: restSeconds, ...(flags && { heaps: flags }) }, landed };
  }
  const next: MonsterState = { ...monster, mood: 'windup', chasing: false, outburst: { ...outburst, elapsed, drops } };
  const isActing = isNew && beat < beats;
  switch (kind) {
    case 'volley':
    case 'ring':
      return { monster: next, landed, ...(isActing && { spray: { kind: kind === 'ring' ? 'around' : 'aimed', isShifted: beat % 2 === 0 } }) };
    case 'rain':
      return { monster: isActing ? { ...next, outburst: { ...outburst, elapsed, drops: [...drops, dropAt(player, beat, random)] } } : next, landed };
    case 'hop':
      return { ...hop(next, outburst, traits, elapsed), landed };
    case 'slide':
      return { monster: slide(next, traits.speed ?? 0, stepSeconds, player, outburst.elapsed === 0, walk), landed };
    case 'whirl':
      return { monster: { ...next, heaps: whirl(monster, elapsed, stepSeconds) }, landed };
  }
}

/** The first one falls where the player stands, so that nobody can simply wait. */
function dropAt({ x, y }: Point, beat: number, random: () => number): Drop {
  const stray = beat % 2 === 0 ? 0 : STRAY;
  return { x: x + (random() * 2 - 1) * stray, y: y + (random() * 2 - 1) * stray, remaining: FALL_SECONDS };
}

/** From spot to spot, and after every landing it throws something. */
function hop(monster: MonsterState, outburst: Outburst, { beatSeconds, spots = [] }: OutburstTraits, elapsed: number): { readonly monster: MonsterState; readonly spray?: Spray } {
  const beat = Math.floor(elapsed / beatSeconds);
  const shareOf = (seconds: number): number => (seconds - beat * beatSeconds) / (HOP_SHARE * beatSeconds);
  const at = (index: number): Point => ({ x: monster.home.x + (spots[index]?.x ?? 0), y: monster.home.y + (spots[index]?.y ?? 0) });
  const [from, to, share] = [at(beat - 1), at(beat), Math.min(1, shareOf(elapsed))];
  const moved: MonsterState = { ...monster, mood: share < 1 ? 'walk' : 'windup', x: from.x + (to.x - from.x) * share, y: from.y + (to.y - from.y) * share };
  return { monster: moved, ...(share === 1 && shareOf(outburst.elapsed) < 1 && { spray: { kind: 'aimed', isShifted: false } }) };
}

/** Straight ahead, and off the walls again. */
function slide(monster: MonsterState, speed: number, stepSeconds: number, player: Point, isFirst: boolean, walk: (heading: Point, speed: number) => Point): MonsterState {
  const way = { x: player.x < monster.x ? -0.8 : 0.8, y: player.y < monster.y ? -0.6 : 0.6 };
  const heading = isFirst ? way : monster.heading;
  const { x, y } = walk(heading, speed);
  const isStuck = (wanted: number, done: number): boolean => Math.abs(wanted) * speed * stepSeconds > 2 * Math.abs(done) + 0.01;
  return {
    ...monster, x, y, mood: 'walk',
    heading: { x: isStuck(heading.x, x - monster.x) ? -heading.x : heading.x, y: isStuck(heading.y, y - monster.y) ? -heading.y : heading.y },
  };
}

/** All heaps in a circle around the middle of the room, one behind the other. */
function whirl({ home, heaps = [] }: MonsterState, elapsed: number, stepSeconds: number): readonly Heap[] {
  return heaps.map((heap, index) => {
    const angle = elapsed * WHIRL.turn + (index * 2 * Math.PI) / heaps.length;
    const way = { x: home.x + Math.cos(angle) * WHIRL.x - heap.x, y: home.y + Math.sin(angle) * WHIRL.y - heap.y };
    const share = Math.min(1, (WHIRL_PULL * stepSeconds) / (Math.hypot(way.x, way.y) || 1));
    return { ...heap, x: heap.x + way.x * share, y: heap.y + way.y * share };
  });
}

/** What is just coming down. */
export function landingDrops({ outburst }: MonsterState): readonly Point[] {
  return (outburst?.drops ?? []).filter(({ remaining }) => remaining <= LANDING_SECONDS);
}
