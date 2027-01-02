import { traitsOf } from './bosses';
import type { Point } from './place';
import type { Heap, HeapTraits, MonsterState, SimulationConfig } from './state';

/** How far a heap may miss the player, in radians. So they never come as one. */
const STRAY = 0.9;
/** Time to see that all flags are gone before new ones appear. */
const NEW_FLAGS_SECONDS = 1.2;
/** So much faster they get with every flag that is gone. */
const HURRY = 0.2;
/** A new round begins with a moment to look around. */
const FIRST_REST = 1.2;

/** It falls apart evenly to all sides. The heaps slide outwards by themselves. */
export function fallApart({ x, y }: Point, { count, restSeconds, slideSeconds }: HeapTraits): readonly Heap[] {
  return Array.from({ length: count }, (_, index) => {
    const angle = Math.PI / 2 + (index * 2 * Math.PI) / count;
    return { x, y, heading: { x: Math.cos(angle), y: Math.sin(angle) }, sliding: slideSeconds, resting: restSeconds * (1 + index / count) + FIRST_REST };
  });
}

/** They slide towards the player one after the other. Without a flag they keep still, and the others hurry up. */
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
  // The sand flies apart, so that they are not caught together right away.
  if (monster.heaps.every(({ burntFor = 0 }) => burntFor > NEW_FLAGS_SECONDS)) {
    return { ...monster, heaps: monster.heaps.flatMap(({ x, y }, index) => fallApart({ x, y }, heaps).slice(index, index + 1)) };
  }
  const speed = heaps.speed * (1 + HURRY * monster.heaps.filter(isBare).length);
  const slid = monster.heaps.map((heap): Heap => {
    if (isBare(heap)) return { ...heap, sliding: 0, burntFor: (heap.burntFor ?? 0) + stepSeconds };
    if (heap.sliding > 0) {
      const way = { x: heap.heading.x * speed * stepSeconds, y: heap.heading.y * speed * stepSeconds };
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

/** Its flag is gone. */
export function isBare({ burntFor }: Heap): boolean {
  return burntFor !== undefined;
}

/** Only sliding sand hurts. */
export function slidingHeaps({ heaps = [] }: MonsterState): readonly Point[] {
  return heaps.filter((heap) => heap.sliding > 0 && !isBare(heap));
}
