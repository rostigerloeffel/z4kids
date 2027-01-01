import type { CostumeKind, CostumePiece, CostumeSlot } from './place';
import type { GameState, StepResult, Wardrobe } from './state';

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

/** Is there anything to choose from besides the first sword? */
export function hasChoice({ gear, wardrobe }: Pick<GameState, 'gear' | 'wardrobe'>): boolean {
  return gear.owned.length > 1 || wardrobe.owned.length > 0;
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
  return {
    state: { ...state, wardrobe: { ...wardrobe, worn } },
    events: [{ type: 'costume-changed', piece, isWorn }],
  };
}
