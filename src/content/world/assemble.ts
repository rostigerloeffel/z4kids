import type { BreakableKind, Direction, LooseKind, MonsterKind, ObstacleKind, Point, Switch, Treasure, Ware } from '../../core/place';
import { personOf, type PersonId } from '../people';
import { breakableFrames } from '../tilesets/z4kids';
import type { SheetName } from '../tilesets';
import { PROPS, type PlacedProp, type Prop } from '../tilesets/armm1998/props';
import type { TerrainRules } from '../tilesets/armm1998/terrain';
import { closeGaps, closeLanes, plantRim, type Ground, type Rim } from './borders';
import { arrangeTrees, footOf } from './crowns';
import { noise2, scatter, type Terrain, type Tile, type TileArea } from './terrain';
import { carveHills } from './hills';
import { roughenShores } from './shores';
import { layTrails, type TrailSurroundings } from './trails';
import { growWood } from './woods';

export type { PlacedProp };

/** What looks like this can be cut, lifted or burnt, wherever it stands. */
const BREAKABLE_PROPS = new Map<Prop, BreakableKind>([
  [PROPS.bush, 'bush'],
  [PROPS.hedge, 'bush'],
  [PROPS.tallBush, 'bush'],
  [PROPS.thicket, 'withered'],
  [PROPS.thicketWide, 'withered'],
  [PROPS.iceSpikes, 'icicle'],
  [PROPS.crate, 'crate'],
  [PROPS.pot, 'pot'],
  [PROPS.urn, 'pot'],
  [PROPS.leafPot, 'pot'],
]);
const breakableKindOf = (prop: Prop): BreakableKind | undefined => (prop.isHedge ? 'bush' : BREAKABLE_PROPS.get(prop));
/** Share of the ground on which grass grows in clumps: on dark grass and in `grass`. */
const MEADOW_DENSITY = 0.42;
const GRASS_DENSITY = 0.6;

export const TILE_SIZE = 16;

/** Tiles that an obstacle covers, counted from its position. */
const OBSTACLE_TILES: Readonly<Record<ObstacleKind, readonly Tile[]>> = {
  boulder: [[0, 0], [1, 0], [0, 1], [1, 1]],
  peg: [[0, 0]],
  'notched-tree': [[0, 0], [1, 0], [0, 1], [1, 1]],
  // The doorway of a shed and the rubble in front of it
  boards: [[0, 0], [0, 1], [0, 2]],
};

/** Villager who stands at a fixed spot. */
export interface Figure {
  readonly column: number;
  readonly row: number;
  /** Name, looks and texts live in `people.ts`. */
  readonly person: PersonId;
  readonly facing: Direction;
  /** Is busy here and does not walk around. */
  readonly stays?: boolean;
  /** Holds a rod, with the float so many tiles ahead. */
  readonly casts?: number;
}

/** Group of one monster kind. */
export interface Pack {
  readonly kind: MonsterKind;
  readonly tiles: readonly Tile[];
  /** Bosses do not come back, the story remembers their defeat. */
  readonly deed?: string;
  /** Free floor for the heart container of a boss and, off the ways through the room, for the portal. */
  readonly spoils?: { readonly heart: Tile; readonly portal: Tile };
}

/** `key` needs a key, `monsters` a cleared scene, a list names switches and a deed is a step of the story. */
export type Lock = 'key' | 'monsters' | readonly string[] | { readonly deed: string; readonly until?: string };

/** Area filled with trees. `density` 1 is impenetrable, 0.3 a light grove. */
export interface Wood extends TileArea {
  readonly density: number;
  readonly tree?: Prop;
  /** Plants the plateaus instead of the walkable ground. */
  readonly plateau?: boolean;
}

