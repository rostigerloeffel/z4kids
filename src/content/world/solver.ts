import { below } from '../../core/falling';
import { chestTiles, contains, DIRECTIONS, isSameTile, sceneAt, type Area, type Condition, type Direction, type GearKind, type GoodsKind, type MonsterKind, type ObstacleKind, type Place, type Point } from '../../core/place';
import type { Blade, Visit } from '../../core/state';
import { BALANCING } from '../balancing';
import { magicGround } from './magic-ground';

/**
 * Plays the world without a picture: which tiles, chests and doors can be reached with which gear.
 * Only the tests use it.
 */

export type Tile = readonly [column: number, row: number];
export const key = ([column, row]: Tile): string => `${String(column)},${String(row)}`;
export const near = ([column, row]: Tile): Tile[] => [
  [column + 1, row],
  [column - 1, row],
  [column, row + 1],
  [column, row - 1],
];

export function tileOf({ tileSize }: Place, { x, y }: Point): Tile {
  return [Math.floor(x / tileSize), Math.floor(y / tileSize)];
}

/** Tiles reachable from all start tiles. */
export function flood(starts: readonly Tile[], isFree: (tile: Tile) => boolean): Set<string> {
  const seen = new Set<string>();
  const open = starts.filter(isFree);
  open.forEach((tile) => seen.add(key(tile)));
  for (let tile = open.pop(); tile; tile = open.pop()) {
    for (const next of near(tile)) {
      const id = key(next);
      if (seen.has(id) || !isFree(next)) continue;
      seen.add(id);
      open.push(next);
    }
  }
  return seen;
}

/**
 * Like `flood`, but with everything that leads to another storey: stairs, and holes that one falls into
 * from a tile beside them. Cracked floor counts as a hole, so nothing may depend on crossing it.
 */
function floodWithFalls(place: Place, entries: readonly Tile[], isFree: (tile: Tile) => boolean): Set<string> {
  const isCracked = ([column, row]: Tile): boolean =>
    place.cracks.some((crack) => isSameTile(crack, center(place, [column, row]), place.tileSize));
  const stairs = place.doors.filter((door) => door.stairs);
  const starts = [...entries];
  for (;;) {
    const reached = flood(starts, (tile) => isFree(tile) && !isCracked(tile));
    const isBeside = (tile: Tile): boolean => near(tile).some((next) => reached.has(key(next)));
    // It holds long enough to run on to the next cracked tile.
    const cracked = flood(place.cracks.map((crack) => tileOf(place, crack)).filter(isBeside), isCracked);
    const isFallen = (tile: Tile): boolean => (isCracked(tile) ? cracked.has(key(tile)) : isBeside(tile));
    const landings = [
      ...landingsOf(place).filter(({ hole }) => isFallen(hole)).map(({ landing }) => landing),
      ...stairs
        .filter(({ trigger: { x, y, width } }) => reached.has(key(tileOf(place, { x: x + width / 2, y }))))
        .map(({ target }) => tileOf(place, target.position)),
    ].filter((tile) => isFree(tile) && !reached.has(key(tile)));
    if (landings.length === 0) return reached;
    starts.push(...landings);
  }
}

/** Every hole that leads to the room below, and where. */
export function landingsOf(place: Place): { readonly hole: Tile; readonly landing: Tile }[] {
  return place.drops.flatMap((drop) =>
    [...place.pits, ...place.cracks]
      .filter((hole) => sceneAt(place, hole) === drop.scene)
      .map((hole) => ({ hole: tileOf(place, hole), landing: tileOf(place, below(hole, drop, place.tileSize)) })),
  );
}

/** From where the hook reaches a post, and where the player ends up in front of it. */
export function hopsOf(place: Place): { readonly landing: Tile; readonly way: readonly Tile[] }[] {
  const { posts, tileSize } = place;
  // The near edge of the post is enough.
  const range = Math.floor(BALANCING.items.hookRange / tileSize + 0.5);
  return posts.flatMap((post) => {
    const [column, row] = tileOf(place, post);
    return near([0, 0]).map(([dx, dy]) => ({
      landing: [column + dx, row + dy] as const,
      way: Array.from({ length: range - 1 }, (_, index): Tile => [column + dx * (index + 2), row + dy * (index + 2)]),
    }));
  });
}

