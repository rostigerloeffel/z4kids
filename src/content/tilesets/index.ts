import { SHEETS as ARMM1998 } from './armm1998';
import { CAVE_SHEETS, SHEETS as Z4KIDS, type CaveSheet } from './z4kids';

/** All images the game loads. */
export const SHEETS = { ...ARMM1998, ...Z4KIDS } as const;

export type SheetName = keyof typeof SHEETS;

export function isCave(sheet: SheetName): sheet is CaveSheet {
  return CAVE_SHEETS.some((cave) => cave === sheet);
}

/** Outdoor worlds and caves share the same objects, each in its own colors. */
export function sheetOf(prop: SheetName, map: SheetName): SheetName {
  if (prop === 'cave' && isCave(map)) return map;
  return prop === 'overworld' && (map === 'snow' || map === 'desert' || map === 'autumn') ? map : prop;
}
