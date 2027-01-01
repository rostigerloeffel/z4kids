import { sceneAt, type Place, type Point } from './place';
import { currentSolid } from './puzzle';
import { isFreeWay } from './reach';
import type { GameState, Loot, SimulationConfig } from './state';
import { isDressedAs } from './wardrobe';

/** Is this coin of the place on its way to the player? */
export function isRolling({ loot }: Pick<GameState, 'loot'>, coin: Point): boolean {
  return loot.some(({ home }) => home === coin);
}

/**
 * Coins and hearts roll to a complete pirate, but never over water, chasms or through walls: those still need
 * the boomerang.
 */
export function rollLoot(state: GameState, config: SimulationConfig, place: Place, stepSeconds: number): GameState {
  if (!isDressedAs(state, 'pirate')) return state;
  const { player, scene } = state;
  const { lootReach, lootSpeed } = config.costumes;
  const distanceTo = ({ x, y }: Point): number => Math.hypot(player.x - x, player.y - y);
  const isNear = (at: Point): boolean => distanceTo(at) <= lootReach;
  const coins = (state.coins[state.place] ?? []).filter(
    (coin) => isNear(coin) && sceneAt(place, coin) === scene && !isRolling(state, coin),
  );
  if (coins.length === 0 && !state.loot.some(isNear)) return state;

  const solid = currentSolid(place, state);
  const isBlocked = ({ x, y }: Point): boolean =>
    solid[Math.floor(y / place.tileSize)]?.[Math.floor(x / place.tileSize)] ?? true;
  const canRoll = (at: Point): boolean => isNear(at) && isFreeWay(at, player, isBlocked);
  let { nextId } = state;
  const fresh = coins.filter(canRoll).map((home): Loot => ({ x: home.x, y: home.y, id: nextId++, kind: 'coin', home }));
  const loot = [...state.loot, ...fresh].map((item) => {
    if (item.kind === 'shield' || !canRoll(item)) return item;
    const distance = distanceTo(item);
    const share = distance === 0 ? 0 : Math.min(1, (lootSpeed * stepSeconds) / distance);
    return { ...item, x: item.x + (player.x - item.x) * share, y: item.y + (player.y - item.y) * share };
  });
  return { ...state, loot, nextId };
}
