import { DIRECTIONS, type Point } from './place';
import type { Blade, BossPhase, MonsterState, MonsterTraits, SimulationConfig } from './state';

/** What a boss can do right now: its second phase changes some of its traits. */
export function traitsOf(
  { kind, phase }: Pick<MonsterState, 'kind' | 'phase'>,
  { combat }: Pick<SimulationConfig, 'combat'>,
): MonsterTraits & Partial<BossPhase> {
  const traits = combat.monsters[kind];
  return { ...traits, ...traits.phases?.[phase ?? 0] };
}

export function isBoss({ kind }: Pick<MonsterState, 'kind'>, { combat }: Pick<SimulationConfig, 'combat'>): boolean {
  return combat.monsters[kind].phases !== undefined;
}

/** Below the ground nothing touches it, and it touches nobody. */
export function isUnder(monster: MonsterState, config: Pick<SimulationConfig, 'combat'>): boolean {
  return monster.mood === 'walk' && traitsOf(monster, config).dives === true;
}

/** Its trick: the right thing at the right moment makes it helpless for a while. */
export function opensTo(monster: MonsterState, by: Blade | undefined, config: Pick<SimulationConfig, 'combat'>): boolean {
  if (monster.heaps) return false;
  return by !== undefined && traitsOf(monster, config).opensBy === by;
}

/** Nothing but the right thing at the right moment from the right side hurts it. */
export function isProof(monster: MonsterState, by: Blade | undefined, way: Point, config: Pick<SimulationConfig, 'combat'>): boolean {
  const { onlyBy, onlyWhile, onlyTowards } = traitsOf(monster, config);
  if (onlyBy !== undefined && onlyBy !== by) return true;
  if (onlyWhile !== undefined && onlyWhile !== monster.mood) return true;
  return onlyTowards !== undefined && way.x * DIRECTIONS[onlyTowards].x + way.y * DIRECTIONS[onlyTowards].y <= 0;
}

/** Only a helpless boss can be hurt, unless it has no trick of that kind. */
export function isClosed(monster: MonsterState, config: Pick<SimulationConfig, 'combat'>): boolean {
  return traitsOf(monster, config).opensBy !== undefined && monster.mood !== 'open';
}

export function open(monster: MonsterState, config: Pick<SimulationConfig, 'combat'>): MonsterState {
  return { ...monster, mood: 'open', chasing: true, remaining: traitsOf(monster, config).openSeconds ?? 0 };
}

/** The first phase ends at half of its health, whatever the last blow was worth. */
export function wound(monster: MonsterState, loss: number, config: Pick<SimulationConfig, 'combat'>): MonsterState {
  const { health, phases, restSeconds } = config.combat.monsters[monster.kind];
  const left = monster.health - loss;
  const remaining = monster.remaining - (traitsOf(monster, config).wakeSeconds ?? 0);
  if (!phases || monster.phase === 1 || left > health / 2) return { ...monster, health: left, remaining };
  // It falls out of its cart.
  return { ...monster, ride: undefined, carts: undefined, ball: undefined, health: health / 2, phase: 1, mood: 'rest', chasing: false, remaining: restSeconds };
}

/** Where its mirror images stand, and itself among them. */
export function spotsOf({ home, ...monster }: MonsterState, config: Pick<SimulationConfig, 'combat'>): readonly Point[] {
  return (traitsOf(monster, config).blinks ?? []).map(({ x, y }) => ({ x: home.x + x, y: home.y + y }));
}
