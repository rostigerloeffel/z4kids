import { CAVE_TERRAIN, type TerrainRules } from '../tilesets/armm1998/terrain';
import { assemble, type Lock, type PlaceMap, type SceneContent } from './assemble';
import { Terrain, type Tile, type TileArea } from './terrain';

/** Ausgang nach unten: Öffnung in der Mauer unter dem Raum. */
export interface Exit {
  readonly column: number;
  readonly row: number;
  readonly columns: number;
}

export interface Interior {
  readonly map: PlaceMap;
  readonly exits: readonly Exit[];
}

/** Inhalt eines Raums. Gelände wie Wege und Wälder gibt es drinnen nicht. */
export type RoomContent = Omit<SceneContent, 'id' | 'area' | 'paths' | 'woods' | 'meadows' | 'clearings'>;

interface Plan {
  readonly rules: TerrainRules;
  readonly size: Tile;
  /** Räume und Gänge. Die oberen beiden Reihen werden zur Wand. */
  readonly rooms: readonly TileArea[];
  readonly water?: readonly TileArea[];
  /** Fels, der in einem Raum stehen bleibt. */
  readonly rock?: readonly TileArea[];
  readonly exits: readonly Exit[];
  readonly scenes: readonly SceneContent[];
}

const DARKNESS = 42;

export function build({ rules, size, rooms, water = [], rock = [], exits, scenes }: Plan): Interior {
  const [columns, rows] = size;
  const terrain = new Terrain(columns, rows, '#');
  rooms.forEach((room) => {
    terrain.fill(room, '.');
  });
  rock.forEach((area) => {
    terrain.fill(area, '#');
  });
  const walls: [Tile, string][] = [];
  terrain.each((column, row, symbol) => {
    if (symbol !== '.') return;
    if (terrain.at(column, row - 1) === '#') walls.push([[column, row], 'w']);
    else if (terrain.at(column, row - 2) === '#') walls.push([[column, row], 'v']);
  });
  walls.forEach(([[column, row], symbol]) => {
    terrain.set(column, row, symbol);
  });
  water.forEach((pool) => {
    terrain.fill(pool, '~');
  });
  exits.forEach((exit) => {
    terrain.fill({ ...exit, rows: 1 }, '.');
  });

  const sheet = rules === CAVE_TERRAIN ? 'cave' : 'interior';
  const map = assemble(sheet, terrain, rules, '#wv~', scenes);
  // Unter einem Ausgang bleibt es dunkel, ein Mauerrand sähe verschlossen aus.
  const layers = map.layers.map((layer, index) =>
    index > 0
      ? layer
      : layer.map((line, row) =>
          line.map((frame, column) =>
            exits.some(
              (exit) =>
                row === exit.row + 1 &&
                column >= exit.column - 1 &&
                column <= exit.column + exit.columns,
            )
              ? DARKNESS
              : frame,
          ),
        ),
  );
  return { map: { ...map, layers }, exits };
}

/** Ein Raum füllt einen Bildschirm. Innen sind die Spalten 1 bis 14 und die Zeilen 3 bis 12 frei. */
const ROOM = { columns: 16, rows: 14 } as const;

interface DungeonRoom extends RoomContent {
  /** Platz im Raster der Räume. */
  readonly cell: Tile;
  readonly water?: readonly TileArea[];
  /** Fels im Raum. Die unteren beiden Reihen darunter werden zur Wand. */
  readonly rock?: readonly TileArea[];
}

interface Link<Id extends string> {
  /** In diesem Raum steht das Tor. */
  readonly from: Id;
  readonly to: Id;
  readonly lock?: Lock;
}

interface DungeonPlan<Id extends string> {
  readonly rules?: TerrainRules;
  readonly rooms: Readonly<Record<Id, DungeonRoom>>;
  readonly links: readonly Link<Id>[];
  /** Räume der untersten Reihe, aus denen es nach draußen geht. */
  readonly exits: readonly Id[];
}

/**
 * Dungeon aus Räumen im Raster. Verbindungen zwischen Nachbarn sind zwei Kacheln breit:
 * nach oben und unten in den Spalten 7 und 8, zur Seite in den Zeilen 7 und 8.
 */
export function dungeon<Id extends string>(plan: DungeonPlan<Id>): Interior {
  const { rules = CAVE_TERRAIN, rooms, links, exits } = plan;
  const list = Object.entries<DungeonRoom>(rooms);
  const width = Math.max(...list.map(([, { cell }]) => cell[0] + 1));
  const height = Math.max(...list.map(([, { cell }]) => cell[1] + 1));
  const corner = ({ cell }: DungeonRoom): { column: number; row: number } => ({
    column: cell[0] * ROOM.columns,
    row: cell[1] * ROOM.rows,
  });
  const place = (room: DungeonRoom, { column, row, ...size }: TileArea): TileArea => ({
    ...size,
    column: corner(room).column + column,
    row: corner(room).row + row,
  });

  const corridors = links.map(({ from, to, lock }) => {
    const [a, b] = [rooms[from], rooms[to]];
    const [dx, dy] = [b.cell[0] - a.cell[0], b.cell[1] - a.cell[1]];
    if (Math.abs(dx) + Math.abs(dy) !== 1) {
      throw new Error(`"${from}" und "${to}" liegen nicht nebeneinander.`);
    }
    const first = dx + dy > 0 ? a : b;
    const area = place(
      first,
      dx === 0
        ? { column: 7, row: 12, columns: 2, rows: 5 }
        : { column: 14, row: 5, columns: 4, rows: 4 },
    );
    const tiles: Tile[] =
      dx === 0
        ? [7, 8].map((column) => [column, dy > 0 ? 13 : 2])
        : [7, 8].map((row) => [dx > 0 ? 15 : 0, row]);
    return { from, area, gate: lock && { tiles, lock } };
  });

  const areaOf = (cell: Tile): TileArea => ({
    column: cell[0] * ROOM.columns,
    row: cell[1] * ROOM.rows,
    columns: ROOM.columns,
    // Unter der letzten Reihe bleibt Platz für die Mauer.
    rows: ROOM.rows + (cell[1] === height - 1 ? 1 : 0),
  });

  return build({
    rules,
    size: [width * ROOM.columns, height * ROOM.rows + 1],
    rooms: [
      ...list.map(([, room]) => place(room, { column: 1, row: 1, columns: 14, rows: 12 })),
      ...corridors.map(({ area }) => area),
    ],
    rock: list.flatMap(([, room]) => (room.rock ?? []).map((area) => place(room, area))),
    water: list.flatMap(([, room]) => (room.water ?? []).map((area) => place(room, area))),
    exits: exits.map((id) => {
      const { column, row } = corner(rooms[id]);
      return { column: column + 7, row: row + 13, columns: 2 };
    }),
    scenes: [
      ...list.map(([id, room]) => ({
        ...room,
        id,
        area: areaOf(room.cell),
        gates: corridors.flatMap(({ from, gate }) => (from === id && gate ? [gate] : [])),
      })),
    ],
  });
}