/** Content of a scene. All tiles count from the top left corner of the scene. */
export interface SceneContent {
  readonly id: string;
  /** Position on the map. */
  readonly area: TileArea;
  /** Other pictures than the rest of the map, with the same frame numbers. */
  readonly sheet?: SheetName;
  /** Squares, yards and short paths that only concern this scene. Their edges are worn. */
  readonly paths?: readonly TileArea[];
  /** Streets of single stones with grass between them. Trails end where a scene has them, only at its border they lead on. */
  readonly streets?: readonly TileArea[];
  /** Areas in which the shore has a stone edge. */
  readonly quays?: readonly TileArea[];
  /** Cobbled squares. */
  readonly squares?: readonly TileArea[];
  /** Fields and beds with straight edges. */
  readonly fields?: readonly TileArea[];
  /**
   * Patches of dark grass, in caves of sand, moss or snow. They keep their distance to paths,
   * water and chasms on their own.
   */
  readonly meadows?: readonly {
    readonly center: Tile;
    readonly radiusX: number;
    readonly radiusY: number;
  }[];
  readonly woods?: readonly Wood[];
  /** Areas with high grass. On dark grass it grows on its own. */
  readonly grass?: readonly TileArea[];
  /** Areas that stay free when the forests are planted. */
  readonly clearings?: readonly TileArea[];
  readonly props: readonly PlacedProp[];
  readonly figures?: readonly Figure[];
  readonly hens?: readonly Tile[];
  readonly coins?: readonly Tile[];
  readonly monsters?: readonly Pack[];
  /** What villagers wish for. */
  readonly goods?: readonly { readonly kind: LooseKind; readonly tiles: readonly Tile[] }[];
  /** From every hole in this scene to the tile right below it. Without it one is back at the entrance. */
  readonly drop?: Tile;
  /** Where one arrives from another storey. Stays free. */
  readonly landings?: readonly Tile[];
  /** Switch names are valid for the whole map. */
  readonly levers?: Readonly<Record<string, Tile>>;
  /** Weathercocks. They work like levers and are two tiles high. */
  readonly vanes?: Readonly<Record<string, Tile>>;
  readonly plates?: Readonly<Record<string, Tile>>;
  /** Only fire lights them. The flame covers the tile above. */
  readonly torches?: Readonly<Record<string, Tile>>;
  readonly blocks?: readonly Tile[];
  /** A chest with a staff also takes the tile to the right. */
  readonly chests?: readonly { readonly at: Tile; readonly content: Treasure }[];
  /** For sale, each on a stand. */
  readonly wares?: readonly (Omit<Ware, 'position'> & { readonly at: Tile })[];
  readonly gates?: readonly { readonly tiles: readonly Tile[]; readonly lock: Lock }[];
  /**
   * What only the matching gear removes. A notched tree falls to the right `across` that many tiles
   * of water. Without it, it just disappears.
   */
  readonly obstacles?: readonly { readonly kind: ObstacleKind; readonly at: Tile; readonly across?: number }[];
  /** Dark until the lantern lights it. */
  readonly isDark?: boolean;
  /** Tiles of a chasm with a footbridge that only shows in the light. */
  readonly footbridges?: readonly TileArea[];
  /** Posts for the hook. */
  readonly posts?: readonly Tile[];
  /** Shining crystals. Only the mirror shield turns their light, to one of the `crystals`. */
  readonly beams?: readonly { readonly at: Tile; readonly direction: Direction }[];
  readonly crystals?: Readonly<Record<string, Tile>>;
}

