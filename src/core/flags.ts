import { traitsOf } from './bosses';
import { hitMonsters } from './combat';
import { isBare } from './heaps';
import type { Point } from './place';
import type { GameEvent, GameState, Heap, MonsterState, SimulationConfig, StepResult } from './state';

/** Fire burns the flag of a heap, which stays put from then on. The last flag costs it blows, and after a while it raises new ones. */
export function burnFlags(state: GameState, at: Point, radius: number, config: SimulationConfig): StepResult {
  const events: GameEvent[] = [];
  let next = state;
  for (const monster of state.monsters) {
    const { heaps: traits } = traitsOf(monster, config);
    if (!monster.heaps || !traits || monster.hurt || monster.heaps.every(isBare)) continue;
    const heaps = monster.heaps.map((heap): Heap => {
      if (isBare(heap) || Math.hypot(heap.x - at.x, heap.y - at.y) > radius + traits.size / 2) return heap;
      events.push({ type: 'flag-burnt', at: { x: heap.x, y: heap.y } });
      return { ...heap, burntFor: 0 };
    });
    const isLast = heaps.every(isBare);
    const burnt: MonsterState = { ...monster, heaps, ...(isLast && { mood: 'open' as const }) };
    next = { ...next, monsters: next.monsters.map((one) => (one === monster ? burnt : one)) };
    if (!isLast) continue;
    const hit = hitMonsters(next, [burnt], { x: 0, y: 0 }, config, { damage: traits.damage });
    events.push(...hit.events);
    next = { ...hit.state, monsters: hit.state.monsters.map((one) => (one.id === monster.id ? { ...one, mood: 'rest' } : one)) };
  }
  return { state: next, events };
}
