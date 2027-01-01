import { CAVE_SOLID, CAVE_TERRAIN, type TerrainRules } from '../tilesets/armm1998/terrain';
import { PROPS } from '../tilesets/armm1998/props';
import type { CaveSheet } from '../tilesets/z4kids';
import type { SheetName } from '../tilesets';
import { assemble, at as place, chestTilesOf, obstacleTiles, type Lock, type PlaceMap, type SceneContent } from './assemble';
import { roughenRock } from './rock';
import { drawPlan, layBridges, planRows, raiseWalls, shapeLevels } from './floor-plan';
import { Terrain, type Tile, type TileArea } from './terrain';

/** Exit to the south: opening in the wall below the room. */
export interface Exit {
  readonly column: number;
  readonly row: number;
  readonly columns: number;
}

/** Stairwell of two tiles in the wall. */
export interface Stairs {
  /** Its lower left tile. */
  readonly tile: Tile;
  /** The same tile one storey further. */
  readonly to: Tile;
  readonly way: 'up' | 'down';
}

/** One floor of a dungeon and where it lies on the map. */
export interface Storey {
  /** 0 at the entrance, -1 right below, 1 right above. */
  readonly storey: number;
  readonly area: TileArea;
}

export interface Interior {
  readonly map: PlaceMap;
  readonly exits: readonly Exit[];
  readonly stairs?: readonly Stairs[];
  /** From the lowest to the highest. */
  readonly storeys?: readonly Storey[];
}

/** Content of a room. There are no paths and forests indoors. */
export type RoomContent = Omit<SceneContent, 'id' | 'area' | 'paths' | 'woods' | 'clearings'>;

interface HousePlan {
  readonly rules: TerrainRules;
  readonly size: Tile;
  /** Their upper two rows become the wall. */
  readonly rooms: readonly TileArea[];
  readonly exits: readonly Exit[];
  readonly scenes: readonly SceneContent[];
}

const DARKNESS = 42;

/** Houses and halls consist of rectangles. */
export function build({ rules, size, rooms, exits, scenes }: HousePlan): Interior {
  const [columns, rows] = size;
  const terrain = new Terrain(columns, rows, '#');
  rooms.forEach((room) => {
    terrain.fill(room, '.');
  });
  raiseWalls(terrain);
  return finish('interior', terrain, rules, '#wv', exits, scenes);
}

/** Colors of what people have built. */
const TEMPLES: ReadonlySet<CaveSheet> = new Set(['icetemple', 'sandstone', 'castle']);

interface CavePlan {
  readonly sheet: CaveSheet;
  /** Ground as text, see `drawPlan`. */
  readonly plan: string;
  readonly exits: readonly Exit[];
  readonly scenes: readonly SceneContent[];
}

/** A cave of any size with a hand-drawn ground. */
export function cave({ sheet, plan, exits, scenes }: CavePlan): Interior {
  const lines = planRows(plan);
  const terrain = new Terrain(lines[0]?.length ?? 0, lines.length, '#');
  drawPlan(terrain, plan, 0, 0);
  return finishCave(sheet, terrain, exits, scenes);
}