/** Finished map: pictures for the view, obstacles for the core. */
export interface PlaceMap {
  readonly sheet: SheetName;
  readonly columns: number;
  readonly rows: number;
  /** Frames per layer, row and column, -1 is empty. */
  readonly layers: readonly (readonly (readonly number[])[])[];
  readonly scenes: readonly { readonly id: string; readonly area: TileArea; readonly sheet: SheetName }[];
  readonly props: readonly PlacedProp[];
  readonly figures: readonly Figure[];
  readonly solid: readonly (readonly boolean[])[];
  /** Solid tiles that arrows fly over. */
  readonly low: readonly (readonly boolean[])[];
  /** Open water without bridges and rocks. */
  readonly water: readonly (readonly boolean[])[];
  /** Ground on which bushes can grow. */
  readonly soil: readonly (readonly boolean[])[];
  /** Chasms the player can fall into, without the bridges and their railings. */
  readonly pits: readonly Tile[];
  readonly cracks: readonly Tile[];
  readonly drops: readonly { readonly scene: number; readonly offset: Tile }[];
  readonly dark: readonly number[];
  readonly hidden: readonly Tile[];
  readonly posts: readonly Tile[];
  readonly beams: readonly { readonly tile: Tile; readonly direction: Direction }[];
  readonly hens: readonly Tile[];
  /** Middles of the fountains. */
  readonly springs: readonly Tile[];
  readonly coins: readonly Tile[];
  readonly monsters: readonly { readonly kind: MonsterKind; readonly tile: Tile; readonly deed?: string; readonly spoils?: Pack['spoils'] }[];
  readonly goods: readonly { readonly kind: LooseKind; readonly tile: Tile }[];
  readonly switches: readonly {
    readonly id: string;
    readonly kind: Switch['kind'];
    readonly tile: Tile;
  }[];
  readonly gates: readonly { readonly tiles: readonly Tile[]; readonly lock: Lock }[];
  readonly blocks: readonly Tile[];
  readonly chests: readonly { readonly tile: Tile; readonly content: Treasure }[];
  readonly wares: readonly (Omit<Ware, 'position'> & { readonly tile: Tile })[];
  readonly breakables: readonly PlacedBreakable[];
  readonly obstacles: readonly {
    readonly kind: ObstacleKind;
    readonly tiles: readonly Tile[];
    /** Where the trunk of a felled tree lies, from its left end to the right one. */
    readonly trunk: readonly Tile[];
  }[];
}

export interface PlacedBreakable {
  readonly kind: BreakableKind;
  readonly sheet: SheetName;
  readonly frame: number;
  readonly tile: Tile;
  /** Only for parts of something bigger. */
  readonly part?: {
    /** The same number for all parts that belong together. */
    readonly of: number;
    /** What is left once another part is gone. */
    readonly rest: number;
  };
}

/** What the ground of a tile is drawn with. */
export function sheetAt({ sheet, scenes }: Pick<PlaceMap, 'sheet' | 'scenes'>, [column, row]: Tile): SheetName {
  const scene = scenes.find(
    ({ area }) => column >= area.column && column < area.column + area.columns && row >= area.row && row < area.row + area.rows,
  );
  return scene?.sheet ?? sheet;
}

export function at(prop: Prop, ...positions: readonly Tile[]): PlacedProp[] {
  return positions.map(([column, row]) => ({ prop, column, row }));
}

export function tileCenter(column: number, row: number): Point {
  return { x: (column + 0.5) * TILE_SIZE, y: (row + 0.5) * TILE_SIZE };
}

/**
 * Combines terrain and scenes. `solidGround` names the ground characters that are solid.
 * Outdoors, `rim` marks the edge of the world and closes gaps at the borders of the scenes.
 */
