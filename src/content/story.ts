import type { Condition, GearKind, GoodsKind, Place, Point } from '../core/place';
import type { Chapter, Story } from '../core/state';
import type { PersonId } from './people';
import { areaOf } from './world';

/** The little light that helps whoever gets stuck. */
export const GUIDE_NAME = 'Funkel';

/**
 * What the companion says. A text fills two lines at most, placeholders become pictures as in `people.ts`.
 */
export const STORY_LINES = {
  thunder: 'Was war das...? Ich schaue mal oben im Saal nach Lina.',
  hello: 'Psst! Ich bin Funkel, das Licht aus dem Schloss.',
  curse: 'Hexe Esmeralda war da! Alle sind aus Stein, auch deine Schwester Lina.',
  spared: 'Dich hat ihr Zauber im Keller nicht gefunden. Nur du kannst helfen!',
  helper: 'Kräuterfrau Mila im Dorf weiß Rat. Im Keller ist ein Geheimgang!',
  follow: 'Kommst du nicht weiter? Bleib kurz stehen, dann helfe ich dir.',
  axe: '{heartleaf} wächst im tiefen Wald. Da sitzt auch ein Holzfäller fest!',
  bow: 'Mit {axe} kommen wir in die Wurzelhöhle. Dort liegt {bow}',
  heartleaf: 'Tief in der Höhle wächst {heartleaf} Aber jemand passt darauf auf.',
  dog: '{heartleaf} glüht ganz warm! Ob es Linas Hund am Schloss weckt?',
  proof: 'Es wirkt! Flocke ist wach. Dann klappt es auch bei Lina!',
  bombs: '{fireflower} blüht in der Wüste. Ein Baum am Strand hilft dir.',
  fire: 'Jetzt sprengen wir den Tempel frei! Darin liegt {fire}',
  fireflower: '{fireflower} Ich rieche sie schon! Mach Licht im Tempel.',
  revenge: 'Oh nein! Esmeralda weiß vom Trank. Nun ist auch das Dorf aus Stein!',
  flames: 'Nur {springdrop} fehlt noch. Im Schnee sind alle Feuer aus.',
  hook: 'Das Tor ist offen! Im Eistempel liegt {hook}',
  springdrop: '{springdrop} liegt hinter dem schwarzen Wasser. Flieg hinüber!',
  brew: 'Wir haben alles! Mila ist aus Stein. Also braust du den Trank selbst.',
  wake: 'Schnell, weck zuerst Mila!',
  knight: 'Zum Schloss! {hook} bringt uns über den Graben. Weck die Ritterin!',
  mirror: 'Die Waffenkammer ist offen! Hol dir {mirror}',
  tower: 'Oben im Turm wartet Esmeralda. Hab keine Angst, ich bin bei dir!',
  witch: 'Lenk mit {mirror} das Licht nach oben. Dann wirf ihren Zauber zurück!',
  lina: 'Geschafft! Die Hexe ist aus Stein. Nun weck Lina!',
  peace: 'Ein Tropfen ist noch da. Die Hexe sieht traurig aus, findest du nicht?',
  party: 'Komm, wir holen alle zusammen. Lina wartet im Saal!',
  feast: 'Alle sind wach, und keiner ist allein. Danke, du Held!',
  wander: 'Ich bleibe bei dir. Es gibt noch viel zu entdecken!',
} as const;

/** What the hero thinks without the companion. */
const THOUGHTS: readonly StoryLine[] = ['thunder'];
const HERO_NAME = 'Du';

export function speakerOf(line: StoryLine): string {
  return THOUGHTS.includes(line) ? HERO_NAME : GUIDE_NAME;
}

export type StoryLine = keyof typeof STORY_LINES;

export function isStoryLine(name: string): name is StoryLine {
  return Object.hasOwn(STORY_LINES, name);
}

/** What a chapter is about. The places know where it is. */
type Aim =
  | { readonly gear: GearKind }
  | { readonly goods: GoodsKind }
  /** A step with somebody, or the victory over a boss. */
  | { readonly deed: string; readonly who?: PersonId }
  | { readonly torchesOf: string };

interface Step {
  readonly aim: Aim;
  readonly lines: readonly StoryLine[];
  readonly isThought?: boolean;
}

/**
 * In this order every step is possible with nothing but the ones before it, `story.test.ts` checks that.
 * Every land follows the same chain: help somebody, get a tool, find gear in the dungeon, win an ingredient.
 */
