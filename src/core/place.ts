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

/** Eine zusammenhängende Karte: die Außenwelt, ein Haus oder eine Höhle. Maße in Pixeln. */
export interface Place {
  readonly tileSize: number;
  /** `solid[zeile][spalte]`: Hier kommt niemand durch. */
  readonly solid: readonly (readonly boolean[])[];
  /** Ausschnitte, die die Kamera nacheinander zeigt. Zusammen decken sie die Karte ab. */
  readonly scenes: readonly Area[];
  readonly coins: readonly Point[];
  readonly doors: readonly Door[];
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