export function assemble(
  sheet: PlaceMap['sheet'],
  terrain: Terrain,
  rules: TerrainRules,
  solidGround: string,
  scenes: readonly SceneContent[],
  rim?: Rim,
): PlaceMap {
  const surroundings = surroundingsOf(scenes);
  const things = placeThings(scenes);
  const isKept = keptAround(surroundings, things);
  carveHills(terrain, surroundings.isOccupied, isKept);
  for (const { area, fields = [] } of scenes) {
    fields.forEach((field) => {
      terrain.fill(shift(field, area), 'p');
    });
  }
  // Right at the border of a scene the shore keeps its course, otherwise it would end there abruptly.
  const isAtBorder = ([column, row]: Tile): boolean =>
    [[1, 0], [-1, 0], [0, 1], [0, -1]].some(
      ([dx = 0, dy = 0]) => surroundings.sceneOf([column + dx, row + dy]) !== surroundings.sceneOf([column, row]),
    );
  if (rim) roughenShores(terrain, (tile) => isKept(tile) || isAtBorder(tile));
  layTrails(terrain, surroundings);
  for (const { area, quays = [] } of scenes) {
    quays.forEach((quay) => {
      terrain.quay(shift(quay, area));
    });
  }
  pave(terrain, scenes);
  terrain.smooth(rules);
  layMeadows(terrain, rules, scenes);
  terrain.smooth(rules);

  const placed = scenes.flatMap((scene) => scene.props.map((prop) => shift(prop, scene.area)));
  const props = placed.filter(({ prop }) => !breakableKindOf(prop));
  const breakables = placed.flatMap(({ prop, column, row }, of): PlacedBreakable[] => {
    const kind = breakableKindOf(prop);
    if (!kind) return [];
    const rest = PROPS.bush.frames[0]?.[0] ?? 0;
    const isWhole = prop.frames.flat().length === 1;
    return prop.frames.flatMap((line, dy) =>
      line.flatMap((frame, dx) => frame < 0 ? [] : [{
        kind,
        sheet: prop.sheet,
        frame,
        tile: [column + dx, row + dy],
        ...(!isWhole && { part: { of, rest } }),
      }]),
    );
  });
  const figures = scenes.flatMap((scene) =>
    // Only outside there is room to walk around.
    (scene.figures ?? []).map((figure) => ({ stays: !rim, ...shift(figure, scene.area) })),
  );

  const solid = Array.from({ length: terrain.rows }, (_, row) =>
    Array.from(
      { length: terrain.columns },
      (__, column) =>
        solidGround.includes(terrain.at(column, row)) || terrain.isCliff(column, row),
    ),
  );
  const ground = solid.map((line) => [...line]);
  const occupied = new Set<string>();
  const obstructed = new Set<string>();
  const occupy = (placed: PlacedProp): void => {
    placed.prop.frames.forEach((line, row) => {
      line.forEach((_, column) => {
        occupied.add(key(placed.column + column, placed.row + row));
        const mark = placed.prop.footprint?.[row]?.[column];
        const isSolid = mark === '#' || mark === '^';
        if (isSolid) obstructed.add(key(placed.column + column, placed.row + row));
        const solidLine = solid[placed.row + row];
        if (solidLine && (isSolid || mark === 'o')) {
          solidLine[placed.column + column] = isSolid;
        }
      });
    });
  };
  props.forEach(occupy);
  figures.forEach(({ column, row }) => {
    occupied.add(key(column, row));
    // Somebody on a pier is no water, even if it flows below.
    obstructed.add(key(column, row));
    const line = solid[row];
    if (line) line[column] = true;
  });

  const low = solid.map((line, row) =>
    line.map((isSolid, column) => isSolid && '~xyij'.includes(terrain.at(column, row))),
  );
  const water = solid.map((line, row) =>
    line.map(
      (isSolid, column) =>
        isSolid && terrain.at(column, row) === '~' && !obstructed.has(key(column, row)),
    ),
  );
  const beds = new Set(
    props.flatMap(({ prop, column, row }) =>
      (prop.soil ?? []).flatMap((line, dy) =>
        Array.from(line).flatMap((mark, dx) => (mark === '#' ? [key(column + dx, row + dy)] : [])),
      ),
    ),
  );
  const soil = solid.map((line, row) =>
    line.map((_, column) => terrain.at(column, row) === 'p' || beds.has(key(column, row))),
  );
  const pits: Tile[] = [];
  const cracks: Tile[] = [];
  terrain.each((column, row, symbol) => {
    // Nobody falls through a railing.
    const isOpen = solid[row]?.[column] === true && !obstructed.has(key(column, row));
    if ('xyij'.includes(symbol) && isOpen) pits.push([column, row]);
    if (symbol === '%') cracks.push([column, row]);
  });
  const reserve = ([column, row]: Tile): void => {
    occupied.add(key(column, row));
  };
  const block = ([column, row]: Tile): void => {
    const line = solid[row];
    if (line) line[column] = true;
  };
  breakables.forEach(({ tile }) => {
    reserve(tile);
  });
  [...things.coins, ...things.hens].forEach(reserve);
  [...things.monsters, ...things.goods].forEach(({ tile }) => {
    reserve(tile);
  });
  [...things.posts, ...things.beams.map(({ tile }) => tile), ...things.chests.flatMap(chestTilesOf), ...things.wares.map(({ tile }) => tile), ...things.obstacles.flatMap(({ tiles }) => tiles)].forEach((tile) => {
    reserve(tile);
    block(tile);
  });
  things.switches.forEach(({ kind, tile }) => {
    reserve(tile);
    if (kind !== 'plate') block(tile);
  });

  const trees: PlacedProp[] = [];
  const grow = (placed: readonly PlacedProp[]): void => {
    placed.forEach(occupy);
    trees.push(...placed);
  };
  const surface: Ground = { terrain, scenes, solid, isOccupied: (tile) => occupied.has(key(...tile)) };
  if (rim) grow(plantRim(surface, rim));
  grow(scenes.flatMap((scene) => plant(scene, terrain, occupied)));
  // Closing a gap can open another one around the corner, and a closed lane leaves gaps.
  const close = (borders: Rim): PlacedProp[] => {
    const gaps = closeGaps(surface, borders);
    return gaps.length > 0 ? gaps : closeLanes(surface, borders);
  };
  for (let added = rim ? close(rim) : []; rim && added.length > 0; added = close(rim)) grow(added);
  const closed = new Set(
    [
      ...breakables.map(({ tile }) => tile),
      ...things.gates.flatMap(({ tiles }) => tiles),
      ...things.blocks,
      ...things.obstacles.flatMap(({ tiles }) => tiles),
      ...figures.map(({ column, row }): Tile => [column, row]),
    ].map((tile) => key(...tile)),
  );
  const later = new Set(
    [...things.obstacles, ...things.gates].flatMap(({ tiles }) => tiles).concat(breakables.map(({ tile }) => tile)).map((tile) => key(...tile)),
  );
  const targets = new Set([...things.chests.flatMap(chestTilesOf), ...things.switches.map(({ tile }) => tile)].map((tile) => key(...tile)));
  const all = [...props, ...trees];
  const isTree = ({ prop }: PlacedProp): boolean => prop.footprint?.[0]?.includes('^') === true;
  const arranged = arrangeTrees(
    all.filter(isTree),
    // A notched tree is a tree like all others.
    things.obstacles.filter(({ kind }) => kind === 'notched-tree').flatMap(({ tiles }) => at(PROPS.forestTree, ...tiles.slice(0, 1))),
    {
      scenes,
      solid,
      ground,
      isBlocked: (tile) => closed.has(key(...tile)),
      canGrow: (tile) => !occupied.has(key(...tile)) && '.d'.includes(terrain.at(...tile)) && !terrain.isRoad(...tile),
      // Ice carries on water.
      opensLater: ([column, row]) => later.has(key(column, row)) || water[row]?.[column] === true,
      isTarget: (tile) => targets.has(key(...tile)),
      isUsed: (tile) => occupied.has(key(...tile)) || 'pkc'.includes(terrain.at(...tile)),
    },
  );
  // Some trees have moved.
  all.filter(isTree).forEach(({ column, row }) => {
    for (const [c, r] of [[column, row], [column + 1, row], [column, row + 1], [column + 1, row + 1]] as const) {
      const line = solid[r];
      if (line) line[c] = ground[r]?.[c] === true;
      occupied.delete(key(c, r));
    }
  });
  arranged.trees.forEach(occupy);
  if (rim) breakables.push(...growGrass(sheet, scenes, surface));
  // Last of all, so that nothing grows there.
  arranged.opened.forEach(([column, row]) => {
    const line = solid[row];
    if (line) line[column] = false;
  });
  // Whoever walks around or comes and goes blocks the tile only while standing on it, the core takes care of that.
  figures.forEach(({ person, column, row, stays }) => {
    const line = solid[row];
    if (line && (!stays || personOf(person).stays)) line[column] = false;
  });

  return {
    sheet,
    columns: terrain.columns,
    rows: terrain.rows,
    layers: terrain.layers(rules),
    scenes: scenes.map(({ id, area, sheet: own = sheet }) => ({ id, area, sheet: own })),
    props: [...all.filter((prop) => !isTree(prop)), ...arranged.trees],
    figures,
    solid,
    low,
    water,
    soil,
    pits,
    cracks,
    dark: scenes.flatMap(({ isDark }, scene) => (isDark ? [scene] : [])),
    drops: scenes.flatMap(({ drop }, scene) => (drop ? [{ scene, offset: drop }] : [])),
    ...things,
    springs: props.filter(({ prop }) => prop === PROPS.fountain).map(({ column, row }): Tile => [column + 1, row + 1]),
    // The opening lies in the middle of the two lower tiles.
    switches: [
      ...things.switches,
      ...props
        .filter(({ prop }) => prop === PROPS.fireplace)
        .map(({ column, row }) => ({ id: `hearth ${key(column, row)}`, kind: 'hearth' as const, tile: [column + 0.5, row + 2] as const })),
    ],
    breakables,
  };
}

