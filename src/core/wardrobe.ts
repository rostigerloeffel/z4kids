import type { CostumeKind, CostumePiece, CostumeSlot } from './place';
import type { GameEvent, GameState, StepResult, Wardrobe } from './state';

export const COSTUMES: readonly CostumeKind[] = ['pirate', 'knight', 'ranger', 'wizard'];
export const COSTUME_SLOTS: readonly CostumeSlot[] = ['hat', 'top', 'trousers'];

/** In the clothes the hero has always had. */
export const PLAIN: Wardrobe = { owned: [], worn: {} };

export function pieceOf(kind: CostumeKind, slot: CostumeSlot): CostumePiece {
  return `${kind}-${slot}`;
}

export const COSTUME_PIECES: readonly CostumePiece[] = COSTUMES.flatMap((kind) =>
  COSTUME_SLOTS.map((slot) => pieceOf(kind, slot)),
);

/** Also tells apart what a damaged saved game claims. */
export function isCostumePiece(piece: unknown): piece is CostumePiece {
  return COSTUME_PIECES.some((known) => known === piece);
}

export function partsOf(piece: CostumePiece): { readonly kind: CostumeKind; readonly slot: CostumeSlot } {
  const [kind, slot] = piece.split('-') as [CostumeKind, CostumeSlot];
  return { kind, slot };
}

export function isWearing({ worn }: Wardrobe, piece: CostumePiece): boolean {
  const { kind, slot } = partsOf(piece);
  return worn[slot] === kind;
}

/** The costume of which the hero wears every piece. Only then it does more than look good. */
export function completeCostume({ worn }: Wardrobe): CostumeKind | undefined {
  return COSTUMES.find((kind) => COSTUME_SLOTS.every((slot) => worn[slot] === kind));
}

export function isDressedAs({ wardrobe }: Pick<GameState, 'wardrobe'>, kind: CostumeKind): boolean {
  return completeCostume(wardrobe) === kind;
}

/** Tells it once when the last missing piece is put on, no matter where it comes from. */
export function noticeCostume(before: GameState, after: GameState): readonly GameEvent[] {
  if (before.wardrobe === after.wardrobe) return [];
  const kind = completeCostume(after.wardrobe);
  const { x, y } = after.player;
  return kind && kind !== completeCostume(before.wardrobe) ? [{ type: 'costume-completed', at: { x, y }, kind }] : [];
}

/** Puts a new piece into the wardrobe without wearing it. */
export function keepPiece(wardrobe: Wardrobe, piece: CostumePiece): Wardrobe {
  return wardrobe.owned.includes(piece) ? wardrobe : { ...wardrobe, owned: [...wardrobe.owned, piece] };
}

/** Whoever gets something new wants to wear it right away. */
export function addPiece(wardrobe: Wardrobe, piece: CostumePiece): Wardrobe {
  const { kind, slot } = partsOf(piece);
  const kept = keepPiece(wardrobe, piece);
  return isWearing(kept, piece) ? kept : { ...kept, worn: { ...kept.worn, [slot]: kind } };
}

/** Puts on a piece the player owns. The worn one comes off, then the own clothes are back. */
export function changeCostume(state: GameState, piece: CostumePiece): StepResult {
  const { wardrobe } = state;
  if (!wardrobe.owned.includes(piece)) return { state, events: [] };
  const isWorn = !isWearing(wardrobe, piece);
  const { kind, slot } = partsOf(piece);
  const worn = { ...wardrobe.worn, [slot]: isWorn ? kind : undefined };
  const changed = { ...state, wardrobe: { ...wardrobe, worn } };
  return { state: changed, events: [{ type: 'costume-changed', piece, isWorn }, ...noticeCostume(state, changed)] };
}
