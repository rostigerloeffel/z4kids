import { isSameTile, type Place, type Point } from './place';
import type { GameState } from './state';

/** Tiles that roaming villagers stand on or are about to enter. The others are part of `solid`. */
export function villagerTiles(place: Place, state: Pick<GameState, 'villagers'>): Point[] {
  return state.villagers.flatMap((villager, index) => {
    if (!place.villagers[index]?.roams) return [];
    const { target } = villager;
    return target && !isSameTile(villager, target, place.tileSize) ? [villager, target] : [villager];
  });
}