/** Everything one uses with the tiles around it, and the bare tiles of the decoration. */
function protect(exits: readonly Exit[], scenes: readonly SceneContent[]): (tile: Tile) => boolean {
  const kept = new Set<string>();
  const keep = (column: number, row: number, columns = 1, rows = 1, margin = 1): void => {
    for (let r = row - margin; r < row + rows + margin; r++) {
      for (let c = column - margin; c < column + columns + margin; c++) kept.add(`${String(c)},${String(r)}`);
    }
  };
  exits.forEach(({ column, row, columns }) => {
    keep(column, row - 1, columns, 2);
  });
  for (const scene of scenes) {
    const { column, row } = scene.area;
    const tiles = [
      ...(scene.coins ?? []),
      ...(scene.blocks ?? []),
      ...(scene.posts ?? []),
      ...(scene.beams ?? []).map(({ at: tile }) => tile),
      ...Object.values(scene.crystals ?? {}),
      ...Object.values(scene.levers ?? {}),
      ...Object.values(scene.plates ?? {}),
      ...Object.values(scene.torches ?? {}),
      ...(scene.monsters ?? []).flatMap((pack) => pack.tiles),
      ...(scene.goods ?? []).flatMap((goods) => goods.tiles),
      ...(scene.gates ?? []).flatMap((gate) => gate.tiles),
      ...(scene.chests ?? []).flatMap(({ at: tile, content }) => chestTilesOf({ tile, content })),
      ...(scene.obstacles ?? []).flatMap(({ kind, at }) => obstacleTiles(kind, at)),
      ...(scene.figures ?? []).map((figure): Tile => [figure.column, figure.row]),
    ];
    tiles.forEach(([c, r]) => {
      keep(column + c, row + r);
    });
    scene.props.forEach(({ prop, column: c, row: r }) => {
      keep(column + c, row + r, prop.frames[0]?.length ?? 1, prop.frames.length, 0);
    });
    // Two tiles of bank, otherwise the rock narrows the path right behind the bridge.
    (scene.footbridges ?? []).forEach((area) => {
      keep(column + area.column, row + area.row, area.columns, area.rows, 2);
    });
    (scene.landings ?? []).forEach(([c, r]) => {
      keep(column + c, row + r);
    });
  }
  return ([column, row]) => kept.has(`${String(column)},${String(row)}`);
}

function finishCave(
  sheet: CaveSheet,
  terrain: Terrain,
  exits: readonly Exit[],
  scenes: readonly SceneContent[],
): Interior {
  const bridges = layBridges(terrain);
  // Temples are built by people, their walls stay straight.
  if (!TEMPLES.has(sheet)) roughenRock(terrain, protect(exits, scenes));
  // Rock that is too thin disappears before the walls are placed below it.
  terrain.smooth({
    fill: {},
    transitions: CAVE_TERRAIN.transitions
      .filter(({ base }) => base === '#')
      .map((transition) => ({ ...transition, other: `${transition.other}^mS` })),
  });
  raiseWalls(terrain);
  shapeLevels(terrain);
  const [first, ...others] = scenes;
  if (!first) throw new Error('A cave needs at least one scene.');
  const { column, row } = first.area;
  const planks = bridges.map((bridge) => ({
    ...bridge,
    column: bridge.column - column,
    row: bridge.row - row,
  }));
  return finish(sheet, terrain, CAVE_TERRAIN, CAVE_SOLID, exits, [
    { ...first, props: [...planks, ...first.props] },
    ...others,
  ]);
}