/** Like `floodWithFalls`, but the hook also pulls the player from post to post. */
export function floodWithHook(place: Place, entries: readonly Tile[], isFree: (tile: Tile) => boolean): Set<string> {
  const hops = hopsOf(place).filter(({ landing }) => isFree(landing));
  const starts = [...entries];
  for (;;) {
    const reached = floodWithFalls(place, starts, isFree);
    const isReached = (way: readonly Tile[]): boolean => {
      for (const tile of way) {
        if (reached.has(key(tile))) return true;
        if (!isFree(tile) && !place.low[tile[1]]?.[tile[0]]) return false;
      }
      return false;
    };
    const next = hops.find(({ landing, way }) => !reached.has(key(landing)) && isReached(way));
    if (!next) return reached;
    starts.push(next.landing);
  }
}

/** Tiles of a scene one gets to, without those on ice that thaws. */
export function groundOf(place: Place, scene: number, reached: ReadonlySet<string>): Tile[] {
  return [...reached].flatMap((name): Tile[] => {
    const [column = 0, row = 0] = name.split(',').map(Number);
    return place.water[row]?.[column] || sceneAt(place, center(place, [column, row])) !== scene ? [] : [[column, row]];
  });
}

/** Where one can stand in a scene with water right ahead, and the direction to look. */
export function shoresOf(
  place: Place,
  scene: number,
  reached: ReadonlySet<string>,
): { readonly tile: Tile; readonly facing: Direction }[] {
  return groundOf(place, scene, reached).flatMap(([column, row]) =>
    (['down', 'up', 'left', 'right'] as const).flatMap((facing) => {
      const ahead: Tile = [column + DIRECTIONS[facing].x, row + DIRECTIONS[facing].y];
      const isShore = place.water[ahead[1]]?.[ahead[0]] === true && sceneAt(place, center(place, ahead)) === scene;
      return isShore ? [{ tile: [column, row] as const, facing }] : [];
    }),
  );
}

export function center({ tileSize }: Place, [column, row]: Tile): Point {
  return { x: (column + 0.5) * tileSize, y: (row + 0.5) * tileSize };
}

/** Searches whether all plates of a room can be covered with blocks. */
function canCoverPlates(place: Place, plates: readonly Tile[], entry: Tile): boolean {
  const scene = place.scenes.find(({ x, y, width, height }) => {
    const [column, row] = [(plates[0]?.[0] ?? 0) * 16, (plates[0]?.[1] ?? 0) * 16];
    return column >= x && column < x + width && row >= y && row < y + height;
  });
  if (!scene) return false;
  const [left, top] = [scene.x / 16, scene.y / 16];
  const [right, bottom] = [left + scene.width / 16, top + scene.height / 16];
  const inside = ([column, row]: Tile, margin: number): boolean =>
    column >= left + margin && column < right - margin && row >= top + margin && row < bottom - margin;
  const isFloor = ([column, row]: Tile): boolean => place.solid[row]?.[column] === false;
  const first = place.blocks.map((block) => tileOf(place, block)).filter((block) => inside(block, 0));

  const seen = new Set<string>();
  const open: { blocks: readonly Tile[]; from: Tile }[] = [{ blocks: first, from: entry }];
  // The shortest solution first: `open` grows while the loop runs.
  for (const { blocks, from } of open) {
    const taken = new Set(blocks.map(key));
    if (plates.every((plate) => taken.has(key(plate)))) return true;
    const isFree = (tile: Tile): boolean => inside(tile, 0) && isFloor(tile) && !taken.has(key(tile));
    const region = flood([from], isFree);
    const id = `${[...taken].sort().join(' ')}|${[...region].sort()[0] ?? ''}`;
    if (seen.has(id)) continue;
    seen.add(id);
    blocks.forEach(([column, row], index) => {
      for (const [x, y] of near([column, row])) {
        const target: Tile = [2 * column - x, 2 * row - y];
        if (!region.has(key([x, y])) || !isFree(target) || !inside(target, 2)) continue;
        open.push({ blocks: blocks.map((block, i) => (i === index ? target : block)), from: [column, row] });
      }
    });
  }
  return false;
}

