import type {
  Direction,
  Gate,
  GoodsKind,
  MonsterKind,
  Place,
  Point,
  Quest,
  Spot,
  Treasure,
} from './place';

export type Weapon = 'sword' | 'bow';

/** Wesen und Stärke einer Monsterart. Alle folgen demselben Ablauf: ruhen, ausholen, laufen. */
export interface MonsterTraits {
  readonly size: number;
  readonly health: number;
  readonly speed: number;
  /** Tempo, wenn es die Figur gesehen hat. */
  readonly chaseSpeed: number;
  readonly sight: number;
  readonly restSeconds: number;
  /** Sichtbare Ankündigung vor jedem Angriff. */
  readonly windupSeconds: number;
  readonly walkSeconds: number;
  /** `straight` läuft nur gerade, `sideways` fast nur seitwärts. */
  readonly movement: 'any' | 'straight' | 'sideways';
  /** Schläft, bis die Figur in Sichtweite kommt, und ist dabei harmlos. */
  readonly sleeps: boolean;
}

/** Zeiten in Sekunden, Strecken in Pixeln, Gesundheit in halben Herzen. */
export interface CombatConfig {
  readonly maxHealth: number;
  /** Trefferfläche der Figur, kleiner als ihr Bild. */
  readonly playerHitSize: number;
  readonly invulnerableSeconds: number;
  readonly knockSeconds: number;
  readonly knockSpeed: number;
  readonly swordSeconds: number;
  readonly swordReach: number;
  readonly swordWidth: number;
  readonly bowSeconds: number;
  readonly arrowSpeed: number;
  readonly arrowSize: number;
  readonly arrowRange: number;
  readonly monsterHurtSeconds: number;
  readonly monsterKnockSpeed: number;
  /** So weit entfernt sich ein Monster höchstens von seinem Platz. */
  readonly leash: number;
  /** Wahrscheinlichkeit von 0 bis 1, dass ein besiegtes Monster ein Herz hinterlässt. */
  readonly heartChance: number;
  readonly heartSeconds: number;
  readonly monsters: Readonly<Record<MonsterKind, MonsterTraits>>;
}

export interface PuzzleConfig {
  /** So lange drückt die Figur, bis ein Block rutscht. */
  readonly pushSeconds: number;
  /** So lange zeigt das Bild nach einem Hebel das Tor. */
  readonly revealSeconds: number;
}

export interface TalkConfig {
  /** So weit vor der Figur steht jemand noch in Hörweite. */
  readonly reach: number;
  readonly width: number;
  /** So lange lässt sich ein Text nicht wegdrücken, damit ihn niemand aus Versehen überspringt. */
  readonly holdSeconds: number;
}

/** Startwerte einer Simulation. Kommen aus `content/`, nie aus dem Kern selbst. */
export interface SimulationConfig {
  readonly places: Readonly<Partial<Record<string, Place>>>;
  readonly start: Spot;
  readonly playerSize: number;
  /** Einheiten pro Sekunde. */
  readonly playerSpeed: number;
  /** Abstand, ab dem Münzen und Herzen eingesammelt sind. */
  readonly coinReach: number;
  /** Dauer, in der das Bild zur Nachbarszene weiterrückt. */
  readonly scrollSeconds: number;
  /** Strecke, die die Figur dabei von selbst in die neue Szene läuft. */
  readonly scrollDistance: number;
  /** Pause nach einer Tür, bis die Figur wieder läuft. */
  readonly doorSeconds: number;
  readonly combat: CombatConfig;
  readonly puzzle: PuzzleConfig;
  readonly talk: TalkConfig;
}

/** Absicht des Spielers für einen Schritt. Jede Achse liegt zwischen -1 und 1. */
export interface PlayerCommand {
  readonly moveX: number;
  readonly moveY: number;
  /** Gilt für genau einen Schritt. */
  readonly attack?: Weapon;
}

export interface PlayerState extends Point {
  readonly facing: Direction;
  readonly moving: boolean;
  readonly health: number;
  readonly maxHealth: number;
  /** Restzeit nach einem Treffer, in der nichts mehr schadet. */
  readonly invulnerable: number;
  readonly action?: { readonly weapon: Weapon; readonly remaining: number };
  /** Rückstoß nach einem Treffer. */
  readonly knock?: { readonly direction: Point; readonly remaining: number };
  /** So lange drückt die Figur schon gegen einen Block. */
  readonly pushing: number;
}

export interface MonsterState extends Point {
  /** Nummer in `Place.monsters`. */
  readonly id: number;
  readonly kind: MonsterKind;
  readonly scene: number;
  readonly home: Point;
  readonly facing: Direction;
  readonly health: number;
  readonly mood: 'sleep' | 'rest' | 'windup' | 'walk';
  /** Restzeit der aktuellen Stimmung. */
  readonly remaining: number;
  readonly heading: Point;
  readonly chasing: boolean;
  readonly hurt?: { readonly direction: Point; readonly remaining: number };
}