function finish(
  sheet: SheetName,
  terrain: Terrain,
  rules: TerrainRules,
  solid: string,
  exits: readonly Exit[],
  scenes: readonly SceneContent[],
): Interior {
  exits.forEach((exit) => {
    terrain.fill({ ...exit, rows: 1 }, '.');
  });
  const map = assemble(sheet, terrain, rules, solid, scenes);
  // Below an exit it stays dark, the edge of a wall would look closed.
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

/** A room fills one screen. */
const ROOM = { columns: 16, rows: 14 } as const;

interface DungeonRoom extends Omit<RoomContent, 'drop' | 'landings' | 'sheet'> {
  /** Only for rooms in other colors than the rest of the dungeon. */
  readonly sheet?: CaveSheet;
  /** Position in the grid of its storey. The same cell one storey lower lies right below. */
  readonly cell: Tile;
  /** 0 at the entrance, -1 right below, 1 right above. */
  readonly storey?: number;
  /** Ground as text, 16 x 14 tiles, see `drawPlan`. Connections and exits are cut out on their own. */
  readonly plan: string;
}

interface Link<Id extends string> {
  /** The gate stands in this room. */
  readonly from: Id;
  readonly to: Id;
  readonly lock?: Lock;
  /**
   * Between two storeys: lower left tile of the stairwell in the wall. It counts for both rooms, so
   * one comes out exactly above or below.
   */
  readonly stairs?: Tile;
}

interface DungeonPlan<Id extends string> {
  /** Colors of the dungeon. */
  readonly sheet: CaveSheet;
  readonly rooms: Readonly<Record<Id, DungeonRoom>>;
  readonly links: readonly Link<Id>[];
  /** Rooms that lead outside to the south. No room of the same storey lies there. */
  readonly exits: readonly Id[];
}

/** From the ground down, then up. So rooms keep their place on the map when a storey is added. */
function storeysOf(rooms: readonly DungeonRoom[]): number[] {
  const order = (storey: number): number => (storey <= 0 ? -storey : 1000 + storey);
  return [...new Set(rooms.map(({ storey = 0 }) => storey))].sort((a, b) => order(a) - order(b));
}

/**
 * Dungeon made of rooms in a grid, one grid per storey. Connections between neighbours are two tiles
 * wide: up and down in columns 7 and 8, sideways in rows 7 and 8. Stairs connect rooms that lie right
 * above each other, and holes lead to the same tile of the room below. On the map the storeys lie side by side.
 */
export function dungeon<Id extends string>(dungeonPlan: DungeonPlan<Id>): Interior {
  const { sheet, rooms, links, exits } = dungeonPlan;
  const list = Object.entries<DungeonRoom>(rooms);
  const storeys = storeysOf(list.map(([, room]) => room));
  const widthOf = (storey: number): number =>
    Math.max(...list.map(([, { cell, storey: own = 0 }]) => (own === storey ? cell[0] + 1 : 0)));
  const sum = (numbers: readonly number[]): number => numbers.reduce((total, number) => total + number, 0);
  const width = sum(storeys.map(widthOf));
  const height = Math.max(...list.map(([, { cell }]) => cell[1] + 1));
  const corner = ({ cell, storey = 0 }: Pick<DungeonRoom, 'cell' | 'storey'>): { column: number; row: number } => ({
    column: (sum(storeys.slice(0, storeys.indexOf(storey)).map(widthOf)) + cell[0]) * ROOM.columns,
    row: cell[1] * ROOM.rows,
  });
  const roomAt = ([x, y]: Tile, storey: number): readonly [string, DungeonRoom] | undefined =>
    list.find(([, { cell, storey: own = 0 }]) => own === storey && cell[0] === x && cell[1] === y);

  const plans = new Map(list.map(([id, { plan }]) => [id, planRows(plan)]));
  const symbolAt = (id: string, [column, row]: Tile): string => plans.get(id)?.[row]?.[column] ?? '#';
  const terrain = new Terrain(width * ROOM.columns, height * ROOM.rows + 1, '#');
  list.forEach(([id, room]) => {
    const lines = plans.get(id) ?? [];
    if (lines.length !== ROOM.rows || lines.some((line) => line.length !== ROOM.columns)) {
      throw new Error(`The plan of "${id}" must have ${String(ROOM.columns)} x ${String(ROOM.rows)} tiles.`);
    }
    if (roomAt(room.cell, room.storey ?? 0)?.[0] !== id) throw new Error(`"${id}" lies where another room is.`);
    drawPlan(terrain, room.plan, corner(room).column, corner(room).row);
  });

  const wells: { readonly room: Id; readonly tile: Tile; readonly to: Tile; readonly way: Stairs['way'] }[] = [];
  const passages = links.map(({ from, to, lock, stairs }) => {
    const [a, b] = [rooms[from], rooms[to]];
    const [dx, dy] = [b.cell[0] - a.cell[0], b.cell[1] - a.cell[1]];
    const climb = (b.storey ?? 0) - (a.storey ?? 0);
    if (stairs) {
      if (dx !== 0 || dy !== 0 || Math.abs(climb) !== 1) {
        throw new Error(`"${from}" and "${to}" do not lie right above each other.`);
      }
      const [column, row] = stairs;
      const tiles: Tile[] = [stairs, [column + 1, row]];
      for (const [id, other, way] of [[from, b, climb], [to, a, -climb]] as const) {
        const isWall = tiles.every(
          ([c]) => symbolAt(id, [c, row]) === 'w' && symbolAt(id, [c, row - 1]) === 'w' && '.,'.includes(symbolAt(id, [c, row + 1])),
        );
        if (!isWall) throw new Error(`In "${id}" the stairs at ${stairs.join(',')} need two rows of wall and floor in front.`);
        const { column: left, row: top } = corner(other);
        wells.push({ room: id, tile: stairs, to: [left + column, top + row], way: way > 0 ? 'up' : 'down' });
      }
      return { from, gate: lock && { tiles, lock } };
    }
    if (climb !== 0 || Math.abs(dx) + Math.abs(dy) !== 1) {
      throw new Error(`"${from}" and "${to}" are not next to each other. Between storeys there have to be stairs.`);
    }
    const { column, row } = corner(dx + dy > 0 ? a : b);
    // Only rock is cut away, so rooms keep their ground.
    const area =
      dx === 0
        ? { column: column + 7, row: row + 12, columns: 2, rows: 5 }
        : { column: column + 14, row: row + 5, columns: 4, rows: 4 };
    terrain.each((c, r, symbol) => {
      const isInside =
        c >= area.column && c < area.column + area.columns && r >= area.row && r < area.row + area.rows;
      if (isInside && symbol === '#') terrain.set(c, r, '.');
    });
    const tiles: Tile[] =
      dx === 0
        ? [7, 8].map((c) => [c, dy > 0 ? 13 : 2])
        : [7, 8].map((r) => [dx > 0 ? 15 : 0, r]);
    return { from, gate: lock && { tiles, lock } };
  });

  const areaOf = (id: string, room: DungeonRoom): TileArea => ({
    ...corner(room),
    columns: ROOM.columns,
    // Below the last row and below an exit there is space for the wall.
    rows: ROOM.rows + (room.cell[1] === height - 1 || exits.some((exit) => exit === id) ? 1 : 0),
  });

  /** Holes in the plan of a room. Below them has to be floor. */
  const holesOf = (id: string): Tile[] =>
    (plans.get(id) ?? []).flatMap((line, row) =>
      Array.from(line).flatMap((symbol, column): Tile[] => ('x%'.includes(symbol) ? [[column, row]] : [])),
    );

  const interior = finishCave(
    sheet,
    terrain,
    exits.map((id) => {
      const { column, row } = corner(rooms[id]);
      return { column: column + 7, row: row + 13, columns: 2 };
    }),
    list.map(([id, room]) => {
      const { storey = 0, cell } = room;
      const lower = roomAt(cell, storey - 1)?.[1];
      const above = roomAt(cell, storey + 1);
      const holes = above ? holesOf(above[0]) : [];
      const closed = holes.filter((hole) => !'.,'.includes(symbolAt(id, hole)));
      if (closed.length > 0) throw new Error(`In "${id}" there is no floor below the hole at ${closed.join(' ')}.`);
      const own = wells.filter((well) => well.room === id);
      const { column, row } = corner(room);
      return {
        ...room,
        id,
        area: areaOf(id, room),
        props: [
          ...own.flatMap(({ tile: [c, r], way }) => place(way === 'up' ? PROPS.stairsUp : PROPS.stairsDown, [c, r - 1])),
          ...room.props,
        ],
        gates: [...(room.gates ?? []), ...passages.flatMap(({ from, gate }) => (from === id && gate ? [gate] : []))],
        landings: [...holes, ...own.flatMap(({ tile: [c, r] }): Tile[] => [[c, r + 1], [c + 1, r + 1]])],
        ...(lower && { drop: [corner(lower).column - column, corner(lower).row - row] as const }),
      };
    }),
  );
  const stairs = wells.map(({ room, tile: [c, r], to, way }): Stairs => {
    const { column, row } = corner(rooms[room]);
    return { tile: [column + c, row + r], to, way };
  });
  const floors = storeys
    .map((storey): Storey => ({
      storey,
      // Every grid begins at the same corner, so the same place on two floors lies right above each other.
      area: { ...corner({ cell: [0, 0], storey }), columns: widthOf(storey) * ROOM.columns, rows: terrain.rows },
    }))
    .sort((a, b) => a.storey - b.storey);
  return { ...interior, stairs, storeys: floors };
}
