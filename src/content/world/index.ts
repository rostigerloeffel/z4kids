import type { Area, Door, Place, Point, Shaft, Spot } from '../../core/place';
import { insectsIn } from '../insects';
import { personOf } from '../people';
import { catchesIn, pondsIn } from '../species';
import { PROPS } from '../tilesets/armm1998/props';
import { OVERWORLD_TERRAIN } from '../tilesets/armm1998/terrain';
import { assemble, TILE_SIZE, tileCenter, type PlaceMap } from './assemble';
import { DUNGEONS } from './dungeons';
import { INTERIORS } from './interiors';
import type { Storey } from './rooms';
import { createOverworld } from './overworld';
import { perchesOf } from './perches';
import { AUTUMN, createAutumn } from './regions/autumn';
import { COAST } from './regions/coast';
import { createDesert, DESERT } from './regions/desert';
import { FARMLAND } from './regions/farmland';
import { FOREST } from './regions/forest';
import { MOUNTAINS } from './regions/mountains';
import { createSnow, SNOW } from './regions/snow';
import { VALLEY } from './regions/valley';
import type { Tile } from './terrain';

export const OVERWORLD = 'overworld';

/** Everything a door or cave entrance leads to. */
const INDOORS = { ...INTERIORS, ...DUNGEONS };

/** Connects a door tile outside with the exit of an interior. */
interface Passage {
  readonly scene: string;
  /** Door tile, counted from the corner of the scene. It is entered from below. */
  readonly column: number;
  readonly row: number;
  readonly columns: number;
  readonly interior: keyof typeof INDOORS;
  readonly exit: number;
}

const PASSAGES: readonly Passage[] = [
  { scene: 'village', column: 4, row: 22, columns: 1, interior: 'home', exit: 0 },
  { scene: 'village', column: 3, row: 10, columns: 1, interior: 'tailor', exit: 0 },
  { scene: 'village', column: 11, row: 6, columns: 1, interior: 'shop', exit: 0 },
  { scene: 'village', column: 38, row: 5, columns: 1, interior: 'elder', exit: 0 },
  { scene: 'village', column: 10, row: 21, columns: 1, interior: 'shed', exit: 0 },
  { scene: 'farm', column: 23, row: 10, columns: 1, interior: 'farmhouse', exit: 0 },
  { scene: 'fishing-bay', column: 14, row: 5, columns: 1, interior: 'hut', exit: 0 },
  { scene: 'castle-moat', column: 20, row: 11, columns: 2, interior: 'castle', exit: 0 },
  { scene: 'castle-moat', column: 7, row: 21, columns: 1, interior: 'castle', exit: 1 },
  { scene: 'mountain-lake', column: 16, row: 7, columns: 1, interior: 'crystal-cave', exit: 0 },
  { scene: 'waterfall', column: 5, row: 8, columns: 1, interior: 'crystal-cave', exit: 1 },
  { scene: 'hills', column: 27, row: 9, columns: 1, interior: 'mine', exit: 0 },
  { scene: 'cliff-beach', column: 28, row: 8, columns: 1, interior: 'beach-cave', exit: 0 },
  // Passages to the other lands
  { scene: 'waterfall', column: 26, row: 9, columns: 1, interior: 'frost-tunnel', exit: 0 },
  { scene: 'snow-village', column: 12, row: 10, columns: 1, interior: 'frost-tunnel', exit: 1 },
  { scene: 'dune-coast', column: 10, row: 8, columns: 1, interior: 'beach-cave', exit: 1 },
  { scene: 'autumn-hamlet', column: 10, row: 9, columns: 1, interior: 'mine', exit: 1 },
  { scene: 'snow-village', column: 28, row: 11, columns: 1, interior: 'snow-lodge', exit: 0 },
  { scene: 'glacier', column: 27, row: 7, columns: 1, interior: 'crevasse', exit: 0 },
  { scene: 'ice-temple-gate', column: 18, row: 9, columns: 1, interior: 'ice-temple', exit: 0 },
  { scene: 'caravan-camp', column: 22, row: 7, columns: 1, interior: 'caravan-house', exit: 0 },
  { scene: 'sand-temple-gate', column: 18, row: 10, columns: 1, interior: 'sand-temple', exit: 0 },
  { scene: 'village', column: 31, row: 9, columns: 1, interior: 'herb-house', exit: 0 },
  { scene: 'golden-wood', column: 11, row: 11, columns: 1, interior: 'wood-hut', exit: 0 },
  { scene: 'deep-forest', column: 18, row: 6, columns: 1, interior: 'root-cave', exit: 0 },
];