/** Does an arrow or a spell hit the target from a reachable distance? It flies through no closed gate. */
export function canShoot(
  place: Place,
  lever: Tile,
  reached: ReadonlySet<string>,
  closed: ReadonlySet<string>,
  distanceInPixels: number = BALANCING.combat.arrowRange,
): boolean {
  const range = Math.floor(distanceInPixels / place.tileSize) - 1;
  return near([0, 0]).some(([dx, dy]) => {
    for (let distance = 1; distance <= range; distance++) {
      const tile: Tile = [lever[0] + dx * distance, lever[1] + dy * distance];
      if (closed.has(key(tile))) return false;
      if (reached.has(key(tile))) return true;
      if (place.solid[tile[1]]?.[tile[0]] !== false && !place.low[tile[1]]?.[tile[0]]) return false;
    }
    return false;
  });
}

/** Is there a place in a beam from which the mirror sends the light to the crystal? */
function canShine(place: Place, crystal: Tile, reached: ReadonlySet<string>): boolean {
  const isClear = ([column, row]: Tile): boolean =>
    place.solid[row]?.[column] === false || place.low[row]?.[column] === true;
  const line = ([column, row]: Tile, [dx, dy]: Tile): Tile[] => {
    const tiles: Tile[] = [];
    for (let tile: Tile = [column + dx, row + dy]; isClear(tile); tile = [tile[0] + dx, tile[1] + dy]) tiles.push(tile);
    return tiles;
  };
  const targets = new Set(near([0, 0]).flatMap((way) => line(crystal, way)).map(key));
  return place.beams.some(({ position, direction }) => {
    const { x, y } = DIRECTIONS[direction];
    return line(tileOf(place, position), [x, y]).some((tile) => reached.has(key(tile)) && targets.has(key(tile)));
  });
}

/** What removes an obstacle. Every kind belongs to exactly one thing. */
const TOOLS: Readonly<Record<ObstacleKind, GearKind>> = {
  boulder: 'bombs',
  peg: 'hammer',
  'notched-tree': 'axe',
  boards: 'bombs',
};

/** The same riddle comes up in every order of the doors and with every new gear. */
const COVERED = new WeakMap<Place, Map<string, boolean>>();

export interface Ending {
  readonly lost: readonly string[];
  /** Brought along or found on the way. */
  readonly gear: ReadonlySet<GearKind>;
  readonly reached: ReadonlySet<string>;
}

/** What has happened in the story and what is in the bag for it. */
export interface Progress {
  readonly deeds: ReadonlySet<string>;
  readonly goods: ReadonlySet<GoodsKind>;
}

const NOTHING: Progress = { deeds: new Set(), goods: new Set() };

/** Most journeys enter a place in the same way, whatever gear is missing somewhere else. */
const SOLVED = new WeakMap<Place, Map<string, Ending[]>>();

/**
 * Plays a place from its entries in every order of the key doors.
 * Returns for every ending what stayed unreached. Whatever is `ignored` stays in its chest.
 */
export function solve(
  place: Place,
  entries: readonly Tile[],
  brought: Iterable<GearKind>,
  ignored: readonly GearKind[] = [],
  progress: Progress = NOTHING,
): Ending[] {
  const gear = [...brought];
  // Only what makes a difference here: the chests and the gates of the story.
  const closed = place.chests.flatMap(({ content }) => (content.kind === 'gear' && ignored.includes(content.gear) ? [content.gear] : []));
  const deeds = place.gates.flatMap(({ opens }) =>
    opens.by === 'deed' ? [opens.deed, opens.until].filter((deed) => deed !== undefined && progress.deeds.has(deed)) : [],
  );
  const id = JSON.stringify([entries.map(key), gear, closed, deeds]);
  const known = SOLVED.get(place) ?? new Map<string, Ending[]>();
  SOLVED.set(place, known);
  const endings = known.get(id) ?? playPlace(place, entries, gear, ignored, progress);
  known.set(id, endings);
  return endings;
}

