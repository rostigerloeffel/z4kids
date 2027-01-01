import { isBoss } from './bosses';
import type { MonsterKind } from './place';
import type { GameState, Kills, SimulationConfig } from './state';

export function countKill(kills: Kills, kind: MonsterKind): Kills {
  return { ...kills, [kind]: (kills[kind] ?? 0) + 1 };
}

/** Whoever has defeated a kind often enough needs one blow less for it. Bosses never come back, so nobody gets used to them. */
export function isMastered(
  { kills }: Pick<GameState, 'kills'>,
  kind: MonsterKind,
  config: Pick<SimulationConfig, 'combat'>,
): boolean {
  return !isBoss({ kind }, config) && (kills[kind] ?? 0) >= config.combat.masteryAfter;
}

/** Whoever falls with the first blow anyway cannot fall any sooner. Once mastered, it always leaves a heart or a coin instead. */
export function isGenerous(
  state: Pick<GameState, 'kills'>,
  kind: MonsterKind,
  config: Pick<SimulationConfig, 'combat'>,
): boolean {
  return config.combat.monsters[kind].health < 2 && isMastered(state, kind, config);
}

/** Bosses from before the book was there are gone forever, but the story remembers them. */
export function withBosses(kills: Kills, deeds: readonly string[], { places }: Pick<SimulationConfig, 'places'>): Kills {
  const known = Object.values(places).flatMap((place) =>
    (place?.monsters ?? []).flatMap(({ kind, deed }) =>
      deed !== undefined && deeds.includes(deed) && !kills[kind] ? [[kind, 1] as const] : [],
    ),
  );
  return { ...kills, ...Object.fromEntries(known) };
}