export interface Arrow extends Point {
  readonly id: number;
  readonly direction: Direction;
  /** Strecke, die er noch fliegt. */
  readonly range: number;
}

export interface HeartDrop extends Point {
  readonly id: number;
  readonly remaining: number;
}

/** Solange ein Übergang läuft, wirken keine Eingaben. */
export type Transition =
  | {
      readonly kind: 'scroll';
      readonly fromScene: number;
      readonly direction: Point;
      readonly remaining: number;
    }
  | { readonly kind: 'door'; readonly remaining: number }
  /** Das Bild zeigt kurz, was ein Hebel bewirkt hat. */
  | { readonly kind: 'reveal'; readonly at: Point; readonly remaining: number };

/**
 * Laufendes Gespräch, solange steht die Welt still. `greet` ist ein Gruß, `ask` die Bitte,
 * `thanks` die Übergabe und `after` ein Gruß nach erledigter Aufgabe.
 */
export interface Talk {
  /** Nummer in `Place.villagers`. */
  readonly villager: number;
  readonly part: 'greet' | 'ask' | 'thanks' | 'after';
  /** Restzeit, bis sich der Text wegdrücken lässt. */
  readonly remaining: number;
}

type PerPlace<T> = Readonly<Partial<Record<string, readonly T[]>>>;

export interface GameState {
  readonly place: string;
  /** Nummer der sichtbaren Szene in `places[place].scenes`. */
  readonly scene: number;
  /** Hier geht es weiter, wenn die Figur keine Herzen mehr hat. */
  readonly entry: Spot;
  readonly player: PlayerState;
  readonly transition?: Transition;
  readonly talk?: Talk;
  /** Punktestand: gesammelte Münzen. */
  readonly score: number;
  /** Kleine Schlüssel. Sie passen nur an dem Ort, an dem sie gefunden wurden. */
  readonly keys: Readonly<Partial<Record<string, number>>>;
  /** Nummern der Tore, die für immer offen sind (Schlüssel oder besiegte Monster). */
  readonly unlocked: PerPlace<number>;
  /** Münzen, die noch liegen. */
  readonly coins: PerPlace<Point>;
  /** Nummern der umgelegten Hebel. */
  readonly pulled: PerPlace<number>;
  /** Nummern der geöffneten Truhen. */
  readonly opened: PerPlace<number>;
  /** Tasche mit Mitbringseln. */
  readonly bag: Readonly<Partial<Record<GoodsKind, number>>>;
  /** Nummern der aufgehobenen Mitbringsel. */
  readonly taken: PerPlace<number>;
  /** Bewohner, deren Aufgabe erledigt ist. */
  readonly helped: readonly string[];
  /** Blöcke am aktuellen Ort. Nach einer Tür stehen sie wieder am Start, so gibt es keine Sackgasse. */
  readonly blocks: readonly Point[];
  readonly monsters: readonly MonsterState[];
  /** Nummern der besiegten Monster. Nach einer Tür sind sie wieder da. */
  readonly defeated: readonly number[];
  readonly arrows: readonly Arrow[];
  readonly hearts: readonly HeartDrop[];
  /** Fortlaufende Nummer für Pfeile und Herzen. */
  readonly nextId: number;
  readonly seed: number;
}

/** Einmalige Vorkommnisse, auf die die Darstellung reagieren kann. */
export type GameEvent =
  | { readonly type: 'coin-collected'; readonly at: Point }
  | { readonly type: 'heart-collected'; readonly at: Point }
  | { readonly type: 'sword-swung' }
  | { readonly type: 'arrow-shot' }
  /** Ein Monster hat die Figur entdeckt und holt aus. */
  | { readonly type: 'monster-alerted'; readonly at: Point; readonly kind: MonsterKind }
  | { readonly type: 'monster-hit'; readonly at: Point }
  | { readonly type: 'monster-defeated'; readonly at: Point }
  | { readonly type: 'arrow-stopped'; readonly at: Point }
  | { readonly type: 'lever-pulled'; readonly at: Point }
  | { readonly type: 'block-pushed'; readonly at: Point }
  | { readonly type: 'gate-opened'; readonly at: Point; readonly by: Gate['opens']['by'] }
  | { readonly type: 'chest-opened'; readonly at: Point; readonly content: Treasure }
  | { readonly type: 'goods-collected'; readonly at: Point; readonly kind: GoodsKind }
  | { readonly type: 'talk-started'; readonly part: Talk['part'] }
  | { readonly type: 'quest-solved'; readonly at: Point; readonly reward: Quest['reward'] }
  | { readonly type: 'player-hurt' }
  | { readonly type: 'player-fainted' }
  | { readonly type: 'door-used' };

/** Zwischenergebnis der Teilschritte. */
export interface StepResult {
  readonly state: GameState;
  readonly events: readonly GameEvent[];
}
