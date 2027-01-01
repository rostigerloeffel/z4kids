import type { Place, Ware } from './place';
import { isAhead } from './reach';
import type { GameState, SimulationConfig, StepResult } from './state';
import { addPiece } from './wardrobe';

/** Every piece exists once: whatever the player owns has left the shop. */
export function isSold({ wardrobe }: Pick<GameState, 'wardrobe'>, { piece }: Ware): boolean {
  return wardrobe.owned.includes(piece);
}

export function isAffordable({ score }: Pick<GameState, 'score'>, { price }: Ware): boolean {
  return score >= price;
}

/** Index of the ware in front of the player, otherwise -1. */
export function wareAhead(state: GameState, { wares }: Pick<Place, 'wares'>, { talk }: Pick<SimulationConfig, 'talk'>): number {
  return wares.findIndex((ware) => !isSold(state, ware) && isAhead(state.player, ware.position, talk));
}

/** One key press pays and puts the piece on. Without enough coins nothing is lost. */
export function buyWare(state: GameState, ware: Ware): StepResult {
  const { piece, price, position: at } = ware;
  if (isSold(state, ware)) return { state, events: [] };
  if (!isAffordable(state, ware)) return { state, events: [{ type: 'ware-refused', at, piece }] };
  return {
    state: { ...state, score: state.score - price, wardrobe: addPiece(state.wardrobe, piece) },
    events: [{ type: 'ware-bought', at, piece }],
  };
}