/** Hole below a bush, a crate or a pot. The cave lies right below it, its stairs come out beside the hole. */
interface ShaftPlan {
  readonly scene: string;
  /** Counted from the corner of the scene, like the tile on which one comes out again. */
  readonly hole: Tile;
  readonly out: Tile;
  readonly interior: keyof typeof INDOORS;
  readonly landing: Tile;
  /** Lower left tile of the stairwell. */
  readonly stairs: Tile;
}

const SHAFTS: readonly ShaftPlan[] = [
  // The tunnel of the smugglers leads from the quay below the river to the herb garden.
  { scene: 'village', hole: [28, 13], out: [28, 14], interior: 'smugglers-tunnel', landing: [19, 4], stairs: [18, 2] },
  { scene: 'village', hole: [12, 26], out: [12, 25], interior: 'smugglers-tunnel', landing: [3, 17], stairs: [3, 14] },
  // Below the vases of the tailor
  { scene: 'village', hole: [6, 8], out: [7, 8], interior: 'dye-cellar', landing: [9, 6], stairs: [4, 2] },
];

/** Every land is its own map with its own climate. There is always a mountain in between. */
const LANDS: Readonly<Record<string, PlaceMap>> = {
  [OVERWORLD]: assemble(OVERWORLD, createOverworld(), OVERWORLD_TERRAIN, '~', [
    ...MOUNTAINS,
    ...FOREST,
    ...VALLEY,
    ...FARMLAND,
    ...COAST,
  ], [PROPS.forestTree]),
  snow: assemble('snow', createSnow(), OVERWORLD_TERRAIN, '~', SNOW, [PROPS.pine]),
  desert: assemble('desert', createDesert(), OVERWORLD_TERRAIN, '~', DESERT, [PROPS.boulder, PROPS.boulder, PROPS.cactus]),
  autumn: assemble('autumn', createAutumn(), OVERWORLD_TERRAIN, '~', AUTUMN, [PROPS.forestTree]),
};

export const MAPS: Readonly<Partial<Record<string, PlaceMap>>> = {
  ...LANDS,
  ...Object.fromEntries(Object.entries(INDOORS).map(([id, { map }]) => [id, map])),
};

/** Lands in the order in which one gets there. */
export const LAND_IDS = ['overworld', 'desert', 'snow', 'autumn'] as const satisfies readonly (keyof typeof LANDS)[];
export type LandId = (typeof LAND_IDS)[number];

export function isLand(place: string): place is LandId {
  return LAND_IDS.some((id) => id === place);
}

/** The floors of a place, from the lowest to the highest. Whatever is no dungeon has only one. */
export function storeysOf(id: string): readonly Storey[] {
  const { columns = 0, rows = 0 } = MAPS[id] ?? {};
  const interior = Object.entries(INDOORS).find(([name]) => name === id)?.[1];
  return interior?.storeys ?? [{ storey: 0, area: { column: 0, row: 0, columns, rows } }];
}

/** Depth of the strip in front of a door in which it triggers. */
const TRIGGER_DEPTH = TILE_SIZE / 2;
/** One has to walk into a stairwell, a gate in front of it would otherwise be no use. */
const STAIRS_DEPTH = (5 / 8) * TILE_SIZE;
/** How far next to the door one may stand. */
const TRIGGER_MARGIN = 3;

function doorsOf(id: string): Door[] {
  return PASSAGES.flatMap(({ scene, interior, exit, ...local }): Door[] => {
    const [land, origin] =
      Object.entries(LANDS)
        .map(([name, map]) => [name, map.scenes.find((candidate) => candidate.id === scene)?.area] as const)
        .find(([, area]) => area) ?? [];
    const inside = INDOORS[interior].exits[exit];
    if (!land || !origin || !inside) {
      throw new Error(`The passage from "${scene}" to "${interior}" has no target.`);
    }
    const outside = {
      column: origin.column + local.column,
      row: origin.row + local.row,
      columns: local.columns,
    };
    if (id === land) {
      const position = tileCenter(inside.column + (inside.columns - 1) / 2, inside.row - 1);
      return [
        {
          trigger: strip(outside, (outside.row + 1) * TILE_SIZE),
          direction: 'up',
          target: { place: interior, position, facing: 'up' },
        },
      ];
    }
    if (id === interior) {
      const position = tileCenter(outside.column + (outside.columns - 1) / 2, outside.row + 1);
      return [
        {
          trigger: strip(inside, (inside.row + 1) * TILE_SIZE - TRIGGER_DEPTH),
          direction: 'down',
          target: { place: land, position, facing: 'down' },
        },
      ];
    }
    return [];
  });
}

