import type { Direction, GoodsKind, MonsterKind, Point, Treasure } from '../../core/place';
import type { PersonId } from '../people';
import type { SheetName } from '../tilesets';
import { PROPS, type Prop } from '../tilesets/armm1998/props';
import type { TerrainRules } from '../tilesets/armm1998/terrain';
import type { Terrain, Tile, TileArea } from './terrain';

export const TILE_SIZE = 16;

export interface PlacedProp {
  readonly prop: Prop;
  readonly column: number;
  readonly row: number;
}

/** Dorfbewohner, der an seinem Platz steht. */
export interface Figure {
  readonly column: number;
  readonly row: number;
  /** Name, Aussehen und Texte stehen in `people.ts`. */
  readonly person: PersonId;
  readonly facing: Direction;
}

/** Gruppe einer Monsterart. */
export interface Pack {
  readonly kind: MonsterKind;
  readonly tiles: readonly Tile[];
}

/** `key` braucht einen Schlüssel, `monsters` eine geräumte Szene, eine Liste nennt Schalter. */
export type Lock = 'key' | 'monsters' | readonly string[];

/** Mit Bäumen gefüllte Fläche. `density` 1 ist undurchdringlich, 0.3 ein lichter Hain. */
export interface Wood extends TileArea {
  readonly density: number;
  readonly tree?: Prop;
  /** Bewaldet die Hochflächen statt des begehbaren Bodens. */
  readonly plateau?: boolean;
}

/** Inhalt einer Szene. Alle Kacheln zählen ab der linken oberen Ecke der Szene. */
export interface SceneContent {
  readonly id: string;
  /** Lage auf der Karte. */
  readonly area: TileArea;
  /** Plätze, Höfe, Beete und kurze Wege, die nur diese Szene betreffen. */
  readonly paths?: readonly TileArea[];
  /** Flecken aus dunklem Gras. Sie halten von selbst Abstand zu Wegen und Wasser. */
  readonly meadows?: readonly {
    readonly center: Tile;
    readonly radiusX: number;
    readonly radiusY: number;
  }[];
  readonly woods?: readonly Wood[];
  /** Flächen, die beim Pflanzen der Wälder frei bleiben. */
  readonly clearings?: readonly TileArea[];
  readonly props: readonly PlacedProp[];
  readonly figures?: readonly Figure[];
  readonly coins?: readonly Tile[];
  readonly monsters?: readonly Pack[];
  /** Was Bewohner sich wünschen. */
  readonly goods?: readonly { readonly kind: GoodsKind; readonly tiles: readonly Tile[] }[];
  /** Schalternamen gelten für die ganze Karte. */
  readonly levers?: Readonly<Record<string, Tile>>;
  readonly plates?: Readonly<Record<string, Tile>>;
  readonly blocks?: readonly Tile[];
  readonly chests?: readonly { readonly at: Tile; readonly content: Treasure }[];
  readonly gates?: readonly { readonly tiles: readonly Tile[]; readonly lock: Lock }[];
}

/** Fertige Karte: Bilder für die Darstellung, Hindernisse für den Kern. */
export interface PlaceMap {
  readonly sheet: SheetName;
  readonly columns: number;
  readonly rows: number;
  /** Frames je Ebene, Zeile und Spalte, -1 ist leer. */
  readonly layers: readonly (readonly (readonly number[])[])[];
  readonly scenes: readonly { readonly id: string; readonly area: TileArea }[];
  readonly props: readonly PlacedProp[];
  readonly figures: readonly Figure[];
  readonly solid: readonly (readonly boolean[])[];
  /** Feste Kacheln, über die Pfeile fliegen. */
  readonly low: readonly (readonly boolean[])[];
  readonly coins: readonly Tile[];
  readonly monsters: readonly { readonly kind: MonsterKind; readonly tile: Tile }[];
  readonly goods: readonly { readonly kind: GoodsKind; readonly tile: Tile }[];
  readonly switches: readonly {
    readonly id: string;
    readonly kind: 'lever' | 'plate';
    readonly tile: Tile;
  }[];
  readonly gates: readonly { readonly tiles: readonly Tile[]; readonly lock: Lock }[];
  readonly blocks: readonly Tile[];
  readonly chests: readonly { readonly tile: Tile; readonly content: Treasure }[];
}

