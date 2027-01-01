import { contains, type Condition, type Place, type Villager } from './place';
import type { GameEvent, GameState, SimulationConfig, StepResult } from './state';

type Progress = Pick<GameState, 'gear' | 'bag' | 'pulled' | 'deeds'>;

export function isMet(condition: Condition, { gear, bag, pulled, deeds }: Progress): boolean {
  switch (condition.by) {
    case 'gear':
      return gear.owned.includes(condition.gear);
    case 'goods':
      return (bag[condition.kind] ?? 0) > 0;
    case 'switches':
      return condition.switches.every((index) => pulled[condition.place]?.includes(index) ?? false);
    case 'deed':
      return deeds.includes(condition.deed);
  }
}

/** Turned to stone: it neither moves nor talks. */
export function isStone({ stone }: Villager, state: Progress): boolean {
  if (!stone) return false;
  return (!stone.since || isMet(stone.since, state)) && !isMet(stone.until, state);
}

/** Does somebody wait for something right now? */
export function isAsking({ id, quest }: Villager, state: Progress & Pick<GameState, 'helped'>): boolean {
  return quest !== undefined && !state.helped.includes(id) && (!quest.since || isMet(quest.since, state));
}

/** Some only turn up later or leave again. */
export function isThere({ stays }: Villager, state: Progress): boolean {
  if (!stays) return true;
  return (!stays.from || isMet(stays.from, state)) && !(stays.until && isMet(stays.until, state));
}

export function addDeed(state: GameState, deed: string): GameState {
  return state.deeds.includes(deed) ? state : { ...state, deeds: [...state.deeds, deed] };
}

/** Indices of the monsters that stay away forever once they are defeated. */
export function goneMonsters(place: Place, deeds: readonly string[]): number[] {
  return place.monsters.flatMap(({ deed }, index) => (deed !== undefined && deeds.includes(deed) ? [index] : []));
}

/** Remembers a great victory and the arrival at a spot where the story goes on. */
export function noteDeeds(state: GameState, config: SimulationConfig, place: Place): StepResult {
  const events: GameEvent[] = [];
  let next = state;
  for (const index of state.defeated) {
    const { deed, position } = place.monsters[index] ?? {};
    if (deed === undefined || !position || next.deeds.includes(deed)) continue;
    next = addDeed(next, deed);
    events.push({ type: 'deed-done', deed, at: position, how: 'victory' });
  }
  const { player } = next;
  for (const { deed, place: where, area, needs, isCurse } of config.story?.visits ?? []) {
    const isNew = where === next.place && !next.deeds.includes(deed) && contains(area, player);
    if (!isNew || !needs.every((need) => isMet(need, next))) continue;
    // Whatever has happened gets a moment before somebody talks about it.
    next = { ...addDeed(next, deed), quiet: 0 };
    events.push({ type: 'deed-done', deed, at: { x: player.x, y: player.y }, how: isCurse ? 'curse' : 'visit' });
  }
  return { state: next, events };
}
