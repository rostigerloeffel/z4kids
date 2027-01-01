import type { Condition, CostumePiece, Encounter, GoodsKind, Quest, Trade, Villager } from '../core/place';

/**
 * Villagers with a name, a quirk and short texts. A text fills two lines at most.
 * Placeholders become pictures: `{fish}` is a fish, `{bombs}` a bomb, `{goal}` the wanted item as often as requested,
 * `{reward}` the reward, `{pirate-hat}` a piece of a costume, `{insect}` any insect, `{coins}` what the basket was worth
 * and `{present}` the thanks for the whole collection.
 */
export interface Person {
  readonly name: string;
  /** 0 blond, 1 black, 2 red, 3 grey, 4 Lina, 5 witch, 6 knight, 7 dog, 8 kettle. */
  readonly look: 0 | 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  /** Moves even while standing, like a wagging tail or a fire. */
  readonly isLively?: boolean;
  /** Greeting. Villagers with a quest use it once the quest is solved. */
  readonly greeting: string;
  /** Greeting for as long as this has yet to happen. */
  readonly earlier?: { readonly until: Condition; readonly text: string };
  readonly quest?: Quest & {
    /** Contains `{goal}`. */
    readonly ask: string;
    /** Contains `{reward}`. */
    readonly thanks: string;
  };
  /** Buys every catch of one collection. */
  readonly trade?: Trade & {
    /** Contains `{coins}`. */
    readonly sale: string;
    /** Contains `{present}`. */
    readonly praise: string;
  };
  readonly stone?: Villager['stone'];
  readonly stays?: Villager['stays'];
  /** Steps of the story with what is said then, one text after the other. */
  readonly encounters?: readonly (Omit<Encounter, 'pages'> & { readonly texts: readonly [string, ...string[]] })[];
}

const coins = (amount: number): Quest['reward'] => ({ kind: 'coins', amount });
const costume = (piece: CostumePiece): Quest['reward'] => ({ kind: 'costume', piece });
const deed = (name: string): Condition => ({ by: 'deed', deed: name });
const has = (kind: GoodsKind): Condition => ({ by: 'goods', kind });

/** Everybody in the castle turns to stone while the hero hides in the cellar. */
const CASTLE_STONE = { since: deed('curse'), until: deed('witch') };
/** The witch takes revenge on the village for the second ingredient. */
const VILLAGE_STONE = { since: has('fireflower'), until: deed('witch') };

/** Before the spell nobody knows yet, until the victory everybody talks about it. */
const atTheFeast = (text: string) => ({ until: deed('curse'), text });
const inWorry = (text: string) => ({ until: deed('witch'), text });