export function at(prop: Prop, ...positions: readonly Tile[]): PlacedProp[] {
  return positions.map(([column, row]) => ({ prop, column, row }));
}

export function tileCenter(column: number, row: number): Point {
  return { x: (column + 0.5) * TILE_SIZE, y: (row + 0.5) * TILE_SIZE };
}

/** Setzt Gelände und Szenen zusammen. `solidGround` nennt die Bodenzeichen, die fest sind. */
export function assemble(
  sheet: PlaceMap['sheet'],
  terrain: Terrain,
  rules: TerrainRules,
  solidGround: string,
  scenes: readonly SceneContent[],
): PlaceMap {
  for (const { area, paths = [] } of scenes) {
    paths.forEach((path) => {
      terrain.fill(shift(path, area), 'p');
    });
  }
  terrain.smooth(rules);
  layMeadows(terrain, scenes);
  terrain.smooth(rules);

  const props = scenes.flatMap((scene) => scene.props.map((prop) => shift(prop, scene.area)));
  const figures = scenes.flatMap((scene) =>
    (scene.figures ?? []).map((figure) => shift(figure, scene.area)),
  );

  const solid = Array.from({ length: terrain.rows }, (_, row) =>
    Array.from(
      { length: terrain.columns },
      (__, column) =>
        solidGround.includes(terrain.at(column, row)) || terrain.isCliff(column, row),
    ),
  );
  const occupied = new Set<string>();
  const occupy = (placed: PlacedProp): void => {
    placed.prop.frames.forEach((line, row) => {
      line.forEach((_, column) => {
        occupied.add(key(placed.column + column, placed.row + row));
        const mark = placed.prop.footprint?.[row]?.[column];
        const solidLine = solid[placed.row + row];
        if (solidLine && (mark === '#' || mark === 'o')) {
          solidLine[placed.column + column] = mark === '#';
        }
      });
    });
  };
  props.forEach(occupy);
  figures.forEach(({ column, row }) => {
    occupied.add(key(column, row));
    const line = solid[row];
    if (line) line[column] = true;
  });

  const low = solid.map((line, row) =>
    line.map((isSolid, column) => isSolid && terrain.at(column, row) === '~'),
  );
  const things = placeThings(scenes);
  const reserve = ([column, row]: Tile): void => {
    occupied.add(key(column, row));
  };
  const block = ([column, row]: Tile): void => {
    const line = solid[row];
    if (line) line[column] = true;
  };
  things.coins.forEach(reserve);
  [...things.monsters, ...things.goods].forEach(({ tile }) => {
    reserve(tile);
  });
  things.chests.forEach(({ tile }) => {
    reserve(tile);
    block(tile);
  });
  things.switches.forEach(({ kind, tile }) => {
    reserve(tile);
    if (kind === 'lever') block(tile);
  });

  const trees = scenes.flatMap((scene) => plant(scene, terrain, occupied));
  trees.forEach(occupy);

  return {
    sheet,
    columns: terrain.columns,
    rows: terrain.rows,
    layers: terrain.layers(rules),
    scenes: scenes.map(({ id, area }) => ({ id, area })),
    props: [...props, ...trees],
    figures,
    solid,
    low,
    ...things,
  };
}