export function obstacleTiles(kind: ObstacleKind, [column, row]: Tile): Tile[] {
  return OBSTACLE_TILES[kind].map(([dx, dy]) => [column + dx, row + dy]);
}

/** The big chest of an item is two tiles wide. */
export function chestTilesOf({ tile, content }: PlaceMap['chests'][number]): Tile[] {
  const [column, row] = tile;
  return content.kind === 'gear' ? [tile, [column + 1, row]] : [tile];
}

/** Whatever stands somewhere keeps its ground and one tile around it. */
function keptAround(
  { isOccupied, yards }: TrailSurroundings,
  { coins, monsters, goods, chests, obstacles, posts, beams }: ReturnType<typeof placeThings>,
): (tile: Tile) => boolean {
  const kept = new Set(
    [
      ...yards,
      ...coins,
      ...posts,
      ...beams.map(({ tile }) => tile),
      ...[...monsters, ...goods, ...chests].map(({ tile }) => tile),
      ...obstacles.flatMap(({ tiles }) => tiles),
    ].map((tile) => key(...tile)),
  );
  return ([column, row]) =>
    [-1, 0, 1].some((dy) =>
      [-1, 0, 1].some((dx) => isOccupied([column + dx, row + dy]) || kept.has(key(column + dx, row + dy))),
    );
}