const STEPS: readonly Step[] = [
  // The feast. Nobody explains anything, the companion only turns up afterwards. After the lightning the hero wonders.
  { aim: { deed: 'hide', who: 'lina' }, lines: [] },
  { aim: { deed: 'curse' }, lines: [] },
  { aim: { deed: 'funkel', who: 'lina' }, lines: ['thunder'], isThought: true },
  { aim: { deed: 'mila', who: 'mila' }, lines: ['helper', 'follow'] },
  // Forest
  { aim: { gear: 'axe' }, lines: ['axe'] },
  { aim: { gear: 'bow' }, lines: ['bow'] },
  { aim: { goods: 'heartleaf' }, lines: ['heartleaf'] },
  { aim: { deed: 'dog', who: 'flocke' }, lines: ['dog'] },
  // Desert
  { aim: { gear: 'bombs' }, lines: ['proof', 'bombs'] },
  { aim: { gear: 'fire' }, lines: ['fire'] },
  { aim: { goods: 'fireflower' }, lines: ['fireflower'] },
  // Snow
  { aim: { torchesOf: 'snow' }, lines: ['revenge', 'flames'] },
  { aim: { gear: 'hook' }, lines: ['hook'] },
  { aim: { goods: 'springdrop' }, lines: ['springdrop'] },
  // Castle
  { aim: { deed: 'brew', who: 'kettle' }, lines: ['brew'] },
  { aim: { deed: 'wake', who: 'mila' }, lines: ['wake'] },
  { aim: { deed: 'knight', who: 'runa' }, lines: ['knight'] },
  { aim: { gear: 'mirror' }, lines: ['mirror'] },
  { aim: { deed: 'witch', who: 'statue' }, lines: ['tower', 'witch'] },
  { aim: { deed: 'lina', who: 'lina' }, lines: ['lina'] },
  { aim: { deed: 'peace', who: 'statue' }, lines: ['peace'] },
  { aim: { deed: 'party', who: 'lina' }, lines: ['party'] },
];

const HALF_TILE = 8;

type Places = Readonly<Partial<Record<string, Place>>>;

/** The places know where everything lies, so the story follows when a chest moves. */
export function storyIn(places: Places): Story {
  const cellar = areaOf('castle-cellar');
  const hall = areaOf('castle-hall');
  const visits: Story['visits'] = [
    // Deep in the cellar between the barrels, so that one has really hidden.
    { deed: 'curse', ...cellar, area: { x: cellar.area.x + 128, y: cellar.area.y + 112, width: 96, height: 96 }, needs: [{ by: 'deed', deed: 'hide' }], isCurse: true },
    { deed: 'funkel', ...hall, needs: [{ by: 'deed', deed: 'curse' }] },
  ];
  const chapters = STEPS.map(({ aim, lines, isThought }): Chapter => {
    const details = { lines, ...('who' in aim && { who: aim.who }), ...(isThought && { isThought }) };
    const visit = 'deed' in aim && visits.find(({ deed }) => deed === aim.deed);
    if (visit) {
      const { x, y, width, height } = visit.area;
      return { id: visit.deed, goal: { by: 'deed', deed: visit.deed }, place: visit.place, position: { x: x + width / 2 + HALF_TILE, y: y + height / 2 + HALF_TILE }, ...details };
    }
    for (const [place, content] of Object.entries(places)) {
      const spot = content && find(aim, place, content);
      if (spot) return { ...spot, place, ...details };
    }
    throw new Error(`Nothing in the world belongs to ${JSON.stringify(aim)}.`);
  });
  return {
    intro: ['hello', 'curse', 'spared'],
    chapters,
    epilogue: ['feast', 'wander'],
    quietSeconds: 1.6,
    visits,
  };
}

function find(aim: Aim, id: string, place: Place): { id: string; goal: Condition; position: Point } | undefined {
  if ('gear' in aim) {
    const { gear } = aim;
    const chest = place.chests.find(({ content }) => content.kind === 'gear' && content.gear === gear);
    return chest && { id: gear, goal: { by: 'gear', gear }, position: chest.position };
  }
  if ('goods' in aim) {
    const { goods: kind } = aim;
    const item = place.goods.find((other) => other.kind === kind);
    return item && { id: kind, goal: { by: 'goods', kind }, position: item.position };
  }
  if ('torchesOf' in aim) {
    const switches = place.switches.flatMap(({ kind }, index) => (kind === 'torch' ? [index] : []));
    const first = place.switches[switches[0] ?? -1];
    if (id !== aim.torchesOf || !first) return undefined;
    return { id: 'flames', goal: { by: 'switches', place: id, switches }, position: first.position };
  }
  const { deed } = aim;
  const monster = place.monsters.find((other) => other.deed === deed);
  const villager = place.villagers.find(({ encounters = [] }) => encounters.some((other) => other.deed === deed));
  // A boss may stand between two tiles, the way leads from tile to tile.
  const middle = (at: number): number => (Math.floor(at / place.tileSize) + 0.5) * place.tileSize;
  const position = monster ? { x: middle(monster.position.x), y: middle(monster.position.y) } : villager?.position;
  return position && { id: deed, goal: { by: 'deed', deed }, position };
}
