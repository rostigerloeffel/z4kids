import { traitsOf } from './bosses';
import { hitMonsters } from './combat';
import { fallApart } from './heaps';
import type { Point } from './place';
import type { GameEvent, GameState, Heap, MonsterState, SimulationConfig, StepResult } from './state';

const BURST_DAMAGE = 2;

/** Fire turns a heap into glass for a while. Once all of them are glass at the same time, they burst. */
export function glazeHeaps(state: GameState, at: Point, radius: number, config: SimulationConfig): StepResult {
  const events: GameEvent[] = [];
  let next = state;
  for (const monster of state.monsters) {
    const { heaps: traits } = traitsOf(monster, config);
    if (!monster.heaps || !traits || monster.hurt) continue;
    const heaps = monster.heaps.map((heap): Heap => {
      if (Math.hypot(heap.x - at.x, heap.y - at.y) > radius + traits.size / 2) return heap;
      events.push({ type: 'heap-glazed', at: { x: heap.x, y: heap.y } });
      return { ...heap, glass: traits.glassSeconds };
    });
    const isWhole = heaps.every(({ glass }) => glass !== undefined);
    const glazed: MonsterState = { ...monster, heaps, ...(isWhole && { mood: 'open' as const }) };
    next = { ...next, monsters: next.monsters.map((one) => (one === monster ? glazed : one)) };
    if (!isWhole) continue;
    events.push(...heaps.map(({ x, y }): GameEvent => ({ type: 'glass-burst', at: { x, y } })));
    const hit = hitMonsters(next, [glazed], { x: 0, y: 0 }, config, { damage: BURST_DAMAGE });
    events.push(...hit.events);
    const again = (one: MonsterState): MonsterState => ({
      ...one,
      mood: 'rest',
      // The sand flies apart, so that they are not caught together right away.
      heaps: fallApart(monster, traits).map((sand, index) => ({ ...sand, x: heaps[index]?.x ?? sand.x, y: heaps[index]?.y ?? sand.y })),
    });
    next = { ...hit.state, monsters: hit.state.monsters.map((one) => (one.id === monster.id ? again(one) : one)) };
  }
  return { state: next, events };
}