function playPlace(
  place: Place,
  entries: readonly Tile[],
  brought: readonly GearKind[],
  ignored: readonly GearKind[],
  { deeds }: Progress,
): Ending[] {
  const { burnable, freezable } = magicGround(place);
  const gateTiles = place.gates.map(({ tiles }) => tiles.map((tile) => tileOf(place, tile)));
  const chests = place.chests.map((chest) => ({
    tiles: chestTiles(chest, place.tileSize).map((tile) => tileOf(place, tile)),
    content: chest.content,
  }));

  const covered = COVERED.get(place) ?? new Map<string, boolean>();
  COVERED.set(place, covered);
  const canCover = (plates: readonly Tile[], from: Tile): boolean => {
    const id = [...plates, from].map(key).join(' ');
    const known = covered.get(id) ?? canCoverPlates(place, plates, from);
    covered.set(id, known);
    return known;
  };

  const hidden = new Set(place.hidden.map((tile) => key(tileOf(place, tile))));
  const obstacles = place.obstacles.map(({ kind, tiles, opens }) => ({
    tool: TOOLS[kind],
    tiles: tiles.map((tile) => tileOf(place, tile)),
    opens: opens.map((tile) => key(tileOf(place, tile))),
  }));

  const play = (opened: ReadonlySet<number>, gear: ReadonlySet<GearKind>): Ending[] => {
    const closed = new Set(gateTiles.flatMap((tiles, index) => (opened.has(index) ? [] : tiles.map(key))));
    // On entering, blocks stand at their place and block at most themselves.
    const blocks = new Set(place.blocks.map((block) => key(tileOf(place, block))));
    const walk = (cleared: ReadonlySet<string>): Set<string> => {
      const isFree = ([column, row]: Tile): boolean => {
        const id = key([column, row]);
        const isFloor =
          place.solid[row]?.[column] === false || cleared.has(id) || (gear.has('ice') && freezable.has(id)) || (gear.has('lantern') && hidden.has(id));
        return isFloor && (gear.has('fire') || !burnable.has(id)) && !closed.has(id) && !blocks.has(id);
      };
      return gear.has('hook') ? floodWithHook(place, entries, isFree) : floodWithFalls(place, entries, isFree);
    };
    // Whoever comes out of a door pushes away what stands there.
    const arrivals = new Set(entries.map(key));
    const gone = new Set(obstacles.filter(({ tiles }) => tiles.some((tile) => arrivals.has(key(tile)))));
    let reached = new Set<string>();
    for (let isNew = true; isNew; ) {
      reached = walk(new Set([...gone].flatMap(({ opens }) => opens)));
      const next = obstacles.filter(
        (obstacle) =>
          !gone.has(obstacle) &&
          gear.has(obstacle.tool) &&
          obstacle.tiles.some((tile) => near(tile).some((other) => reached.has(key(other)))),
      );
      next.forEach((obstacle) => gone.add(obstacle));
      isNew = next.length > 0;
    }
    const touches = (tile: Tile): boolean => near(tile).some((next) => reached.has(key(next)));
    const found = chests.flatMap(({ content, tiles }) =>
      content.kind === 'gear' &&
      !gear.has(content.gear) &&
      !ignored.includes(content.gear) &&
      tiles.some(touches)
        ? [content.gear]
        : [],
    );
    if (found.length > 0) return play(opened, new Set([...gear, ...found]));
    const isPulled = (index: number): boolean => {
      const target = place.switches[index];
      if (!target) return false;
      const tile = tileOf(place, target.position);
      if (target.kind === 'plate') return true;
      if (target.kind === 'crystal') return gear.has('mirror') && canShine(place, tile, reached);
      if (target.kind === 'torch' || target.kind === 'hearth') {
        return gear.has('fire') && (touches(tile) || canShoot(place, tile, reached, closed, BALANCING.magic.spellRange));
      }
      return touches(tile) || (gear.has('bow') && canShoot(place, tile, reached, closed));
    };

    const isPickedUp = (at: Point): boolean => isCollected(place, at, reached, gear, closed);
    let keys =
      chests.filter(({ content, tiles }) => content.kind === 'key' && tiles.some(touches)).length +
      place.goods.filter(({ kind, position }) => kind === 'key' && isPickedUp(position)).length;
    const free: number[] = [];
    const locked: number[] = [];
    place.gates.forEach(({ opens }, index) => {
      if (opened.has(index)) {
        if (opens.by === 'key') keys--;
        return;
      }
      if (opens.by === 'deed') {
        if (deeds.has(opens.deed) && !(opens.until !== undefined && deeds.has(opens.until))) free.push(index);
        return;
      }
      if (!gateTiles[index]?.some(touches)) return;
      if (opens.by === 'key') locked.push(index);
      else if (opens.by === 'monsters') {
        // Only from inside, there the monsters wait.
        const scene = sceneAt(place, place.gates[index]?.tiles[0] ?? { x: 0, y: 0 });
        const isInside = gateTiles[index]
          .flatMap(near)
          .some((tile) => reached.has(key(tile)) && sceneAt(place, center(place, tile)) === scene);
        if (isInside) free.push(index);
      }
      else {
        const plates = opens.switches
          .filter((id) => place.switches[id]?.kind === 'plate')
          .flatMap((id) => {
            const target = place.switches[id];
            return target ? [tileOf(place, target.position)] : [];
          })
          // A bush holds down a plate on soil.
          .filter((tile) => {
            const isBed = place.soil[tile[1]]?.[tile[0]] ?? false;
            return !(isBed && gear.has('earth') && (reached.has(key(tile)) || touches(tile)));
          });
        const from = plates.flatMap((plate) => near(plate)).find((tile) => reached.has(key(tile)));
        const isCovered = plates.length === 0 || (from && canCover(plates, from));
        if (isCovered && opens.switches.every(isPulled)) free.push(index);
      }
    });

    if (free.length > 0) return play(new Set([...opened, ...free]), gear);
    if (keys > 0 && locked.length > 0) {
      return locked.flatMap((index) => play(new Set([...opened, index]), gear));
    }
    const lost = [
      ...place.gates.flatMap(({ opens }, index) => (opened.has(index) || opens.by === 'deed' ? [] : [`Gate ${String(index)}`])),
      ...chests.filter(({ tiles }) => !tiles.some(touches)).map(({ tiles }) => `Chest ${tiles.map(key).join(' ')}`),
      ...place.coins.filter((coin) => !isPickedUp(coin)).map((coin) => `Coin ${key(tileOf(place, coin))}`),
      ...place.goods
        .filter(({ position }) => !isPickedUp(position))
        .map(({ position }) => `Goods ${key(tileOf(place, position))}`),
    ];
    return [{ lost, gear, reached }];
  };
  return play(new Set(), new Set(brought));
}

