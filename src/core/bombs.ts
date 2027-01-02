import { blastPlants } from './breakables';
import { traitsOf } from './bosses';
import { hitMonsters } from './combat';
import { DIRECTIONS, isSameTile, sceneAt, type Area, type Place, type Point } from './place';
import { partsOf } from './parts';
import { clearObstacles } from './obstacles';
import { currentSolid } from './puzzle';
import { meetBomb } from './train';
import type { GameEvent, GameState, SimulationConfig, StepResult } from './state';

/** Puts a bomb in front of the player, or at the feet if there is no room. Only one lies around at a time. */
export function placeBomb(state: GameState, config: SimulationConfig, place: Place): StepResult {
  if (state.bomb) return { state, events: [] };
  const { player } = state;
  const { x, y } = DIRECTIONS[player.facing];
  const ahead = { x: player.x + x * place.tileSize, y: player.y + y * place.tileSize };
  const isFree =
    sceneAt(place, ahead) === state.scene &&
    currentSolid(place, state)[Math.floor(ahead.y / place.tileSize)]?.[Math.floor(ahead.x / place.tileSize)] === false;
  const at = isFree ? ahead : { x: player.x, y: player.y };
  return {
    state: {
      ...state,
      player: { ...player, moving: false, pushing: 0, action: { tool: 'bombs', remaining: config.items.handSeconds } },
      bomb: { ...at, remaining: config.items.bombSeconds },
    },
    events: [{ type: 'bomb-placed', at }],
  };
}

/** When the time is up the bomb takes everything brittle around it along. The player is only pushed away. */
export function burnFuse(before: GameState, config: SimulationConfig, place: Place, stepSeconds: number): StepResult {
  if (!before.bomb) return { state: before, events: [] };
  const { state, bomb, isSwallowed } = meetBomb(before, before.bomb, config);
  const remaining = bomb.remaining - stepSeconds;
  if (remaining > 0) {
    return { state: { ...state, bomb: { ...bomb, remaining } }, events: isSwallowed ? [{ type: 'bomb-eaten', at: { x: bomb.x, y: bomb.y } }] : [] };
  }

  const { bombRadius, bombDamage } = config.items;
  const at = { x: bomb.x, y: bomb.y };
  const area: Area = { x: at.x - bombRadius, y: at.y - bombRadius, width: 2 * bombRadius, height: 2 * bombRadius };
  const events: GameEvent[] = [{ type: 'bomb-burst', at }];
  let next: GameState = { ...state, bomb: undefined };
  const apply = ({ state: after, events: more }: StepResult): void => {
    next = after;
    events.push(...more);
  };
  for (const monster of state.monsters) {
    if (!partsOf(monster, config).some((part) => distance(part, at) <= bombRadius)) continue;
    // Whoever swallows bombs feels nothing of one beside it, and nobody feels one below another cart.
    const isFelt = bomb.isEaten === true || (!traitsOf(monster, config).eatsBombs && distance(monster, at) <= bombRadius);
    apply(hitMonsters(next, [monster], awayFrom(at, monster), config, { damage: bombDamage, ...(isFelt && { by: 'bomb' }) }));
  }
  apply(clearObstacles(['boulder', 'boards'], next, area, place));
  apply(blastPlants(next, area, config, place));

  const { player } = next;
  if (distance(player, at) <= bombRadius) {
    const away = isSameTile(player, at, 1) ? opposite(DIRECTIONS[player.facing]) : awayFrom(at, player);
    const { action, ...idle } = player;
    next = {
      ...next,
      player: { ...(action ? idle : player), moving: false, pushing: 0, knock: { direction: away, remaining: config.combat.knockSeconds } },
    };
  }
  return { state: next, events };
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function awayFrom(from: Point, to: Point): Point {
  const length = distance(from, to) || 1;
  return { x: (to.x - from.x) / length, y: (to.y - from.y) / length };
}

function opposite({ x, y }: Point): Point {
  return { x: -x, y: -y };
}
