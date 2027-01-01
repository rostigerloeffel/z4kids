import type { GearKind, Place } from '../core/place';
import type { Chapter, Story } from '../core/state';

/** The little light that helps whoever gets stuck. */
export const GUIDE_NAME = 'Funkel';

/**
 * What the companion says. A text fills two lines at most, placeholders become pictures as in `people.ts`.
 */
export const STORY_LINES = {
  hello: 'Hallo! Ich bin Funkel. Ich komme aus dem Licht im Schloss.',
  dark: 'Aber der Kristall dort leuchtet nicht mehr. Hilfst du mir?',
  follow: 'Kommst du nicht weiter? Bleib kurz stehen, dann helfe ich dir.',
  bow: 'Zuerst brauchen wir {bow} aus der Höhle am Bergsee.',
  boomerang: 'Am Strand ist eine Höhle. Irgendwo darin liegt {boomerang}',
  bombs: 'Hinter der Höhle liegt die Wüste. Dort gibt es {bombs}',
  hammer: 'Im Tempel in der Wüste liegt {hammer} Pass gut auf dich auf!',
  mirrorHint: 'Hier wartet auch {mirror} Dafür brauchen wir drei Zauberstäbe.',
  fire: 'Mit {bombs} kommen wir in den Stollen. Dort liegt {fire}',
  earth: 'Hinter dem Stollen ist es Herbst. In der Wurzelhöhle liegt {earth}',
  ice: 'Oben im Schnee liegt {ice} Aber Pflöcke versperren den Weg.',
  mirror: '{fire} {ice} {earth} Alle da! Nun holen wir {mirror} aus dem Wüstentempel.',
  light: 'Lenk mit {mirror} das Licht im Schloss auf den Kristall!',
  shine: 'Der Kristall leuchtet wieder! Danke, du bist ein Held!',
  wander: 'Ich bleibe bei dir. Es gibt noch viel zu entdecken!',
} as const;

export type StoryLine = keyof typeof STORY_LINES;

export function isStoryLine(name: string): name is StoryLine {
  return Object.hasOwn(STORY_LINES, name);
}

/** In this order every thing can be found with nothing but the ones before it, `story.test.ts` checks that. */
const FINDS: readonly { readonly gear: GearKind; readonly lines: readonly StoryLine[] }[] = [
  { gear: 'bow', lines: ['bow'] },
  { gear: 'boomerang', lines: ['boomerang'] },
  { gear: 'bombs', lines: ['bombs'] },
  { gear: 'hammer', lines: ['hammer'] },
  { gear: 'fire', lines: ['mirrorHint', 'fire'] },
  { gear: 'earth', lines: ['earth'] },
  { gear: 'ice', lines: ['ice'] },
  { gear: 'mirror', lines: ['mirror'] },
];

const CASTLE = 'castle-hall';

/** The places know where everything lies, so the story follows when a chest moves. */
export function storyIn(places: Readonly<Partial<Record<string, Place>>>): Story {
  const finds = FINDS.map(({ gear, lines }): Chapter => {
    for (const [place, { chests } = { chests: [] }] of Object.entries(places)) {
      const chest = chests.find(({ content }) => content.kind === 'gear' && content.gear === gear);
      if (chest) return { id: gear, goal: { by: 'gear', gear }, place, position: chest.position, lines };
    }
    throw new Error(`No chest holds "${gear}".`);
  });
  const switches = places[CASTLE]?.switches ?? [];
  const index = switches.findIndex(({ kind }) => kind === 'crystal');
  const crystal = switches[index];
  if (!crystal) throw new Error('The castle has no crystal.');
  return {
    intro: ['hello', 'dark', 'follow'],
    chapters: [
      ...finds,
      { id: 'light', goal: { by: 'switch', place: CASTLE, index }, place: CASTLE, position: crystal.position, lines: ['light'] },
    ],
    epilogue: ['shine', 'wander'],
    quietSeconds: 1.6,
  };
}
