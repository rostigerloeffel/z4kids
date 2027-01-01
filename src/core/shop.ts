import { isShield } from './gear';
import type { Place, Ware } from './place';
import { receive } from './puzzle';
import { isAhead } from './reach';
import type { GameState, SimulationConfig, StepResult } from './state';

type Customer = Pick<GameState, 'wardrobe' | 'gear' | 'containers'>;

/** Whatever the player owns has left the shop. A burnt shield and the next heart container are back. */
export function isSold({ wardrobe, gear, containers }: Customer, { content, restock }: Ware): boolean {
  switch (content.kind) {
    case 'costume':
      return wardrobe.owned.includes(content.piece);
    case 'gear':
      // Nobody needs a second shield.
      return isShield(content.gear) ? gear.owned.some(isShield) : gear.owned.includes(content.gear);
    case 'container':
      return containers >= (restock?.limit ?? 1);
  }
}

export function priceOf({ containers }: Pick<GameState, 'containers'>, { price, restock }: Ware): number {
  return price + (restock?.raise ?? 0) * containers;
}

export function isAffordable(state: Pick<GameState, 'score' | 'containers'>, ware: Ware): boolean {
  return state.score >= priceOf(state, ware);
}

/** Index of the ware in front of the player, otherwise -1. */
export function wareAhead(state: GameState, { wares }: Pick<Place, 'wares'>, { talk }: Pick<SimulationConfig, 'talk'>): number {
  return wares.findIndex((ware) => !isSold(state, ware) && isAhead(state.player, ware.position, talk));
}

/** One key press pays and hands over the ware, to wear at once. Without enough coins nothing is lost. */
export function buyWare(state: GameState, ware: Ware): StepResult {
  const { content, position: at } = ware;
  if (isSold(state, ware)) return { state, events: [] };
  if (!isAffordable(state, ware)) return { state, events: [{ type: 'ware-refused', at }] };
  return {
    state: receive({ ...state, score: state.score - priceOf(state, ware) }, content),
    events: [{ type: 'ware-bought', at, content }],
  };
}
