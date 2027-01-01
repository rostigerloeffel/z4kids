import {
  CLIFF_FRAMES,
  type Diagonal,
  type Side,
  type TerrainRules,
  type TransitionFrames,
} from '../tilesets/armm1998/terrain';

/** Rectangle in tiles. */
export interface TileArea {
  readonly column: number;
  readonly row: number;
  readonly columns: number;
  readonly rows: number;
}

/** Strip that stays free of obstacles. `trails.ts` decides what one sees of it. */
export interface Road {
  readonly width: number;
  /** The trail runs out at the last point, for example on a beach. */
  readonly fades: boolean;
  /** Top left tiles. */
  readonly points: readonly Tile[];
}

export interface Hill extends TileArea {
  readonly height: number;
}

export type Tile = readonly [column: number, row: number];
type Contact = 'none' | 'broken' | Side | Diagonal | `corner-${Diagonal}`;

/** Height of the cliff wall in tiles. */
const WALL_ROWS = CLIFF_FRAMES.wall.length;

/** Ground and height of a map. Only written while assembling. */
export class Terrain {
  readonly columns: number;
  readonly rows: number;
  private readonly ground: string[][];
  private readonly heights: number[][];
  private readonly raised: Hill[] = [];
  private readonly planned: Road[] = [];
  private readonly roadTiles = new Set<string>();
  private readonly quays: TileArea[] = [];
  /** The ground below streets and squares. */
  private readonly covered = new Map<string, string>();

  constructor(columns: number, rows: number, base: string) {
    this.columns = columns;
    this.rows = rows;
    this.ground = Array.from({ length: rows }, () => Array.from({ length: columns }, () => base));
    this.heights = Array.from({ length: rows }, () => Array.from({ length: columns }, () => 0));
  }

  /** Outside the map the edge tile continues. */
  at(column: number, row: number): string {
    return clampedGet(this.ground, column, row, '');
  }

  /** The ground itself, also where a street lies on it. */
  private under(column: number, row: number): string {
    return this.covered.get(`${String(column)},${String(row)}`) ?? this.at(column, row);
  }