function surroundingsOf(scenes: readonly SceneContent[]): TrailSurroundings {
  const objects = new Set<string>();
  const yards = new Map<string, Tile>();
  const visit = ({ column, row, columns, rows }: TileArea, mark: (tile: Tile) => void): void => {
    for (let r = row; r < row + rows; r++) {
      for (let c = column; c < column + columns; c++) mark([c, r]);
    }
  };
  for (const { area, paths = [], streets = [], squares = [], props, figures = [] } of scenes) {
    [...paths, ...streets, ...squares].forEach((path) => {
      visit(shift(path, area), (tile) => yards.set(key(...tile), tile));
    });
    props.forEach(({ prop, column, row }) => {
      const size = { columns: prop.frames[0]?.length ?? 0, rows: prop.frames.length };
      visit(shift({ column, row, ...size }, area), (tile) => objects.add(key(...tile)));
    });
    figures.forEach(({ column, row }) => {
      objects.add(key(area.column + column, area.row + row));
    });
  }
  return {
    yards: [...yards.values()],
    isOccupied: (tile) => objects.has(key(...tile)),
    sceneOf: ([column, row]) =>
      scenes.findIndex(
        ({ area }) =>
          column >= area.column &&
          column < area.column + area.columns &&
          row >= area.row &&
          row < area.row + area.rows,
      ),
  };
}

/** Clumps look more natural than single tufts. Doors, paths and things stay free. */
function growGrass(
  sheet: SheetName,
  scenes: readonly SceneContent[],
  { terrain, solid, isOccupied }: Ground,
): PlacedBreakable[] {
  const { tuft } = breakableFrames(sheet);
  const areas = scenes.flatMap(({ area, grass = [] }) =>
    grass.map((item) => shift(item, area)),
  );
  const tufts: PlacedBreakable[] = [];
  terrain.each((column, row, symbol) => {
    const isPlanted = areas.some(
      (area) =>
        column >= area.column &&
        column < area.column + area.columns &&
        row >= area.row &&
        row < area.row + area.rows,
    );
    const density = isPlanted ? GRASS_DENSITY : symbol === 'd' ? MEADOW_DENSITY : 0;
    const isClump = noise2(column / 2.2, row / 2.2, 17) < density;
    if (!isClump || scatter(column, row + 0.5) < 0.08 || !'.d'.includes(symbol)) return;
    // Nor between the stones of a street
    if ([-1, 0, 1].some((dy) => [-1, 0, 1].some((dx) => 'kc'.includes(terrain.at(column + dx, row + dy))))) return;
    if (solid[row]?.[column] !== false || isOccupied([column, row])) return;
    tufts.push({ kind: 'grass', sheet: 'breakables', frame: tuft, tile: [column, row] });
  });
  return tufts;
}

