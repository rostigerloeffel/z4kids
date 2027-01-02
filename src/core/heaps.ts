import { traitsOf } from './bosses';
import type { Point } from './place';
import type { Heap, HeapTraits, MonsterState, SimulationConfig } from './state';

/** How far a heap may miss the player, in radians. So they never come as one. */
const STRAY = 0.9;
/** A new round begins with a moment to look around. */
const FIRST_REST = 1.2;

/** It falls apart evenly to all sides. The heaps slide outwards by themselves. */
export function fallApart({ x, y }: Point, { count, restSeconds, slideSeconds }: HeapTraits): readonly Heap[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = Math.PI / 2 + (index * 2 * Math.PI) / count;
    return { x, y, heading: { x: Math.cos(angle), y: Math.sin(angle) }, sliding: slideSeconds, resting: restSeconds * (1 + index / count) + FIRST_REST };
  });
}

/** They slide towards the player one after the other. Glass keeps still until it turns to sand again. */
export function slideHeaps(
  monster: MonsterState,
  player: Point,
  config: SimulationConfig,
  stepSeconds: number,
  move: (from: Point, way: Point, size: number) => Point,
  random: () => number,
): MonsterState {
  const { heaps } = traitsOf(monster, config);
  if (!heaps || !monster.heaps) return monster;
  const slid = monster.heaps.map((heap): Heap => {
    if (heap.glass !== undefined) {
      const { glass, ...sand } = heap;
      return glass > stepSeconds ? { ...heap, glass: glass - stepSeconds } : { ...sand, sliding: 0, resting: heaps.restSeconds };
    }
    if (heap.sliding > 0) {
      const way = { x: heap.heading.x * heaps.speed * stepSeconds, y: heap.heading.y * heaps.speed * stepSeconds };
      return { ...heap, ...move(heap, stayNear(heap, way, monster.home, heaps.reach), heaps.size), sliding: heap.sliding - stepSeconds };
    }
    if (heap.resting > 0) return { ...heap, resting: heap.resting - stepSeconds };
    const angle = Math.atan2(player.y - heap.y, player.x - heap.x) + (random() - 0.5) * STRAY;
    return { ...heap, heading: { x: Math.cos(angle), y: Math.sin(angle) }, sliding: heaps.slideSeconds, resting: heaps.restSeconds * (0.8 + 0.5 * random()) };
  });
  return { ...monster, heaps: slid };
}

function stayNear(at: Point, way: Point, home: Point, reach: Point): Point {
  const isTooFar = (axis: 'x' | 'y'): boolean => Math.abs(at[axis] + way[axis] - home[axis]) > reach[axis] && Math.sign(way[axis]) === Math.sign(at[axis] - home[axis]);
  return { x: isTooFar('x') ? 0 : way.x, y: isTooFar('y') ? 0 : way.y };
}

/** Only sliding sand hurts. */
export function slidingHeaps({ heaps = [] }: MonsterState): readonly Point[] {
  return heaps.filter(({ sliding, glass }) => sliding > 0 && glass === undefined);
}
