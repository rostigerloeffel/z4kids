import { traitsOf } from './bosses';
import type { Point } from './place';
import type { MonsterState, SimulationConfig } from './state';
import { isInTunnel } from './train';

/** Everywhere a monster can be hit. One that has fallen into pieces is only there where they lie, a train only outside of its tunnels. */
export function partsOf(monster: MonsterState, config: Pick<SimulationConfig, 'combat'>): readonly Point[] {
  if (monster.heaps) return monster.heaps;
  if (monster.ball) return [monster.ball];
  const parts = [monster, ...(monster.carts ?? [])];
  const { train } = traitsOf(monster, config);
  return train ? parts.filter((part) => !isInTunnel(monster, part, train)) : parts;
}