/** Converts everything movable and usable to tiles of the map. */
function placeThings(
  scenes: readonly SceneContent[],
): Pick<PlaceMap, 'hens' | 'coins' | 'monsters' | 'goods' | 'switches' | 'gates' | 'blocks' | 'chests' | 'wares' | 'obstacles' | 'hidden' | 'posts' | 'beams'> {
  const collect = <T>(pick: (scene: SceneContent, move: (tile: Tile) => Tile) => readonly T[]): T[] =>
    scenes.flatMap((scene) =>
      pick(scene, ([column, row]) => [scene.area.column + column, scene.area.row + row]),
    );
  const named = (kind: Switch['kind'], tiles: Readonly<Record<string, Tile>> = {}): PlaceMap['switches'] =>
    Object.entries(tiles).map(([id, tile]) => ({ id, kind, tile }));
  return {
    hens: collect(({ hens = [] }, move) => hens.map(move)),
    coins: collect(({ coins = [] }, move) => coins.map(move)),
    monsters: collect(({ monsters = [] }, move) =>
      monsters.flatMap(({ tiles, spoils, ...pack }) =>
        tiles.map((tile) => ({
          ...pack,
          tile: move(tile),
          ...(spoils && { spoils: { heart: move(spoils.heart), portal: move(spoils.portal) } }),
        })),
      ),
    ),
    goods: collect(({ goods = [] }, move) =>
      goods.flatMap(({ kind, tiles }) => tiles.map((tile) => ({ kind, tile: move(tile) }))),
    ),
    switches: collect(({ levers, vanes, plates, torches, crystals }, move) =>
      [...named('lever', levers), ...named('vane', vanes), ...named('plate', plates), ...named('torch', torches), ...named('crystal', crystals)].map((item) => ({
        ...item,
        tile: move(item.tile),
      })),
    ),
    gates: collect(({ gates = [] }, move) =>
      gates.map(({ tiles, lock }) => ({ lock, tiles: tiles.map(move) })),
    ),
    hidden: collect(({ footbridges = [] }, move) =>
      footbridges.flatMap(({ column, row, columns, rows }) =>
        Array.from({ length: columns * rows }, (_, index) =>
          move([column + (index % columns), row + Math.floor(index / columns)]),
        ),
      ),
    ),
    beams: collect(({ beams = [] }, move) => beams.map(({ at: tile, direction }) => ({ tile: move(tile), direction }))),
    posts: collect(({ posts = [] }, move) => posts.map(move)),
    blocks: collect(({ blocks = [] }, move) => blocks.map(move)),
    chests: collect(({ chests = [] }, move) =>
      chests.map(({ at: tile, content }) => ({ content, tile: move(tile) })),
    ),
    wares: collect(({ wares = [] }, move) => wares.map(({ at: tile, ...ware }) => ({ ...ware, tile: move(tile) }))),
    obstacles: collect(({ obstacles = [] }, move) =>
      obstacles.map(({ kind, at, across }) => {
        const [column, row] = move(at);
        // It lies on both banks.
        const length = across === undefined ? 0 : across + 2;
        return {
          kind,
          tiles: obstacleTiles(kind, [column, row]),
          trunk: Array.from({ length }, (_, index): Tile => [column + 1 + index, row + 1]),
        };
      }),
    ),
  };
}