/** In front of the first door, where one got in. */
function entranceOf(id: string): Spot {
  const [entrance] = doorsOf(id);
  if (!entrance) throw new Error(`Nobody gets out of "${id}".`);
  return entrance.target;
}

/** One walks up into a stairwell and comes out of the one right above or below it, back into the room. */
function stairsOf(id: string): Door[] {
  const interior = Object.entries(INDOORS).find(([name]) => name === id)?.[1];
  return (interior?.stairs ?? []).map(({ tile, to, way }) => ({
    trigger: stairwell(tile),
    direction: 'up',
    target: { place: id, position: tileCenter(to[0] + 0.5, to[1] + 1), facing: 'down' },
    stairs: way,
  }));
}

/** The land of a scene and a tile of the scene on its map. */
function onLand(scene: string, [column, row]: Tile): { readonly land: string; readonly tile: Tile } {
  for (const [land, { scenes }] of Object.entries(LANDS)) {
    const area = scenes.find(({ id }) => id === scene)?.area;
    if (area) return { land, tile: [area.column + column, area.row + row] };
  }
  throw new Error(`There is no scene "${scene}" outside.`);
}

function shaftsOf(id: string): Shaft[] {
  return SHAFTS.flatMap(({ scene, hole, interior, landing }) => {
    const { land, tile } = onLand(scene, hole);
    return land === id ? [{ position: tileCenter(...tile), target: { place: interior, position: tileCenter(...landing), facing: 'down' } }] : [];
  });
}

/** From a cave below a shaft back into the daylight. */
function waysOut(id: string): Door[] {
  return SHAFTS.filter(({ interior }) => interior === id).map(({ scene, out, stairs }) => {
    const { land, tile } = onLand(scene, out);
    return { trigger: stairwell(stairs), direction: 'up', target: { place: land, position: tileCenter(...tile), facing: 'down' }, isWayOut: true };
  });
}

function stairwell([column, row]: Tile): Area {
  return {
    x: column * TILE_SIZE - TRIGGER_MARGIN,
    y: row * TILE_SIZE,
    width: 2 * TILE_SIZE + 2 * TRIGGER_MARGIN,
    height: STAIRS_DEPTH,
  };
}

function strip(tiles: { column: number; columns: number }, y: number): Door['trigger'] {
  return {
    x: tiles.column * TILE_SIZE - TRIGGER_MARGIN,
    y,
    width: tiles.columns * TILE_SIZE + 2 * TRIGGER_MARGIN,
    height: TRIGGER_DEPTH,
  };
}

function createPlace(id: string, map: PlaceMap): Place {
  const center = ([column, row]: Tile): Point => tileCenter(column, row);
  const switchIndex = (name: string): number => {
    const index = map.switches.findIndex((item) => item.id === name);
    if (index < 0) throw new Error(`The switch "${name}" does not exist in "${id}".`);
    return index;
  };
  return {
    tileSize: TILE_SIZE,
    solid: map.solid,
    low: map.low,
    water: map.water,
    soil: map.soil,
    scenes: map.scenes.map(({ area }) => ({
      x: area.column * TILE_SIZE,
      y: area.row * TILE_SIZE,
      width: area.columns * TILE_SIZE,
      height: area.rows * TILE_SIZE,
    })),
    coins: map.coins.map(center),
    // The ways out come first.
    doors: [...doorsOf(id), ...waysOut(id), ...stairsOf(id)],
    monsters: map.monsters.map(({ tile, spoils, ...monster }) => ({
      ...monster,
      position: center(tile),
      ...(spoils && { spoils: { heart: center(spoils.heart), portal: center(spoils.portal), exit: entranceOf(id) } }),
    })),
    switches: map.switches.map(({ kind, tile }) => ({ kind, position: center(tile) })),
    gates: map.gates.map(({ tiles, lock }) => ({
      tiles: tiles.map(center),
      opens:
        typeof lock === 'string'
          ? { by: lock }
          : 'deed' in lock
            ? { by: 'deed', ...lock }
            : { by: 'switches', switches: lock.map(switchIndex) },
    })),
    blocks: map.blocks.map(center),
    chests: map.chests.map(({ tile, content }) => ({ position: center(tile), content })),
    wares: map.wares.map(({ tile, ...ware }) => ({ ...ware, position: center(tile) })),
    pits: map.pits.map(center),
    cracks: map.cracks.map(center),
    dark: map.dark,
    hidden: map.hidden.map(center),
    posts: map.posts.map(center),
    beams: map.beams.map(({ tile, direction }) => ({ position: center(tile), direction })),
    drops: map.drops.map(({ scene, offset: [x, y] }) => ({ scene, offset: { x: x * TILE_SIZE, y: y * TILE_SIZE } })),
    shafts: shaftsOf(id),
    goods: map.goods.map(({ kind, tile }) => ({ kind, position: center(tile) })),
    breakables: map.breakables.map(({ kind, tile }) => ({ kind, position: center(tile) })),
    obstacles: map.obstacles.map(({ kind, tiles, trunk }) => ({
      kind,
      tiles: tiles.map(center),
      // Behind the boards is the wall of the shed, only the rubble in front of the door gives way.
      opens: [...(kind === 'boards' ? tiles.slice(-1) : tiles), ...trunk].map(center),
      trunk: trunk.map(center),
    })),
    catches: map.scenes.map(({ id: scene }) => catchesIn(scene)),
    ponds: map.scenes.flatMap(({ id: scene, area: { column, row } }) =>
      pondsIn(scene).map(({ area, species }) => ({
        area: { x: (column + area.x) * TILE_SIZE, y: (row + area.y) * TILE_SIZE, width: area.width * TILE_SIZE, height: area.height * TILE_SIZE },
        species,
      })),
    ),
    insects: map.scenes.map(({ id: scene }) => insectsIn(scene)),
    perches: perchesOf(map),
    hens: map.hens.map(center),
    springs: map.springs.map(center),
    villagers: map.figures.map(({ person, column, row, facing, stays }) => {
      const { quest, trade, stone, stays: stay, encounters } = personOf(person);
      return {
        id: person,
        position: center([column, row]),
        facing,
        roams: !stays,
        ...(quest && { quest }),
        ...(trade && { trade }),
        ...(stone && { stone }),
        ...(stay && { stays: stay }),
        ...(encounters && { encounters: encounters.map(({ deed, needs, texts }) => ({ deed, needs, pages: texts.length })) }),
      };
    }),
  };
}

