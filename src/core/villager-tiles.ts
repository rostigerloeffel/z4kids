import { isThere } from './deeds';
import { isSameTile, type Place, type Point } from './place';
import type { GameState } from './state';

/** Tiles of everybody who roams or comes and goes, also the ones about to be entered. The others are part of `solid`. */
export function villagerTiles(place: Place, state: GameState): Point[] {
  return state.villagers.flatMap((villager, index) => {
    const person = place.villagers[index];
    if (!person || !(person.roams || person.stays) || !isThere(person, state)) return [];
    // Whoever turns up right where the player stands is only in the way once the player has left.
    if (person.stays && isSameTile(villager, state.player, place.tileSize)) return [];
    const { target } = villager;
    return target && !isSameTile(villager, target, place.tileSize) ? [villager, target] : [villager];
  });
}