/** Something loose is picked up on foot or with the boomerang. */
export function isCollected(
  place: Place,
  at: Point,
  reached: ReadonlySet<string>,
  gear: ReadonlySet<GearKind>,
  closed: ReadonlySet<string> = new Set(),
): boolean {
  const tile = tileOf(place, at);
  return (
    reached.has(key(tile)) ||
    (gear.has('boomerang') && canShoot(place, tile, reached, closed, BALANCING.items.boomerangRange))
  );
}

/** The margin beside a door does not count: next to a blocked door the player only gets close to it. */
function leadsThrough(trigger: Area, { x, y }: Point, tileSize: number): boolean {
  const half = tileSize / 2;
  return x >= trigger.x && x < trigger.x + trigger.width && y + half > trigger.y && y - half < trigger.y + trigger.height;
}

export interface Journey {
  readonly gear: ReadonlySet<GearKind>;
  /** Tiles per place. */
  readonly reached: ReadonlyMap<string, ReadonlySet<string>>;
  /** Everything that has happened in the story, in this order. */
  readonly deeds: ReadonlySet<string>;
  readonly goods: ReadonlySet<GoodsKind>;
}

/** What the trick of a boss takes. Pots lie around in its room and walls are everywhere. */
export const TRICKS: Readonly<Partial<Record<Blade | 'crash', GearKind>>> = { arrow: 'bow', fire: 'fire', hook: 'hook', bomb: 'bombs', shot: 'mirror' };

export function trickOf(kind: MonsterKind): GearKind[] {
  const { onlyBy, phases = [] } = BALANCING.combat.monsters[kind];
  return [onlyBy, ...phases.flatMap((phase) => [phase.onlyBy, phase.opensBy])].flatMap((by) => (by && TRICKS[by]) ?? []);
}

export interface Limits {
  /** Stays in its chest. */
  readonly ignored?: readonly GearKind[];
  /** In the bag from the start. */
  readonly brought?: Iterable<GearKind>;
  /** What has happened before the start. */
  readonly deeds?: Iterable<string>;
  readonly visits?: readonly Visit[];
}

