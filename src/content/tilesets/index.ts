import { SHEETS as ARMM1998 } from './armm1998';
import { SHEETS as Z4KIDS } from './z4kids';

/** Alle Bilder, die das Spiel lädt. */
export const SHEETS = { ...ARMM1998, ...Z4KIDS } as const;

export type SheetName = keyof typeof SHEETS;

/** Außenwelten benutzen dieselben Gegenstände, jede in ihren Farben. */
export function sheetOf(prop: SheetName, map: SheetName): SheetName {
  return prop === 'overworld' && (map === 'snow' || map === 'desert' || map === 'autumn') ? map : prop;
}
