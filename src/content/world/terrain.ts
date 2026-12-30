import {
  CLIFF_FRAMES,
  type Diagonal,
  type Side,
  type TerrainRules,
} from '../tilesets/armm1998/terrain';

/** Rechteck in Kacheln. */
export interface TileArea {
  readonly column: number;
  readonly row: number;
  readonly columns: number;
  readonly rows: number;
}

export type Tile = readonly [column: number, row: number];
type Contact = 'none' | 'broken' | Side | Diagonal | `corner-${Diagonal}`;

/** Höhe der Klippenwand in Kacheln. */
const WALL_ROWS = CLIFF_FRAMES.wall.length;

/** Boden und Höhe einer Karte. Wird nur beim Zusammenbauen beschrieben. */
export class Terrain {
  readonly columns: number;
  readonly rows: number;
  private readonly ground: string[][];
  private readonly heights: number[][];

  constructor(columns: number, rows: number, base: string) {
    this.columns = columns;
    this.rows = rows;
    this.ground = Array.from({ length: rows }, () => Array.from({ length: columns }, () => base));
    this.heights = Array.from({ length: rows }, () => Array.from({ length: columns }, () => 0));
  }

  /** Außerhalb der Karte setzt sich die Randkachel fort. */
  at(column: number, row: number): string {
    return clampedGet(this.ground, column, row, '');
  }

  height(column: number, row: number): number {
    return clampedGet(this.heights, column, row, 0);
  }

  set(column: number, row: number, symbol: string): void {
    const line = this.ground[row];
    if (line && column >= 0 && column < this.columns) {
      line[column] = symbol;
    }
  }

  fill({ column, row, columns, rows }: TileArea, symbol: string): void {
    for (let r = row; r < row + rows; r++) {
      for (let c = column; c < column + columns; c++) {
        this.set(c, r, symbol);
      }
    }
  }

  ellipse(center: Tile, radiusX: number, radiusY: number, symbol: string): void {
    this.each((column, row) => {
      if (((column - center[0]) / radiusX) ** 2 + ((row - center[1]) / radiusY) ** 2 <= 1) {
        this.set(column, row, symbol);
      }
    });
  }