  /** Lays a street or a square on the ground. */
  lay(column: number, row: number, symbol: string): void {
    this.covered.set(`${String(column)},${String(row)}`, this.under(column, row));
    this.set(column, row, symbol);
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

  /** Band along the points, also diagonal. Points name the top left tile. */
  band(symbol: string, width: number, ...points: readonly Tile[]): void {
    this.along(width, points, (column, row) => {
      this.set(column, row, symbol);
    });
  }

  /** Plans a road like a band. The ground only changes when the trails are laid. */
  road(width: number, ...points: readonly Tile[]): void {
    this.plan({ width, points, fades: false });
  }

  /** Road that runs out at its last point. */
  fadingRoad(width: number, ...points: readonly Tile[]): void {
    this.plan({ width, points, fades: true });
  }

  /** Shores in this area get a stone edge. */
  quay(area: TileArea): void {
    this.quays.push(area);
  }

  get roads(): readonly Road[] {
    return this.planned;
  }

  /** On the strip of a road, no matter whether the trail is visible there. */
  isRoad(column: number, row: number): boolean {
    return this.roadTiles.has(`${String(column)},${String(row)}`);
  }

  private plan(road: Road): void {
    this.planned.push(road);
    this.along(road.width, road.points, (column, row) => {
      this.roadTiles.add(`${String(column)},${String(row)}`);
    });
  }

  private along(
    width: number,
    points: readonly Tile[],
    visit: (column: number, row: number) => void,
  ): void {
    points.slice(1).forEach((to, index) => {
      const from = points[index] ?? to;
      const steps = Math.max(Math.abs(to[0] - from[0]), Math.abs(to[1] - from[1]), 1);
      for (let step = 0; step <= steps; step++) {
        const column = Math.round(from[0] + ((to[0] - from[0]) * step) / steps);
        const row = Math.round(from[1] + ((to[1] - from[1]) * step) / steps);
        for (let i = 0; i < width * width; i++) {
          visit(column + (i % width), row + Math.floor(i / width));
        }
      }
    });
  }

  /** Plans a hill as a rectangle. `hills.ts` gives it its natural outline. */
  raise(area: TileArea, height = 1): void {
    const { column, row, columns, rows } = area;
    this.raised.push({ ...area, height });
    for (let r = row; r < row + rows; r++) {
      for (let c = column; c < column + columns; c++) this.lift(c, r, height);
    }
  }

  get hills(): readonly Hill[] {
    return this.raised;
  }

  /** At least this high. */
  lift(column: number, row: number, height: number): void {
    const line = this.heights[row];
    if (line && column >= 0 && column < this.columns) {
      line[column] = Math.max(line[column] ?? 0, height);
    }
  }

  flatten(): void {
    this.heights.forEach((line) => line.fill(0));
  }

  each(visit: (column: number, row: number, symbol: string) => void): void {
    this.ground.forEach((line, row) => {
      line.forEach((symbol, column) => {
        visit(column, row, symbol);
      });
    });
  }

  /** 0 for no wall, otherwise 1 for the upper and 2 for the lower row. */
  wallRow(column: number, row: number): number {
    for (let up = 1; up <= WALL_ROWS; up++) {
      if (this.height(column, row - up) > this.height(column, row)) {
        return up;
      }
    }
    return 0;
  }

  /** Plateaus and their walls. */
  isCliff(column: number, row: number): boolean {
    return this.height(column, row) > 0 || this.wallRow(column, row) > 0;
  }

  contact(column: number, row: number, other: string): Contact {
    // Water in the valley has no shore on the plateau above it, and none along the wall between them.
    const has = (columnOffset: number, rowOffset: number): boolean => {
      const [c, r] = [column + columnOffset, row + rowOffset];
      return (other.includes(this.at(c, r)) || other.includes(this.under(c, r))) && this.height(c, r) === this.height(column, row) && this.wallRow(c, r) === 0;
    };
    const [n, e, s, w] = [has(0, -1), has(1, 0), has(0, 1), has(-1, 0)];
    // Corners only count if no side next to them already covers them.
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

  /** Fills spots that have no transition tile until everything fits. */
  smooth(rules: TerrainRules): void {
    let changed = true;
    while (changed) {
      changed = false;
      for (const { base, other } of rules.transitions) {
        this.each((column, row, symbol) => {
          if (this.under(column, row) === base && this.contact(column, row, other) === 'broken') {
            if (symbol === base) this.set(column, row, other.charAt(0));
            else this.covered.set(`${String(column)},${String(row)}`, other.charAt(0));
            changed = true;
          }
        });
      }
      for (const { symbol: laid } of rules.laid ?? []) {
        this.each((column, row, symbol) => {
          if (symbol === laid || symbol === '~' || this.contact(column, row, laid) !== 'broken') return;
          this.lay(column, row, laid);
          changed = true;
        });
      }
    }
  }

  /** One layer of ground, above it one with cliff edge and shadow, then everything laid on the ground. */
  layers(rules: TerrainRules): number[][][] {
    const ground = this.ground.map((line, row) =>
      line.map((_, column) => this.cliffFrame(column, row) ?? this.groundFrame(column, row, rules)),
    );
    const overlay = this.ground.map((line, row) =>
      line.map((_, column) => this.edgeOverlay(column, row, rules) ?? this.quayFrame(column, row, rules) ?? this.overlayFrame(column, row)),
    );
    const laid = (rules.laid ?? []).map(({ symbol, parts }) =>
      this.ground.map((line, row) =>
        line.map((here, column) => {
          const part = parts[row % parts.length]?.[column % (parts[0]?.length ?? 1)];
          if (!part || here === '~') return -1;
          return here === symbol ? part.full : (frameOf(part.frames, this.contact(column, row, symbol)) ?? -1);
        }),
      ),
    );
    return [ground, overlay, ...laid.filter((layer) => layer.some((line) => line.some((frame) => frame >= 0)))];
  }

  private groundFrame(column: number, row: number, rules: TerrainRules): number {
    const symbol = this.under(column, row);
    const edges = this.edges(column, row, rules);
    // Where three grounds meet, the first edge moves to the layer above.
    const edge = edges.length > 1 && edges[0]?.overlay !== undefined ? edges[1] : edges[0];
    if (edge) return edge.frame;
    const pattern = rules.patterns?.[symbol];
    if (pattern) {
      const line = pattern[row % pattern.length] ?? [];
      return line[column % line.length] ?? 0;
    }
    const variants = rules.variants?.[symbol];
    if (variants) {
      const value = scatter(column, variants.byColumn ? 0 : row);
      const frame = variants.frames[Math.floor((value / variants.share) * variants.frames.length)];
      if (frame !== undefined) return frame;
    }
    return rules.fill[symbol] ?? 0;
  }

  /** All transitions of a tile that have a picture. */
  private edges(column: number, row: number, rules: TerrainRules): { frame: number; overlay?: number }[] {
    const symbol = this.under(column, row);
    return rules.transitions.flatMap(({ base, other, frames, overlay }) => {
      if (symbol !== base) return [];
      const contact = this.contact(column, row, other);
      const frame = frameOf(frames, contact);
      return frame === undefined ? [] : [{ frame, overlay: overlay && frameOf(overlay, contact) }];
    });
  }

  private edgeOverlay(column: number, row: number, rules: TerrainRules): number | undefined {
    if (this.cliffFrame(column, row) !== undefined) return undefined;
    const [first, second] = this.edges(column, row, rules);
    return second && first?.overlay;
  }

  private quayFrame(column: number, row: number, { quay }: TerrainRules): number | undefined {
    const isPlanned = this.quays.some(
      (area) => column >= area.column && column < area.column + area.columns && row >= area.row && row < area.row + area.rows,
    );
    if (!quay || !isPlanned || this.at(column, row) !== quay.base) return undefined;
    return frameOf(quay.frames, this.contact(column, row, quay.other));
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

function frameOf(frames: TransitionFrames, contact: Contact): number | undefined {
  switch (contact) {
    case 'none':
    case 'broken':
      return undefined;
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

/** Fixed, irregular looking value from 0 to 1 per tile. */
export function scatter(column: number, row: number): number {
  const value = Math.sin(column * 12.9898 + row * 78.233) * 43758.5453;
  return value - Math.floor(value);
}

/** Smooth value from 0 to 1 along a line. */
export function noise(position: number, seed: number): number {
  const start = Math.floor(position);
  const share = position - start;
  const eased = share * share * (3 - 2 * share);
  return scatter(start, seed + 0.1) * (1 - eased) + scatter(start + 1, seed + 0.1) * eased;
}

/** Smooth value from 0 to 1 on a plane. */
export function noise2(x: number, y: number, seed: number): number {
  const [left, top] = [Math.floor(x), Math.floor(y)];
  const ease = (share: number): number => share * share * (3 - 2 * share);
  const [right, down] = [ease(x - left), ease(y - top)];
  const value = (column: number, row: number): number => scatter(column + seed * 7.3, row + seed * 3.1);
  return (
    (value(left, top) * (1 - right) + value(left + 1, top) * right) * (1 - down) +
    (value(left, top + 1) * (1 - right) + value(left + 1, top + 1) * right) * down
  );
}

function end(left: boolean, right: boolean): 0 | 1 | 2 {
  return left ? 0 : right ? 2 : 1;
}

function clampedGet<T>(grid: readonly (readonly T[])[], column: number, row: number, none: T): T {
  const line = grid[Math.min(grid.length - 1, Math.max(0, row))] ?? [];
  return line[Math.min(line.length - 1, Math.max(0, column))] ?? none;
}
