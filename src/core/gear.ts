import type { GearKind, StaffKind, WeaponKind } from './place';
import type { GameState, Gear, StepResult } from './state';

export const STAFFS: readonly StaffKind[] = ['fire', 'ice', 'earth'];
const WEAPONS: readonly WeaponKind[] = ['sword'];

export function isStaff(item: GearKind | undefined): item is StaffKind {
  return STAFFS.some((staff) => staff === item);
}

/** Also tells apart what a damaged saved game claims. */
export function isGear(kind: unknown): kind is GearKind {
  return [...WEAPONS, ...STAFFS, 'bow'].some((known) => known === kind);
}

function isWeapon(kind: GearKind): kind is WeaponKind {
  return WEAPONS.some((weapon) => weapon === kind);
}

/** Adds something found. Whoever finds something wants to try it right away. */
export function own(gear: Gear, kind: GearKind): Gear {
  return wear(gear.owned.includes(kind) ? gear : { ...gear, owned: [...gear.owned, kind] }, kind);
}

/** Chooses something the player owns. The game may stand still meanwhile. */
export function equip(state: GameState, kind: GearKind): StepResult {
  const gear = wear(state.gear, kind);
  if (gear === state.gear) return { state, events: [] };
  return { state: { ...state, gear }, events: [{ type: 'gear-equipped', kind }] };
}

/** Back to the item that was chosen before, so the swap key always leads to what it shows. */
export function swapItem(state: GameState): StepResult {
  const { previousItem } = state.gear;
  return previousItem ? equip(state, previousItem) : { state, events: [] };
}

export function isWorn({ weapon, item }: Gear, kind: GearKind): boolean {
  return kind === weapon || kind === item;
}

function wear(gear: Gear, kind: GearKind): Gear {
  if (!gear.owned.includes(kind) || isWorn(gear, kind)) return gear;
  if (isWeapon(kind)) return { ...gear, weapon: kind };
  return { ...gear, item: kind, ...(gear.item && { previousItem: gear.item }) };
}