/** Rechnet alles Bewegliche und Benutzbare auf Kacheln der Karte um. */
function placeThings(
  scenes: readonly SceneContent[],
): Pick<PlaceMap, 'coins' | 'monsters' | 'goods' | 'switches' | 'gates' | 'blocks' | 'chests'> {
  const collect = <T>(pick: (scene: SceneContent, move: (tile: Tile) => Tile) => readonly T[]): T[] =>
    scenes.flatMap((scene) =>
      pick(scene, ([column, row]) => [scene.area.column + column, scene.area.row + row]),
    );
  const named = (kind: 'lever' | 'plate', tiles: Readonly<Record<string, Tile>> = {}): PlaceMap['switches'] =>
    Object.entries(tiles).map(([id, tile]) => ({ id, kind, tile }));
  return {
    coins: collect(({ coins = [] }, move) => coins.map(move)),
    monsters: collect(({ monsters = [] }, move) =>
      monsters.flatMap(({ kind, tiles }) => tiles.map((tile) => ({ kind, tile: move(tile) }))),
    ),
    goods: collect(({ goods = [] }, move) =>
      goods.flatMap(({ kind, tiles }) => tiles.map((tile) => ({ kind, tile: move(tile) }))),
    ),
    switches: collect(({ levers, plates }, move) =>
      [...named('lever', levers), ...named('plate', plates)].map((item) => ({
        ...item,
        tile: move(item.tile),
      })),
    ),
    gates: collect(({ gates = [] }, move) =>
      gates.map(({ tiles, lock }) => ({ lock, tiles: tiles.map(move) })),
    ),
    blocks: collect(({ blocks = [] }, move) => blocks.map(move)),
    chests: collect(({ chests = [] }, move) =>
      chests.map(({ at: tile, content }) => ({ content, tile: move(tile) })),
    ),
  };
}

/** Dunkles Gras braucht zwei Kacheln Abstand, sonst treffen zwei Übergänge auf eine Kachel. */
function layMeadows(terrain: Terrain, scenes: readonly SceneContent[]): void {
  const free: Tile[] = [];
  terrain.each((column, row) => {
    for (let r = row - 2; r <= row + 2; r++) {
      for (let c = column - 2; c <= column + 2; c++) {
        if (terrain.at(c, r) !== '.' || terrain.isCliff(c, r)) return;
      }
    }
    free.push([column, row]);
  });
  for (const { area, meadows = [] } of scenes) {
    for (const { center, radiusX, radiusY } of meadows) {
      for (const [column, row] of free) {
        const x = (column - area.column - center[0]) / radiusX;
        const y = (row - area.row - center[1]) / radiusY;
        if (x ** 2 + y ** 2 <= 1) terrain.set(column, row, 'd');
      }
    }
  }
}

/** Pflanzt Bäume versetzt in Reihen, mit einer Kachel Abstand zu Wegen und Wasser. */
function plant(scene: SceneContent, terrain: Terrain, occupied: ReadonlySet<string>): PlacedProp[] {
  const { area, woods = [], clearings = [] } = scene;
  const trees: PlacedProp[] = [];
  const taken = new Set<string>();

  const isFree = (column: number, row: number, height: number): boolean => {
    if (terrain.height(column, row) !== height) return false;
    for (let r = row - 1; r <= row + 2; r++) {
      for (let c = column - 1; c <= column + 2; c++) {
        const inside = r >= row && r < row + 2 && c >= column && c < column + 2;
        if (!'.d'.includes(terrain.at(c, r))) return false;
        // Auf Hochflächen bleibt die Kante frei, unten nur die Klippe selbst.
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
    const wood = shift(local, area);
    const heights = plateau ? [1, 2] : [0];
    for (let row = wood.row; row + 2 <= wood.row + wood.rows; row += 2) {
      const offset = ((row - wood.row) / 2) % 2;
      for (let column = wood.column + offset; column + 2 <= wood.column + wood.columns; column += 2) {
        if (scatter(column, row) < density && heights.some((height) => isFree(column, row, height))) {
          trees.push({ prop: tree, column, row });
          for (const [c, r] of [[0, 0], [1, 0], [0, 1], [1, 1]] as const) {
            taken.add(key(column + c, row + r));
          }
        }
      }
    }
  }
  return trees;
}

/** Fester, unregelmäßig wirkender Wert von 0 bis 1 je Kachel. */
function scatter(column: number, row: number): number {
  const value = Math.sin(column * 12.9898 + row * 78.233) * 43758.5453;
  return value - Math.floor(value);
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
