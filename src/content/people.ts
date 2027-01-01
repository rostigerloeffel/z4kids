import type { Encounter, Quest, Villager } from '../core/place';

/**
 * Villagers with a name, a quirk and short texts. A text fills two lines at most.
 * Placeholders become pictures: `{fish}` is a fish, `{bombs}` a bomb, `{goal}` the wanted item as often as requested,
 * `{reward}` the reward.
 */
export interface Person {
  readonly name: string;
  /** 0 blond, 1 black, 2 red, 3 grey, 4 Lina, 5 witch, 6 knight, 7 dog, 8 kettle. */
  readonly look: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  /** Moves even while standing, like a wagging tail or a fire. */
  readonly isLively?: boolean;
  /** Greeting. Villagers with a quest use it once the quest is solved. */
  readonly greeting: string;
  readonly quest?: Quest & {
    /** Contains `{goal}`. */
    readonly ask: string;
    /** Contains `{reward}`. */
    readonly thanks: string;
  };
  readonly stone?: Villager['stone'];
  readonly stays?: Villager['stays'];
  /** Steps of the story with what is said then. */
  readonly encounters?: readonly (Encounter & { readonly text: string })[];
}

const coins = (amount: number): Quest['reward'] => ({ kind: 'coins', amount });

export const PEOPLE = {
  // Village by the river
  jonas: {
    name: 'Jonas',
    look: 0,
    greeting: 'Schau, wie hoch mein {ball} fliegt!',
    quest: {
      kind: 'ball', amount: 1, reward: coins(5),
      ask: 'Oje, mein {goal} ist weg! Er liegt drüben am Fluss.',
      thanks: 'Juhu, da ist er ja! Für dich: {reward}',
    },
  },
  hilde: {
    name: 'Oma Hilde',
    look: 3,
    greeting: 'Wie das duftet! Du bist ein Schatz.',
    quest: {
      kind: 'flower', amount: 3, reward: coins(8),
      ask: 'Bring mir {goal} von der Wiese am Fluss.',
      thanks: 'Ach, wie schön! Nimm das: {reward}',
    },
  },
  ben: {
    name: 'Ben',
    look: 1,
    greeting: 'Was ist dürr und hat Angst vor Feuer? Der Busch im Wald!',
  },
  rosa: {
    name: 'Rosa',
    look: 2,
    greeting: 'Pst! Meine Rüben schlafen noch.',
  },
  greta: {
    name: 'Greta',
    look: 0,
    greeting: 'Der Brunnen flüstert. Hör mal: Blubb!',
  },
  otto: {
    name: 'Opa Otto',
    look: 3,
    greeting: 'Ich warte auf Oma Hilde. Seit gestern!',
  },
  jule: {
    name: 'Jule',
    look: 2,
    greeting: 'Wer zuerst am Brunnen ist! Oh, gewonnen.',
  },
  paul: {
    name: 'Paul',
    look: 1,
    greeting: 'Schneid ruhig die Büsche. Die wachsen nach!',
  },
  frieda: {
    name: 'Frieda',
    look: 2,
    greeting: 'Der Kuchen ist im Ofen. Riechst du ihn?',
    quest: {
      kind: 'apple', amount: 3, reward: coins(8),
      ask: 'Ich backe Kuchen! Hol mir {goal} aus dem Obstgarten.',
      thanks: 'Lecker! Das ist für dich: {reward}',
    },
  },
  alwin: {
    name: 'Opa Alwin',
    look: 3,
    greeting: 'Wo ist meine Brille? Ach, auf der Nase!',
    quest: {
      kind: 'mushroom', amount: 2, reward: { kind: 'heart' },
      ask: 'Ich koche Suppe. Im tiefen Wald wachsen {goal}.',
      thanks: 'Mmh! Die Suppe macht dich stark: {reward}',
    },
  },
  finn: {
    name: 'Finn',
    look: 0,
    greeting: 'Leise! Gleich beißt ein {fish} an. Ganz bestimmt.',
  },

  // Farm, hills and mountains
  karl: {
    name: 'Bauer Karl',
    look: 2,
    greeting: 'Die Hühner lachen immer noch über mich.',
    quest: {
      kind: 'egg', amount: 3, reward: coins(8),
      ask: 'Meine Hühner sind frech! Such {goal} auf dem Hof.',
      thanks: 'Alle heil! Hier, für dich: {reward}',
    },
  },
  lina: {
    name: 'Lina',
    look: 0,
    greeting: 'Die Beeren sind reif! Ernte sie mit dem Schwert.',
  },
  emil: {
    name: 'Bergmann Emil',
    look: 1,
    greeting: 'Rumms! Ein Fels liegt vor dem Stollen. Da hilft nur {bombs}',
  },
  bruno: {
    name: 'Bruno',
    look: 1,
    greeting: 'Im Stollen schläft ein Feuerstab. Ich warte lieber hier.',
  },
  gerda: {
    name: 'Gerda',
    look: 3,
    greeting: 'Hinter dem Berg liegt Schnee. Zieh dich warm an!',
  },
  kuno: {
    name: 'Wache Kuno',
    look: 1,
    greeting: 'Halt! Wer da? Ach so, du bist es.',
  },
  udo: {
    name: 'Wache Udo',
    look: 1,
    greeting: 'Ich blinzle nie. Oh, jetzt doch.',
  },
  theo: {
    name: 'König Theo',
    look: 0,
    greeting: 'Sitzt sie gerade? Ein König muss gut aussehen!',
    quest: {
      kind: 'crown', amount: 1, reward: coins(20),
      ask: 'Meine {goal} ist weg! Eine Fledermaus trug sie zum Bergsee.',
      thanks: 'Endlich! Du bist ein Held: {reward}',
    },
  },

  // Coast
  ole: {
    name: 'Fischer Ole',
    look: 3,
    greeting: 'Hörst du das Meer in der {shell} rauschen?',
    quest: {
      kind: 'shell', amount: 3, reward: coins(8),
      ask: 'Ahoi! Am Strand liegen {goal}. Holst du sie mir?',
      thanks: 'Wie sie glänzen! Für dich: {reward}',
    },
  },

  // Frost valley
  ida: {
    name: 'Ida',
    look: 0,
    greeting: 'Mein Schneemann Egon läuft mit dem Eisstab übers Wasser!',
  },
  nils: {
    name: 'Nils',
    look: 1,
    greeting: 'Satt und warm. So mag ich den Winter!',
    quest: {
      kind: 'fish', amount: 1, reward: { kind: 'heart' },
      ask: 'Brr, und Hunger habe ich auch! Am See liegt ein {goal}.',
      thanks: 'Danke! Wärm dich am Feuer auf: {reward}',
    },
  },

  // Desert
  samira: {
    name: 'Samira',
    look: 2,
    greeting: 'Viel trinken! Die Sonne hat heute gute Laune.',
  },
  tarik: {
    name: 'Tarik',
    look: 0,
    greeting: 'Eine Truhe im See! Doch mein Kamel macht Pause.',
  },
  amira: {
    name: 'Amira',
    look: 2,
    greeting: 'Süß wie Honig! Davon träume ich heute Nacht.',
    quest: {
      kind: 'date', amount: 3, reward: coins(10),
      ask: 'In der Oase sind {goal} vom Baum gefallen. Holst du sie?',
      thanks: 'So süß! Hier, für dich: {reward}',
    },
  },

  // Autumn heights
  knut: {
    name: 'Opa Knut',
    look: 3,
    greeting: 'Eins, zwei ... Der grüne Stab macht noch mehr Blätter!',
  },
  mila: {
    name: 'Mila',
    look: 3,
    greeting: 'Mein Tee blubbert. Das ist ein gutes Zeichen!',
    quest: {
      kind: 'herb', amount: 3, reward: { kind: 'heart' },
      ask: 'Für meinen Tee brauche ich {goal} vom Teich.',
      thanks: 'Trink einen Schluck, das tut gut: {reward}',
    },
  },
} as const satisfies Record<string, Person>;

export type PersonId = keyof typeof PEOPLE;

export function personOf(id: PersonId): Person {
  return PEOPLE[id];
}

export function isPersonId(id: string): id is PersonId {
  return Object.hasOwn(PEOPLE, id);
}
