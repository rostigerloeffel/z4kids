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

/** Its trick: the right thing at the right moment makes it helpless for a while. */
export function opensTo(monster: MonsterState, by: Blade | undefined, config: Pick<SimulationConfig, 'combat'>): boolean {
  if (monster.heaps || monster.outburst || monster.ride?.isWary) return false;
  return by !== undefined && traitsOf(monster, config).opensBy === by;
}

/** Nothing but the right thing at the right moment from the right side hurts it. */
export function isProof(monster: MonsterState, by: Blade | undefined, way: Point, config: Pick<SimulationConfig, 'combat'>): boolean {
  if (monster.outburst) return true;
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

/** Rounds of the current phase that are still to be won. */
export function roundsLeft(monster: Pick<MonsterState, 'kind' | 'phase' | 'health'>, config: Pick<SimulationConfig, 'combat'>): number {
  const { floor, size } = roundOf(monster, config);
  return Math.ceil((monster.health - floor) / size);
}

function roundOf(monster: Pick<MonsterState, 'kind' | 'phase'>, config: Pick<SimulationConfig, 'combat'>): { readonly floor: number; readonly size: number } {
  const half = config.combat.monsters[monster.kind].health / 2;
  return { floor: monster.phase === 1 ? 0 : half, size: half / (traitsOf(monster, config).rounds ?? 1) };
}

/** A blow is never worth more than what is left of the round. */
export function lossOf(monster: MonsterState, loss: number, config: Pick<SimulationConfig, 'combat'>): number {
  const { floor, size } = roundOf(monster, config);
  return Math.min(loss, monster.health - floor - (roundsLeft(monster, config) - 1) * size);
}

/** With the last round the phase ends, with every other one it breaks free. */
export function wound(monster: MonsterState, blow: number, config: Pick<SimulationConfig, 'combat'>): MonsterState {
  const { rounds, outburst, train, restSeconds } = traitsOf(monster, config);
  const health = monster.health - lossOf(monster, blow, config);
  const { floor } = roundOf(monster, config);
  if (health <= floor) {
    // It falls out of its cart.
    return { ...monster, ride: undefined, carts: undefined, ball: undefined, cups: undefined, health, phase: 1, mood: 'rest', chasing: false, remaining: restSeconds };
  }
  const wounded = { ...monster, health };
  if (rounds === undefined || roundsLeft(wounded, config) === roundsLeft(monster, config)) return wounded;
  // On rails it just drives on.
  if (train) return { ...wounded, remaining: 0, ...(monster.ride && { ride: { ...monster.ride, isWary: true } }) };
  return {
    ...wounded, ball: undefined, mood: 'rest', chasing: false, remaining: restSeconds,
    ...(outburst && { outburst: { warning: outburst.warnSeconds, elapsed: 0, drops: [] } }),
  };
}

/** Where its mirror images stand, and itself among them. */
export function spotsOf({ home, ...monster }: MonsterState, config: Pick<SimulationConfig, 'combat'>): readonly Point[] {
  return (traitsOf(monster, config).blinks ?? []).map(({ x, y }) => ({ x: home.x + x, y: home.y + y }));
}