/** Plays the whole world from the start through all doors until nothing new turns up. */
export function travel(
  places: Readonly<Partial<Record<string, Place>>>,
  start: { readonly place: string; readonly position: Point },
  { ignored = [], brought = [], deeds: before = [], visits = [] }: Limits = {},
): Journey {
  const gear = new Set<GearKind>(['sword', ...brought]);
  const deeds = new Set<string>(before);
  const goods = new Set<GoodsKind>();
  /** Every single one of them, a villager may want several. */
  const collected = new Map<GoodsKind, Set<string>>();
  const entries = new Map<string, Map<string, Tile>>();
  const reached = new Map<string, ReadonlySet<string>>();
  const solved = new Map<string, string>();
  const enter = (id: string, position: Point): boolean => {
    const place = places[id];
    if (!place) return false;
    const tile = tileOf(place, position);
    const known = entries.get(id) ?? new Map<string, Tile>();
    if (known.has(key(tile)) || reached.get(id)?.has(key(tile))) return false;
    entries.set(id, known.set(key(tile), tile));
    return true;
  };
  enter(start.place, start.position);

  const isMet = (condition: Condition): boolean => {
    if (condition.by === 'gear') return gear.has(condition.gear);
    if (condition.by === 'goods') return goods.has(condition.kind);
    return condition.by === 'deed' && deeds.has(condition.deed);
  };
  /** Collects what the story asks for and takes every step of it that is possible by now. */
  const notice = (id: string, place: Place, tiles: ReadonlySet<string>): boolean => {
    const before = deeds.size + goods.size + gear.size;
    const isBeside = (at: Point): boolean => near(tileOf(place, at)).some((tile) => tiles.has(key(tile)));
    for (const { kind, position } of place.goods) {
      if (kind === 'key' || !isCollected(place, position, tiles, gear)) continue;
      goods.add(kind);
      collected.set(kind, (collected.get(kind) ?? new Set()).add(`${id} ${key(tileOf(place, position))}`));
    }
    for (const { kind, deed, position } of place.monsters) {
      if (deed !== undefined && isBeside(position) && trickOf(kind).every((item) => gear.has(item))) deeds.add(deed);
    }
    for (const { position, quest } of place.villagers) {
      if (quest?.reward.kind !== 'gear' || ignored.includes(quest.reward.gear)) continue;
      const isSolved = (!quest.since || isMet(quest.since)) && (collected.get(quest.kind)?.size ?? 0) >= quest.amount;
      if (isSolved && isBeside(position)) gear.add(quest.reward.gear);
    }
    for (const { position, encounters = [] } of place.villagers) {
      for (const { deed, needs } of encounters) {
        if (isBeside(position) && needs.every(isMet)) deeds.add(deed);
      }
    }
    for (const { deed, place: where, area, needs } of visits) {
      if (where !== id || deeds.has(deed) || !needs.every(isMet)) continue;
      const isInside = [...tiles].some((tile) => {
        const [column = 0, row = 0] = tile.split(',').map(Number);
        return contains(area, center(place, [column, row]));
      });
      if (isInside) deeds.add(deed);
    }
    return deeds.size + goods.size + gear.size > before;
  };

  for (let isNew = true; isNew; ) {
    isNew = false;
    for (const [id, tiles] of [...entries]) {
      const place = places[id];
      // A place only changes with a new entry or new gear.
      const known = `${String(tiles.size)} ${String(gear.size)} ${String(deeds.size)} ${String(goods.size)}`;
      if (!place || solved.get(id) === known) continue;
      solved.set(id, known);
      const [first, ...others] = solve(place, [...tiles.values()], gear, ignored, { deeds, goods });
      if (!first) continue;
      // Only what works in every order of the key doors is certain.
      const certain = new Set([...first.reached].filter((tile) => others.every((ending) => ending.reached.has(tile))));
      // A gate of the story may close later, whoever was behind it has seen it.
      reached.get(id)?.forEach((tile) => certain.add(tile));
      reached.set(id, certain);
      for (const kind of first.gear) {
        if (gear.has(kind) || !others.every((ending) => ending.gear.has(kind))) continue;
        gear.add(kind);
        isNew = true;
      }
      for (const { trigger, target } of place.doors) {
        const isOpen = [...certain].some((tile) => {
          const [column = 0, row = 0] = tile.split(',').map(Number);
          return leadsThrough(trigger, center(place, [column, row]), place.tileSize);
        });
        if (isOpen && enter(target.place, target.position)) isNew = true;
      }
      for (const { position, target } of place.shafts) {
        if (certain.has(key(tileOf(place, position))) && enter(target.place, target.position)) isNew = true;
      }
      if (notice(id, place, certain)) isNew = true;
    }
  }
  return { gear, reached, deeds, goods };
}
