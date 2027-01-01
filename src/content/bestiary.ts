import type { MonsterKind } from '../core/place';
import type { SheetName } from './tilesets';
import { HAUNT_FRAMES, LANDSCAPE_FRAMES, WATER_FRAMES } from './tilesets/z4kids';

/** Where monsters live, as a child would say it. */
export const HAUNTS = {
  meadow: { name: 'Wiese' },
  forest: { name: 'Wald' },
  beach: { name: 'Strand' },
  mountains: { name: 'Berge' },
  snow: { name: 'Schnee' },
  desert: { name: 'Wüste' },
  cave: { name: 'Höhle' },
  mine: { name: 'Mine' },
  'sea-cave': { name: 'Strandhöhle' },
  'root-cave': { name: 'Wurzelhöhle' },
  'sand-temple': { name: 'Sandtempel' },
  'ice-temple': { name: 'Eistempel' },
  castle: { name: 'Schloss' },
} as const;

export type Haunt = keyof typeof HAUNTS;

/** What the book tells about a monster. */
export interface MonsterCard {
  readonly id: MonsterKind;
  readonly name: string;
  readonly story: string;
  /** Where it is easy to find, at most two. It may live elsewhere as well. */
  readonly haunts: readonly Haunt[];
}

/** In the order of the book: about as a child meets them, the bosses last. */
export const BESTIARY = [
  { id: 'slime', name: 'Wabbel', haunts: ['meadow', 'cave'], story: 'Hüpft gern in Pfützen. Am Bauch ist er kitzlig.' },
  { id: 'log', name: 'Schnarchholz', haunts: ['forest', 'snow'], story: 'Sieht aus wie ein Baumstumpf. Psst, es schläft!' },
  { id: 'crab', name: 'Zwickkrabbe', haunts: ['beach'], story: 'Kann nur seitwärts laufen. Alle anderen laufen falsch!' },
  { id: 'stoneling', name: 'Steinling', haunts: ['mountains', 'mine'], story: 'Rennt immer geradeaus. Bremsen hat er nie gelernt.' },
  { id: 'bat', name: 'Flattermaus', haunts: ['cave', 'mine'], story: 'Schläft mit dem Kopf nach unten. Licht mag sie nicht.' },
  { id: 'frostling', name: 'Frostling', haunts: ['snow', 'cave'], story: 'Rutscht den ganzen Tag. Zum Frühstück gibt es Eis.' },
  { id: 'scorpion', name: 'Skorpion', haunts: ['desert'], story: 'Ist schnell und stolz. Er putzt jeden Tag den Stachel.' },
  { id: 'ember', name: 'Glutling', haunts: ['mine'], story: 'Wirft mit heißer Glut. Ein Schild aus Holz verbrennt!' },
  { id: 'rattler', name: 'Klapperer', haunts: ['sand-temple'], story: 'Fällt um und steht wieder auf. Hämmer mag er nicht.' },
  { id: 'treant', name: 'Brummbaum', haunts: ['root-cave'], story: 'Er wollte nur schlafen. Da hat ihn jemand geweckt.' },
  { id: 'hermit', name: 'Truhenkrabbe', haunts: ['sea-cave'], story: 'Ihr Haus war zu klein. Da zog sie in eine Truhe.' },
  { id: 'golem', name: 'Sandburg', haunts: ['sand-temple'], story: 'Kinder haben sie gebaut. Dann ist sie aufgewacht.' },
  { id: 'yeti', name: 'Schneemann', haunts: ['ice-temple'], story: 'Er wollte nie schmelzen. Darum wohnt er im Eis.' },
  { id: 'engine', name: 'Glutlok', haunts: ['mine'], story: 'Ihre Schienen sind weg. Nun fährt sie, wohin sie will.' },
  { id: 'witch', name: 'Hexe Esmeralda', haunts: ['castle'], story: 'Niemand lud sie zum Fest ein. Das machte sie traurig.' },
] as const satisfies readonly MonsterCard[];

/** The picture of a place. What the other books know as well looks the same there. */
export const HAUNT_SYMBOLS: Readonly<Record<Haunt, { readonly sheet: SheetName; readonly frame: number }>> = {
  meadow: { sheet: 'insects', frame: LANDSCAPE_FRAMES.meadow },
  forest: { sheet: 'insects', frame: LANDSCAPE_FRAMES.forest },
  beach: { sheet: 'fishing', frame: WATER_FRAMES.sea },
  mountains: { sheet: 'haunts', frame: HAUNT_FRAMES.mountains },
  snow: { sheet: 'haunts', frame: HAUNT_FRAMES.snow },
  desert: { sheet: 'insects', frame: LANDSCAPE_FRAMES.desert },
  cave: { sheet: 'insects', frame: LANDSCAPE_FRAMES.cavern },
  mine: { sheet: 'haunts', frame: HAUNT_FRAMES.mine },
  'sea-cave': { sheet: 'fishing', frame: WATER_FRAMES.cave },
  'root-cave': { sheet: 'insects', frame: LANDSCAPE_FRAMES.cavern },
  'sand-temple': { sheet: 'haunts', frame: HAUNT_FRAMES['sand-temple'] },
  'ice-temple': { sheet: 'haunts', frame: HAUNT_FRAMES['ice-temple'] },
  castle: { sheet: 'haunts', frame: HAUNT_FRAMES.castle },
};
