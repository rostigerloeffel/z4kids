import { SHEETS as ARMM1998 } from './armm1998';
import { SHEETS as Z4KIDS } from './z4kids';

/** All images the game loads. */
export const SHEETS = { ...ARMM1998, ...Z4KIDS } as const;

export type SheetName = keyof typeof SHEETS;

/** Outdoor worlds share the same objects, each in its own colors. */
export function sheetOf(prop: SheetName, map: SheetName): SheetName {
  return prop === 'overworld' && (map === 'snow' || map === 'desert' || map === 'autumn') ? map : prop;
}
