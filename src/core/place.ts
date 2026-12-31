export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Area extends Point {
  readonly width: number;
  readonly height: number;
}

/** Bringt die Figur an einen anderen Ort, sobald sie im Auslöser in die Richtung läuft. */
export interface Door {
  readonly trigger: Area;
  readonly direction: Direction;
  readonly target: Spot;
}

/** Eine Stelle, an der die Figur erscheinen kann. */
export interface Spot {
  readonly place: string;
  readonly position: Point;
  readonly facing: Direction;
}

export type MonsterKind = 'slime' | 'log' | 'crab' | 'stoneling' | 'bat' | 'frostling' | 'scorpion';

export interface MonsterSpawn {
  readonly kind: MonsterKind;
  readonly position: Point;
}

/**
 * Ein Hebel bleibt umgelegt, sobald Schwert oder Pfeil ihn trifft.
 * Eine Platte wirkt nur, solange die Figur oder ein Block darauf steht.
 */
export interface Switch {
  readonly kind: 'lever' | 'plate';
  readonly position: Point;
}

/** Versperrt seine Kacheln, bis die Bedingung erfüllt ist. */
export interface Gate {
  readonly tiles: readonly Point[];
  readonly opens:
    | {
        readonly by: 'switches';
        /** Nummern in `Place.switches`. Alle müssen an sein. */
        readonly switches: readonly number[];
      }
    /** Ein kleiner Schlüssel aus demselben Ort. Er wird dabei verbraucht. */
    | { readonly by: 'key' }
    /** Alle Monster der Szene, in der das Tor steht, sind besiegt. */
    | { readonly by: 'monsters' };
}

export interface Chest {
  readonly position: Point;
  readonly content: Treasure;
}

export type Treasure =
  | { readonly kind: 'coins'; readonly amount: number }
  | { readonly kind: 'key' }
  /** Heilt die Figur vollständig. */
  | { readonly kind: 'heart' };

/** Was sich Bewohner bringen lassen. */
export type GoodsKind =
  | 'fish' | 'apple' | 'flower' | 'mushroom' | 'shell'
  | 'egg' | 'date' | 'herb' | 'ball' | 'crown';

/** Liegt in der Welt und kommt beim Berühren in die Tasche. */
export interface Goods {
  readonly kind: GoodsKind;
  readonly position: Point;
}

/** „Bring mir etwas“, dafür gibt es eine kleine Belohnung. */
export interface Quest {
  readonly kind: GoodsKind;
  readonly amount: number;
  readonly reward: Exclude<Treasure, { readonly kind: 'key' }>;
}

/** Bewohner, mit dem man reden kann. Er steht auf einer festen Kachel. */
export interface Villager {
  readonly id: string;
  readonly position: Point;
  readonly quest?: Quest;
}

/** Eine zusammenhängende Karte: die Außenwelt, ein Haus oder eine Höhle. Maße in Pixeln. */
export interface Place {
  readonly tileSize: number;
  /** `solid[zeile][spalte]`: Hier kommt niemand durch. */
  readonly solid: readonly (readonly boolean[])[];
  /** Feste Kacheln, über die Pfeile hinwegfliegen, also Wasser. */
  readonly low: readonly (readonly boolean[])[];
  /** Ausschnitte, die die Kamera nacheinander zeigt. Zusammen decken sie die Karte ab. */
  readonly scenes: readonly Area[];
  readonly coins: readonly Point[];
  readonly doors: readonly Door[];
  readonly monsters: readonly MonsterSpawn[];
  readonly switches: readonly Switch[];
  readonly gates: readonly Gate[];
  /** Startplätze der Blöcke, die sich schieben lassen. */
  readonly blocks: readonly Point[];
  readonly chests: readonly Chest[];
  readonly goods: readonly Goods[];
  readonly villagers: readonly Villager[];
}

export const DIRECTIONS: Readonly<Record<Direction, Point>> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/** Liegen beide Punkte auf derselben Kachel? */
export function isSameTile(a: Point, b: Point, tileSize: number): boolean {
  return (
    Math.floor(a.x / tileSize) === Math.floor(b.x / tileSize) &&
    Math.floor(a.y / tileSize) === Math.floor(b.y / tileSize)
  );
}

/** Berühren sich zwei Quadrate, die um ihren Mittelpunkt liegen? */
export function touches(a: Point, sizeA: number, b: Point, sizeB: number): boolean {
  const reach = (sizeA + sizeB) / 2;
  return Math.abs(a.x - b.x) < reach && Math.abs(a.y - b.y) < reach;
}

export function contains(area: Area, { x, y }: Point): boolean {
  return x >= area.x && x < area.x + area.width && y >= area.y && y < area.y + area.height;
}

/** Nummer der Szene an dieser Stelle, -1 außerhalb. */
export function sceneAt({ scenes }: Pick<Place, 'scenes'>, point: Point): number {
  return scenes.findIndex((scene) => contains(scene, point));
}

/**
 * Verschiebt ein Quadrat, bis es an eine feste Kachel oder den Rand stößt.
 * Die Achsen sind getrennt, damit es an Hindernissen entlanggleitet.
 */
export function moveInPlace(
  from: Point,
  delta: Point,
  size: number,
  { tileSize, solid }: Pick<Place, 'tileSize' | 'solid'>,
): Point {
  const half = size / 2;

  // Die Kante selbst zählt nicht zur nächsten Kachel, sonst klebt die Figur an der Wand.
  const isFree = (x: number, y: number): boolean => {
    const lastRow = Math.ceil((y + half) / tileSize) - 1;
    const lastColumn = Math.ceil((x + half) / tileSize) - 1;
    for (let row = Math.floor((y - half) / tileSize); row <= lastRow; row++) {
      for (let column = Math.floor((x - half) / tileSize); column <= lastColumn; column++) {
        if (solid[row]?.[column] ?? true) {
          return false;
        }
      }
    }
    return true;
  };

  const slide = (start: number, distance: number, free: (value: number) => boolean): number => {
    const direction = Math.sign(distance);
    let value = start;
    // Höchstens eine Kachel auf einmal, damit auch weite Schritte nichts überspringen.
    for (let rest = Math.abs(distance); rest > 0; rest -= tileSize) {
      const next = value + direction * Math.min(rest, tileSize);
      if (!free(next)) {
        const edge = value + direction * half;
        const boundary = direction > 0 ? Math.ceil(edge / tileSize) : Math.floor(edge / tileSize);
        return boundary * tileSize - direction * half;
      }
      value = next;
    }
    return value;
  };

  const x = slide(from.x, delta.x, (value) => isFree(value, from.y));
  const y = slide(from.y, delta.y, (value) => isFree(x, value));
  return { x, y };
}