export const PEOPLE = {
  // The feast in the castle
  lina: {
    name: 'Lina',
    look: 4,
    greeting: 'Noch eine Runde Verstecken? Diesmal suchst du mich!',
    earlier: atTheFeast('Such dir ein Versteck! Im Keller findet dich keiner.'),
    stone: { since: deed('curse'), until: deed('lina') },
    encounters: [
      {
        deed: 'hide',
        needs: [],
        texts: ['Da bist du ja! Deine große Schwester hat heute Geburtstag.', 'Komm, wir spielen Verstecken! Lauf in den Keller, ich zähle.'],
      },
      { deed: 'lina', needs: [deed('brew'), deed('witch')], texts: ['Gefunden! Oh, warum weinst du? Komm, ich drück dich!'] },
      { deed: 'party', needs: [deed('peace')], texts: ['Jetzt fehlt wirklich keiner mehr. Mein Geburtstag geht weiter!'] },
    ],
  },
  runa: {
    name: 'Ritterin Runa',
    look: 6,
    greeting: 'Ich bewache die Waffenkammer. Und den Kuchen!',
    earlier: atTheFeast('Hexe Esmeralda stand am Tor. Sie hatte keine Einladung.'),
    stone: { since: deed('curse'), until: deed('knight') },
    encounters: [
      { deed: 'knight', needs: [deed('brew')], texts: ['Ich lebe! Nimm {mirror} Er wirft den Zauber zurück.'] },
    ],
  },
  mina: {
    name: 'Mina',
    look: 2,
    greeting: 'Ich tanze, bis die Schuhe qualmen!',
    stone: CASTLE_STONE,
  },
  pelle: {
    name: 'Koch Pelle',
    look: 1,
    greeting: 'Finger weg vom Kuchen! Na gut, ein Krümel.',
    earlier: atTheFeast('Zehn Kerzen für Lina! Finger weg vom Kuchen. Na gut, ein Krümel.'),
    stone: CASTLE_STONE,
  },
  statue: {
    name: 'Steinhexe',
    look: 5,
    greeting: 'Zum Fest? Ich? Da muss ich mich kämmen!',
    stone: { until: deed('peace') },
    stays: { from: deed('witch'), until: deed('party') },
    encounters: [
      {
        deed: 'peace',
        needs: [deed('lina')],
        texts: ['Alle waren eingeladen, nur ich nicht. Da wurde ich so wütend ...', 'Es tut mir leid. Ich darf mitfeiern? Wirklich? Oh, danke!'],
      },
    ],
  },
  witch: {
    name: 'Hexe Esmeralda',
    look: 5,
    greeting: 'Ich zaubere jetzt nur noch Seifenblasen. Versprochen!',
    stays: { from: deed('party') },
  },

  // In front of the castle
  flocke: {
    name: 'Flocke',
    look: 7,
    isLively: true,
    greeting: 'Wuff! Wuff!',
    stone: { until: deed('dog') },
    encounters: [{ deed: 'dog', needs: [has('heartleaf')], texts: ['Wuff! Wuff! Schleck, schleck!'] }],
  },

  // Village by the river
  jonas: {
    name: 'Jonas',
    look: 0,
    stone: VILLAGE_STONE,
    greeting: 'Schau, wie hoch mein {ball} fliegt!',
    quest: {
      kind: 'ball', amount: 1, reward: costume('pirate-hat'),
      ask: 'Oje, mein {goal} ist weg! Er liegt drüben am Fluss.',
      thanks: 'Juhu, da ist er ja! Nimm meinen Piratenhut: {reward}',
    },
  },
  hilde: {
    name: 'Oma Hilde',
    look: 3,
    stone: VILLAGE_STONE,
    greeting: 'Wie das duftet! Nur unter einem Busch zieht es komisch.',
    quest: {
      kind: 'flower', amount: 3, reward: costume('ranger-trousers'),
      ask: 'Bring mir {goal} von der Wiese am Fluss.',
      thanks: 'Ach, wie schön! Die habe ich für dich genäht: {reward}',
    },
  },
  ben: {
    name: 'Ben',
    look: 1,
    stone: VILLAGE_STONE,
    greeting: 'Was ist dürr und hat Angst vor Feuer? Der Busch im Wald!',
  },
  rosa: {
    name: 'Rosa',
    look: 2,
    stone: VILLAGE_STONE,
    greeting: 'Pst! Meine Rüben schlafen noch.',
  },
  greta: {
    name: 'Greta',
    look: 0,
    stone: VILLAGE_STONE,
    greeting: 'Der Brunnen flüstert. Hör mal: Blubb!',
    earlier: inWorry('Ein Blitz über dem Schloss! Nun ist die Musik dort ganz still.'),
  },
  otto: {
    name: 'Opa Otto',
    look: 3,
    stone: VILLAGE_STONE,
    greeting: 'Ich warte auf Oma Hilde. Seit gestern!',
    earlier: inWorry('Die Hexe? Sie sieht immer allen beim Feiern zu. Von Weitem.'),
  },
  jule: {
    name: 'Jule',
    look: 2,
    stone: VILLAGE_STONE,
    greeting: 'Wer zuerst am Brunnen ist! Oh, gewonnen.',
    earlier: inWorry('Ich wollte noch zu Linas Fest! Jetzt ist das Tor zu.'),
  },
  paul: {
    name: 'Paul',
    look: 1,
    stone: VILLAGE_STONE,
    greeting: 'Der Wetterhahn klemmt schon ewig. Stups ihn mal kräftig an!',
  },
  trude: {
    name: 'Tante Trude',
    look: 3,
    stone: VILLAGE_STONE,
    greeting: 'Ärger bloß nicht meine Hühner! Die halten zusammen.',
  },
  fiete: {
    name: 'Fiete',
    look: 0,
    stone: VILLAGE_STONE,
    greeting: 'Hörst du? Im Schuppen gackert es! Da hilft nur {bombs}',
  },
  frieda: {
    name: 'Frieda',
    look: 2,
    stone: VILLAGE_STONE,
    greeting: 'Schau dich um! Ein Herz mehr hilft jedem Helden.',
    quest: {
      kind: 'apple', amount: 3, reward: coins(8),
      ask: 'Ich backe Kuchen! Hol mir {goal} aus dem Obstgarten.',
      thanks: 'Lecker! Das ist für dich: {reward}',
    },
  },
  nadja: {
    name: 'Schneiderin Nadja',
    look: 2,
    stone: VILLAGE_STONE,
    greeting: 'Misch ruhig alles: {pirate-hat} {knight-top} {wizard-trousers} Schick!',
  },
  alwin: {
    name: 'Opa Alwin',
    look: 3,
    stone: VILLAGE_STONE,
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
    greeting: 'Leise, gleich beißt einer! Fischer Ole am Meer kauft {fish}',
    quest: {
      kind: 'float', amount: 1, reward: { kind: 'gear', gear: 'rod' },
      ask: 'Oje, mein {goal} ist abgerissen! Er liegt irgendwo am Ufer.',
      thanks: 'Da ist er! Ich habe zwei Angeln. Die hier ist für dich: {reward}',
    },
  },

  // House of the herbalist
  mila: {
    name: 'Kräuterfrau Mila',
    look: 3,
    greeting: 'Wirf alles in den Kessel: {heartleaf} {fireflower} {springdrop}',
    stone: { since: has('fireflower'), until: deed('wake') },
    encounters: [
      {
        deed: 'mila',
        needs: [],
        texts: ['Alle aus Stein? Oje, Esmeralda! Sie ist immer so allein.', 'Ein Trank weckt alle auf, auch Lina. Hol mir {heartleaf} {fireflower} {springdrop}'],
      },
      { deed: 'wake', needs: [deed('brew')], texts: ['Ich kann mich bewegen! Du hast es allein geschafft!'] },
    ],
  },
  kettle: {
    name: 'Kessel',
    look: 8,
    isLively: true,
    greeting: 'Blubb! Hier fehlt noch: {heartleaf} {fireflower} {springdrop}',
    encounters: [
      {
        deed: 'brew',
        needs: [has('heartleaf'), has('fireflower'), has('springdrop')],
        texts: ['{heartleaf} {fireflower} {springdrop} Blubb, zisch! Der Trank ist fertig!'],
      },
    ],
  },

  // Forest
  bert: {
    name: 'Holzfäller Bert',
    look: 2,
    greeting: 'Danke! Nimm {axe} Die schafft jeden Baum mit einer Kerbe.',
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
  lotte: {
    name: 'Lotte',
    look: 0,
    greeting: 'Bring mir {insect}! Ich male sie und lasse sie wieder frei.',
    quest: {
      kind: 'pencil', amount: 1, reward: { kind: 'gear', gear: 'net' },
      ask: 'Oje, mein {goal} ist weg! Ich habe bei den Blumen gemalt.',
      thanks: 'Danke! Mit dem Insektenköcher fängst du mir Tiere: {reward}',
    },
    trade: {
      collection: 'insects', deed: 'insect-friend', present: coins(50),
      sale: 'Stillhalten, fertig! Und jetzt fliegt ihr wieder frei: {coins}',
      praise: 'Mein Malbuch ist voll! Ohne dich wäre es leer: {present}',
    },
  },
  bruno: {
    name: 'Bruno',
    look: 1,
    greeting: 'Ein Fels liegt vor dem Stollen! Da hilft nur {bombs}',
  },
  gerda: {
    name: 'Gerda',
    look: 3,
    greeting: 'Hinter dem Berg liegt Schnee. Zieh dich warm an!',
  },
  kuno: {
    name: 'Wache Kuno',
    look: 1,
    stone: CASTLE_STONE,
    greeting: 'Halt! Wer da? Ach so, du bist es.',
  },
  udo: {
    name: 'Wache Udo',
    look: 1,
    stone: CASTLE_STONE,
    greeting: 'Ich blinzle nie. Oh, jetzt doch.',
  },
  theo: {
    name: 'König Theo',
    look: 0,
    stone: CASTLE_STONE,
    greeting: 'Sitzt sie gerade? Ein König muss gut aussehen!',
    earlier: atTheFeast('Das ganze Land ist eingeladen! Oder habe ich wen vergessen?'),
    quest: {
      kind: 'crown', amount: 1, reward: coins(20), since: deed('witch'),
      ask: 'Meine {goal} ist weg! Eine Fledermaus trug sie zum Bergsee.',
      thanks: 'Endlich! Sie sitzt wieder. Das ist aus meiner Schatztruhe: {reward}',
    },
  },

  // Coast
  ole: {
    name: 'Fischer Ole',
    look: 3,
    greeting: 'Hörst du die {shell} rauschen? Sie ruft: Ole kauft jeden {fish}',
    quest: {
      kind: 'shell', amount: 3, reward: costume('pirate-trousers'),
      ask: 'Ahoi! Am Strand liegen {goal}. Holst du sie mir?',
      thanks: 'Wie sie glänzen! Damit war ich früher auf See: {reward}',
    },
    trade: {
      deed: 'angler', present: coins(50),
      sale: 'Potzblitz, was für ein Fang! Ich nehme alle Fische: {coins}',
      praise: 'Du hast alle gefangen! Nicht mal ich schaffte das: {present}',
    },
  },

  // Frost valley
  ida: {
    name: 'Ida',
    look: 0,
    greeting: 'Brr! Alle drei Feuer sind aus. Hast du {fire} dabei?',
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
  emil: {
    name: 'Bergmann Emil',
    look: 1,
    greeting: 'Schieb den Block ans Ende der Schienen! Dort liegen {bombs}',
  },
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
