import { CAVE_SOLID, CAVE_TERRAIN, type TerrainRules } from '../tilesets/armm1998/terrain';
import type { CaveSheet } from '../tilesets/z4kids';
import type { SheetName } from '../tilesets';
import { assemble, chestTilesOf, obstacleTiles, type Lock, type PlaceMap, type SceneContent } from './assemble';
import { roughenRock } from './rock';
import { drawPlan, layBridges, planRows, raiseWalls, shapeLevels } from './floor-plan';
import { Terrain, type Tile, type TileArea } from './terrain';

/** Exit to the south: opening in the wall below the room. */
export interface Exit {
  readonly column: number;
  readonly row: number;
  readonly columns: number;
}

export interface Interior {
  readonly map: PlaceMap;
  readonly exits: readonly Exit[];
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
    if (scene.landing) keep(...scene.landing);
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

interface DungeonRoom extends Omit<RoomContent, 'landing'> {
  /** Position in the grid of rooms. */
  readonly cell: Tile;
  /** Ground as text, 16 x 14 tiles, see `drawPlan`. Connections and exits are cut out on their own. */
  readonly plan: string;
  /** Whoever falls down here lands in this room. Without it one is back at the entrance. */
  readonly below?: { readonly room: string; readonly at: Tile };
}

interface Link<Id extends string> {
  /** The gate stands in this room. */
  readonly from: Id;
  readonly to: Id;
  readonly lock?: Lock;
}

interface DungeonPlan<Id extends string> {
  /** Colors of the dungeon. */
  readonly sheet: CaveSheet;
  readonly rooms: Readonly<Record<Id, DungeonRoom>>;
  readonly links: readonly Link<Id>[];
  /** Rooms of the lowest row that lead outside. */
  readonly exits: readonly Id[];
}

/**
 * Dungeon made of rooms in a grid. Connections between neighbours are two tiles wide:
 * up and down in columns 7 and 8, sideways in rows 7 and 8.
 */
export function dungeon<Id extends string>(dungeonPlan: DungeonPlan<Id>): Interior {
  const { sheet, rooms, links, exits } = dungeonPlan;
  const list = Object.entries<DungeonRoom>(rooms);
  const width = Math.max(...list.map(([, { cell }]) => cell[0] + 1));
  const height = Math.max(...list.map(([, { cell }]) => cell[1] + 1));
  const corner = ({ cell }: DungeonRoom): { column: number; row: number } => ({
    column: cell[0] * ROOM.columns,
    row: cell[1] * ROOM.rows,
  });

  const terrain = new Terrain(width * ROOM.columns, height * ROOM.rows + 1, '#');
  list.forEach(([id, room]) => {
    const lines = planRows(room.plan);
    if (lines.length !== ROOM.rows || lines.some((line) => line.length !== ROOM.columns)) {
      throw new Error(`The plan of "${id}" must have ${String(ROOM.columns)} x ${String(ROOM.rows)} tiles.`);
    }
    drawPlan(terrain, room.plan, corner(room).column, corner(room).row);
  });

  const passages = links.map(({ from, to, lock }) => {
    const [a, b] = [rooms[from], rooms[to]];
    const [dx, dy] = [b.cell[0] - a.cell[0], b.cell[1] - a.cell[1]];
    if (Math.abs(dx) + Math.abs(dy) !== 1) {
      throw new Error(`"${from}" and "${to}" are not next to each other.`);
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

  const areaOf = (cell: Tile): TileArea => ({
    column: cell[0] * ROOM.columns,
    row: cell[1] * ROOM.rows,
    columns: ROOM.columns,
    // Below the last row there is space for the wall.
    rows: ROOM.rows + (cell[1] === height - 1 ? 1 : 0),
  });

  return finishCave(
    sheet,
    terrain,
    exits.map((id) => {
      const { column, row } = corner(rooms[id]);
      return { column: column + 7, row: row + 13, columns: 2 };
    }),
    list.map(([id, { below, ...room }]) => {
      const lower = below && list.find(([other]) => other === below.room)?.[1];
      if (below && !lower) throw new Error(`Below "${id}" there is no room "${below.room}".`);
      return {
        ...room,
        id,
        area: areaOf(room.cell),
        gates: [...(room.gates ?? []), ...passages.flatMap(({ from, gate }) => (from === id && gate ? [gate] : []))],
        ...(below &&
          lower && {
            landing: [corner(lower).column + below.at[0], corner(lower).row + below.at[1]] as const,
          }),
      };
    }),
  );
}