/** Two tiles of distance to other grounds, otherwise two transitions meet on one tile. */
function layMeadows(terrain: Terrain, rules: TerrainRules, scenes: readonly SceneContent[]): void {
  const others = rules.transitions.flatMap(({ base, other }) => (base === '.' ? Array.from(other) : []));
  const free: Tile[] = [];
  terrain.each((column, row, symbol) => {
    if (symbol !== '.') return;
    for (let r = row - 2; r <= row + 2; r++) {
      for (let c = column - 2; c <= column + 2; c++) {
        if (others.includes(terrain.at(c, r)) || terrain.isCliff(c, r)) return;
      }
    }
    free.push([column, row]);
  });
  for (const { area, meadows = [] } of scenes) {
    for (const { center, radiusX, radiusY } of meadows) {
      for (const [column, row] of free) {
        const x = (column - area.column - center[0]) / radiusX;
        const y = (row - area.row - center[1]) / radiusY;
        // The edge of the ellipse wavers, otherwise the patch looks mown.
        if (x ** 2 + y ** 2 < 0.45 + noise2(column / 2.5, row / 2.5, 13)) terrain.set(column, row, 'd');
      }
    }
  }
}

/** Streets replace the trails of a scene. Around its border one still sees where the trails come from. */
function pave(terrain: Terrain, scenes: readonly SceneContent[]): void {
  const BORDER = 3;
  for (const { area, streets, squares = [], fields = [] } of scenes) {
    if (!streets) continue;
    const isIn = (areas: readonly TileArea[], column: number, row: number): boolean =>
      areas.some((one) => column >= one.column && column < one.column + one.columns && row >= one.row && row < one.row + one.rows);
    for (let row = 0; row < area.rows; row++) {
      for (let column = 0; column < area.columns; column++) {
        const [c, r] = [area.column + column, area.row + row];
        const depth = Math.min(column, row, area.columns - 1 - column, area.rows - 1 - row);
        // The trail narrows before the street begins, so that it does not end like cut off.
        const isTrail = depth < BORDER - 1 || (depth === BORDER - 1 && isIn(streets, column, row));
        if (!isTrail && !isIn(fields, column, row) && terrain.at(c, r) === 'p') terrain.set(c, r, '.');
      }
    }
    const lay = (areas: readonly TileArea[], symbol: string): void => {
      areas.forEach((one) => {
        for (let row = 0; row < one.rows; row++) {
          for (let column = 0; column < one.columns; column++) terrain.lay(area.column + one.column + column, area.row + one.row + row, symbol);
        }
      });
    };
    lay(streets, 'k');
    lay(squares, 'c');
  }
}

/** Plants the trees of a scene, one tile away from paths and water. */
function plant(scene: SceneContent, terrain: Terrain, occupied: ReadonlySet<string>): PlacedProp[] {
  const { area, woods = [], clearings = [] } = scene;
  const trees: PlacedProp[] = [];
  const taken = new Set<string>();

  const isFree = (column: number, row: number, height: number): boolean => {
    if (terrain.height(column, row) !== height) return false;
    for (let r = row - 1; r <= row + 2; r++) {
      for (let c = column - 1; c <= column + 2; c++) {
        const inside = r >= row && r < row + 2 && c >= column && c < column + 2;
        if (!'.d'.includes(terrain.at(c, r)) || terrain.isRoad(c, r)) return false;
        // On plateaus the edge stays free, below only the cliff itself.
        if ((inside || height > 0) && terrain.height(c, r) !== height) return false;
        if (inside && (terrain.wallRow(c, r) > 0 || taken.has(key(c, r)))) return false;
        if (inside && occupied.has(key(c, r))) return false;
      }
    }
    return !clearings.some((clearing) => {
      const { column: left, row: top, columns, rows } = shift(clearing, area);
      return column + 1 >= left && column < left + columns && row + 1 >= top && row < top + rows;
    });
  };

  for (const { density, tree = PROPS.forestTree, plateau = false, ...local } of woods) {
    const heights = plateau ? [1, 2] : [0];
    const spots = growWood(shift(local, area), area, density, ([column, row]) =>
      heights.some((height) => isFree(column, row, height)),
    );
    for (const [column, row] of spots) {
      trees.push(row < area.row ? { prop: footOf(tree), column, row: area.row } : { prop: tree, column, row });
      for (const [c, r] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
        taken.add(key(column + c, row + r));
      }
    }
  }
  return trees;
}

function shift<T extends { readonly column: number; readonly row: number }>(
  item: T,
  origin: { readonly column: number; readonly row: number },
): T {
  return { ...item, column: item.column + origin.column, row: item.row + origin.row };
}

function key(column: number, row: number): string {
  return `${String(column)},${String(row)}`;
}
