import type { Quest } from '../core/place';

/**
 * Bewohner mit Namen, Eigenart und kleinen Texten. Ein Text füllt höchstens zwei Zeilen.
 * Platzhalter werden zu Bildern: `{fish}` ein Fisch, `{goal}` das Gewünschte so oft wie verlangt,
 * `{reward}` die Belohnung.
 */
export interface Person {
  readonly name: string;
  /** Zeile in `villagers`: 0 blond, 1 schwarz, 2 rot, 3 grau. */
  readonly look: 0 | 1 | 2 | 3;
  /** Gruß, bei einer Aufgabe erst danach. */
  readonly greeting: string;
  readonly quest?: Quest & {
    /** Enthält `{goal}`. */
    readonly ask: string;
    /** Enthält `{reward}`. */
    readonly thanks: string;
  };
}

const coins = (amount: number): Quest['reward'] => ({ kind: 'coins', amount });

export const PEOPLE = {
  // Dorf am Fluss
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
    greeting: 'Was ist grün und hüpft? Ein Schleim mit Schluckauf!',
  },
  rosa: {
    name: 'Rosa',
    look: 2,
    greeting: 'Pst! Meine Rüben schlafen noch.',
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

  // Hof, Hügel und Berge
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
    greeting: 'Schleime mögen keine Zäune. Ich auch nicht!',
  },
  emil: {
    name: 'Bergmann Emil',
    look: 1,
    greeting: 'Zwei Hebel, ein Tor! Einer links, einer rechts.',
  },
  bruno: {
    name: 'Bruno',
    look: 1,
    greeting: 'Im Stollen ist es dunkel. Ich warte lieber hier.',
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

  // Küste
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

  // Frosttal
  ida: {
    name: 'Ida',
    look: 0,
    greeting: 'Mein Schneemann heißt Egon. Er redet nicht viel.',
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

  // Wüste
  samira: {
    name: 'Samira',
    look: 2,
    greeting: 'Viel trinken! Die Sonne hat heute gute Laune.',
  },
  tarik: {
    name: 'Tarik',
    look: 0,
    greeting: 'Mein Kamel macht Pause. Seit drei Wochen.',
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

  // Herbsthöhen
  knut: {
    name: 'Opa Knut',
    look: 3,
    greeting: 'Ich zähle Blätter. Eins, zwei ... Mist, von vorn!',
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