  /** Band entlang der Punkte, auch schräg. Punkte nennen die Kachel links oben. */
  band(symbol: string, width: number, ...points: readonly Tile[]): void {
    points.slice(1).forEach((to, index) => {
      const from = points[index] ?? to;
      const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]), 1);
      for (let step = 0; step <= steps; step++) {
        const column = Math.round(from[0] + ((to[0] - from[0]) * step) / steps);
        const row = Math.round(from[1] + ((to[1] - from[1]) * step) / steps);
        this.fill({ column, row, columns: width, rows: width }, symbol);
      }
    });
  }

  raise({ column, row, columns, rows }: TileArea, height = 1): void {
    for (let r = row; r < row + rows; r++) {
      const line = this.heights[r];
      for (let c = column; line && c < column + columns; c++) {
        line[c] = Math.max(line[c] ?? 0, height);
      }
    }
  }

  each(visit: (column: number, row: number, symbol: string) => void): void {
    this.ground.forEach((line, row) => {
      line.forEach((symbol, column) => {
        visit(column, row, symbol);
      });
    });
  }

  /** 0 für keine Wand, sonst 1 für die obere und 2 für die untere Reihe. */
  wallRow(column: number, row: number): number {
    for (let up = 1; up <= WALL_ROWS; up++) {
      if (this.height(column, row - up) > this.height(column, row)) {
        return up;
      }
    }
    return 0;
  }

  /** Hochflächen und ihre Wände. */
  isCliff(column: number, row: number): boolean {
    return this.height(column, row) > 0 || this.wallRow(column, row) > 0;
  }

  contact(column: number, row: number, other: string): Contact {
    const has = (columnOffset: number, rowOffset: number): boolean =>
      other.includes(this.at(column + columnOffset, row + rowOffset));
    const [n, e, s, w] = [has(0, -1), has(1, 0), has(0, 1), has(-1, 0)];
    // Ecken zählen nur, wenn keine Seite daneben sie schon abdeckt.
    const corners: Diagonal[] = [];
    if (!n && !e && has(1, -1)) corners.push('ne');
    if (!s && !e && has(1, 1)) corners.push('se');
    if (!s && !w && has(-1, 1)) corners.push('sw');
    if (!n && !w && has(-1, -1)) corners.push('nw');

    const [corner] = corners;
    if ((n && s) || (e && w) || corners.length > 1) return 'broken';
    if (!n && !e && !s && !w) return corner ? `corner-${corner}` : 'none';
    if (corner) return 'broken';
    if (n) return e ? 'ne' : w ? 'nw' : 'n';
    if (s) return e ? 'se' : w ? 'sw' : 's';
    return e ? 'e' : 'w';
  }

  /** Füllt Stellen auf, für die es keine Übergangskachel gibt, bis alles passt. */
  smooth(rules: TerrainRules): void {
    let changed = true;
    while (changed) {
      changed = false;
      for (const { base, other } of rules.transitions) {
        this.each((column, row, symbol) => {
          if (symbol === base && this.contact(column, row, other) === 'broken') {
            this.set(column, row, other.charAt(0));
            changed = true;
          }
        });
      }
    }
  }

  /** Eine Ebene Boden, darüber eine mit Klippenrand und Schatten. */
  layers(rules: TerrainRules): number[][][] {
    const ground = this.ground.map((line, row) =>
      line.map((_, column) => this.cliffFrame(column, row) ?? this.groundFrame(column, row, rules)),
    );
    const overlay = this.ground.map((line, row) =>
      line.map((_, column) => this.overlayFrame(column, row)),
    );
    return [ground, overlay];
  }

  private groundFrame(column: number, row: number, rules: TerrainRules): number {
    const symbol = this.at(column, row);
    for (const { base, other, frames } of rules.transitions) {
      const contact = symbol === base ? this.contact(column, row, other) : 'none';
      switch (contact) {
        case 'none':
        case 'broken':
          break;
        case 'n':
        case 'e':
        case 's':
        case 'w':
          return frames.edge[contact];
        case 'ne':
        case 'se':
        case 'sw':
        case 'nw':
          return frames.bend[contact];
        case 'corner-ne':
          return frames.corner.ne;
        case 'corner-se':
          return frames.corner.se;
        case 'corner-sw':
          return frames.corner.sw;
        case 'corner-nw':
          return frames.corner.nw;
      }
    }
    return rules.fill[symbol] ?? 0;
  }

  private cliffFrame(column: number, row: number): number | undefined {
    const wall = this.wallRow(column, row);
    const height = this.height(column, row);
    if (wall > 0) {
      const isOpen = (neighbor: number): boolean =>
        this.wallRow(neighbor, row) === 0 && this.height(neighbor, row) <= height;
      return CLIFF_FRAMES.wall[wall - 1]?.[end(isOpen(column - 1), isOpen(column + 1))];
    }
    if (height === 0 || this.at(column, row) !== '.') {
      return undefined;
    }
    const [left, right] = [this.isLower(column, row, -1, 0), this.isLower(column, row, 1, 0)];
    if (this.isLower(column, row, 0, 1)) return CLIFF_FRAMES.brink[end(left, right)];
    return left || right ? CLIFF_FRAMES.side[end(left, right)] : undefined;
  }

  private overlayFrame(column: number, row: number): number {
    if (this.height(column, row) > 0) {
      const wall = this.wallRow(column, row) > 0;
      const [left, right] = [this.isLower(column, row, -1, 0), this.isLower(column, row, 1, 0)];
      return !wall && this.isLower(column, row, 0, -1) ? CLIFF_FRAMES.top[end(left, right)] : -1;
    }
    if (this.wallRow(column, row) > 0) return -1;
    if (this.wallRow(column, row - 1) === WALL_ROWS) return CLIFF_FRAMES.shadowBelow[1];
    return this.wallRow(column - 1, row) > 0 ? CLIFF_FRAMES.shadowBeside : -1;
  }

  private isLower(column: number, row: number, columnOffset: number, rowOffset: number): boolean {
    return this.height(column + columnOffset, row + rowOffset) < this.height(column, row);
  }
}

function end(left: boolean, right: boolean): 0 | 1 | 2 {
  return left ? 0 : right ? 2 : 1;
}

function clampedGet<T>(grid: readonly (readonly T[])[], column: number, row: number, none: T): T {
  const line = grid[Math.min(grid.length - 1, Math.max(0, row))] ?? [];
  return line[Math.min(line.length - 1, Math.max(0, column))] ?? none;
}
