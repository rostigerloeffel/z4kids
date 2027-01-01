import { BALANCING } from '../../content/balancing';
import { TILE_SIZE } from '../../content/world/assemble';
import type { MonsterKind } from '../../core/place';

/** Above everybody and also above the dark. */
export const TOP_DEPTH = 100_002;

/**
 * Whoever stands further down covers what stands further up. Trees, bushes and chests are sorted by their
 * lower edge, so everybody who moves has to be as well: their position is the center of the hit area.
 */
function standing(y: number, size: number): number {
  return y + size / 2;
}

/** For the hero, villagers and what flies at their height. */
export function figureDepth(y: number): number {
  return standing(y, BALANCING.playerSize);
}

/** Also above the bush or flower an insect sits on, which is sorted by the lower edge of its tile. */
export function insectDepth(y: number): number {
  return standing(y, TILE_SIZE) + 1;
}

export function monsterDepth(kind: MonsterKind, y: number): number {
  return standing(y, BALANCING.combat.monsters[kind].size);
}
