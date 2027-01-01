import { isUnder } from './bosses';
import { harmPlayer, hitMonsters } from './combat';
import { contains, touches, type Place, type Point } from './place';
import { currentSolid } from './puzzle';
import { holdOff, isGuarded } from './shield';
import type { GameEvent, GameState, MonsterState, Shot, SimulationConfig, StepResult } from './state';

/** Thrown back it is faster, so that it arrives before a witch has jumped away. */
const RETURN_SPEED = 2;

function rangeOf(kind: MonsterState['kind'], { combat }: SimulationConfig): number {
  return combat.monsters[kind].shotRange ?? combat.shotRange;
}

/** What a monster throws flies straight to where the player stood. */
export function aimShot(
  { x, y, kind }: MonsterState,
  target: Point,
  id: number,
  isHot: boolean,
  config: SimulationConfig,
): Shot {
  const length = Math.hypot(target.x - x, target.y - y) || 1;
  const heading = { x: (target.x - x) / length, y: (target.y - y) / length };
  return { id, from: kind, x, y, heading, isHot, range: rangeOf(kind, config) };
}

export function flyShots(state: GameState, config: SimulationConfig, place: Place, stepSeconds: number): StepResult {
  if (state.shots.length === 0) return { state, events: [] };
  const { shotSpeed, shotSize, playerHitSize, monsters } = config.combat;
  const solid = currentSolid(place, state);
  const area = place.scenes[state.scene];
  const events: GameEvent[] = [];
  let next: GameState = { ...state, shots: [] };

  for (const shot of state.shots) {
    const distance = shotSpeed * (shot.isReturned ? RETURN_SPEED : 1) * stepSeconds;
    const moved = {
      ...shot,
      x: shot.x + shot.heading.x * distance,
      y: shot.y + shot.heading.y * distance,
      range: shot.range - distance,
    };
    const at = { x: moved.x, y: moved.y };
    if (shot.isReturned) {
      const target = next.monsters.find(
        (monster) => monster.mood !== 'heap' && !isUnder(monster, config) && touches(monster, monsters[monster.kind].size, moved, shotSize),
      );
      if (target) {
        const hit = hitMonsters(next, [target], shot.heading, config, { damage: 1, by: 'shot' });
        next = hit.state;
        events.push(...hit.events);
        continue;
      }
    } else if (touches(moved, shotSize, next.player, playerHitSize)) {
      const isHeld = isGuarded(next, { x: -shot.heading.x, y: -shot.heading.y });
      if (isHeld && next.gear.shield === 'mirror') {
        const heading = { x: -shot.heading.x, y: -shot.heading.y };
        next = { ...next, shots: [...next.shots, { ...shot, heading, range: rangeOf(shot.from, config), isReturned: true }] };
        events.push({ type: 'shot-returned', at });
        continue;
      }
      const result = isHeld ? holdOff(next, at, shot.isHot, config) : harmPlayer(next, shot.heading, config);
      next = result.state;
      events.push(...result.events);
      // After a hit nothing hurts for a moment, then it flies on.
      if (result.events.length > 0) continue;
    }
    const [column, row] = [Math.floor(at.x / place.tileSize), Math.floor(at.y / place.tileSize)];
    const isStopped = (solid[row]?.[column] ?? true) && !(place.low[row]?.[column] ?? false);
    if (isStopped || moved.range <= 0) events.push({ type: 'shot-stopped', at });
    else if (area && contains(area, at)) next = { ...next, shots: [...next.shots, moved] };
  }
  return { state: next, events };
}