export const PLACES: Readonly<Partial<Record<string, Place>>> = Object.fromEntries(
  Object.entries(MAPS).flatMap(([id, map]) => (map ? [[id, createPlace(id, map)]] : [])),
);

/** The game starts at the feast in the great hall, in front of the sister. */
export const START: Spot = { place: 'castle', position: tileCenter(23, 21), facing: 'left' };

/** Where a scene lies, in pixels. */
export function areaOf(id: string): { readonly place: string; readonly area: Area } {
  for (const [place, map] of Object.entries(MAPS)) {
    const index = map?.scenes.findIndex((scene) => scene.id === id) ?? -1;
    const area = PLACES[place]?.scenes[index];
    if (area) return { place, area };
  }
  throw new Error(`There is no scene "${id}".`);
}

/** Enough connected floor around it, so not an island. */
function isRoomy({ solid }: PlaceMap, column: number, row: number): boolean {
  const open: [number, number][] = [[column, row]];
  const seen = new Set<string>();
  for (let next = open.pop(); next && seen.size < ROOMY_TILES; next = open.pop()) {
    const [c, r] = next;
    if (solid[r]?.[c] !== false || seen.has(`${String(c)},${String(r)}`)) continue;
    seen.add(`${String(c)},${String(r)}`);
    open.push([c + 1, r], [c - 1, r], [c, r + 1], [c, r - 1]);
  }
  return seen.size >= ROOMY_TILES;
}

const ROOMY_TILES = 24;

/** Free spot near the middle of a scene, for viewing it directly during development. */
export function spotInScene(id: string): Spot | undefined {
  for (const [place, map] of Object.entries(MAPS)) {
    const area = map?.scenes.find((scene) => scene.id === id)?.area;
    if (!map || !area) continue;
    const middle = [area.column + area.columns / 2, area.row + area.rows / 2] as const;
    const distance = (column: number, row: number): number =>
      Math.hypot(column - middle[0], row - middle[1]);
    const isCracked = (column: number, row: number): boolean =>
      map.cracks.some(([c, r]) => c === column && r === row);
    const free = map.solid
      .flatMap((line, row) => line.map((solid, column) => ({ solid, column, row })))
      .filter(
        ({ solid, column, row }) =>
          !solid &&
          !isCracked(column, row) &&
          !map.figures.some((figure) => figure.column === column && figure.row === row) &&
          column > area.column &&
          column < area.column + area.columns - 1 &&
          row > area.row &&
          row < area.row + area.rows - 1,
      )
      .sort((a, b) => distance(a.column, a.row) - distance(b.column, b.row))
      .find(({ column, row }) => isRoomy(map, column, row));
    return free && { place, position: tileCenter(free.column, free.row), facing: 'down' };
  }
  return undefined;
}
