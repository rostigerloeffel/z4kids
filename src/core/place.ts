export type Direction = 'up' | 'down' | 'left' | 'right';

export interface Point {
  readonly x: number;
  readonly y: number;
}

export interface Area extends Point {
  readonly width: number;
  readonly height: number;
}

/** Takes the player to another place as soon as they walk in the direction inside the trigger. */
export interface Door {
  readonly trigger: Area;
  readonly direction: Direction;
  readonly target: Spot;
  /** Stairs to the storey above or below, they stay in the same place. */
  readonly stairs?: 'up' | 'down';
  /** Comes out beside a shaft. Nobody gets in this way. */
  readonly isWayOut?: boolean;
}

/** Hole that lies below something one can remove. It leads to another place. */
export interface Shaft {
  readonly position: Point;
  readonly target: Spot;
}

/** A spot where the player can appear. */
export interface Spot {
  readonly place: string;
  readonly position: Point;
  readonly facing: Direction;
}

export type MonsterKind = 'slime' | 'log' | 'crab' | 'stoneling' | 'bat' | 'frostling' | 'scorpion' | 'ember' | 'rattler'
  /** Bosses, each with a trick of its own. */
  | 'treant' | 'golem' | 'yeti' | 'witch' | 'hermit' | 'engine';

export interface MonsterSpawn {
  readonly kind: MonsterKind;
  readonly position: Point;
  /** Its defeat is remembered under this name and it never comes back. */
  readonly deed?: string;
  /** Only for bosses. */
  readonly spoils?: Spoils;
}

/** What a boss leaves behind: a heart container and, once that is taken, a portal. */
export interface Spoils {
  readonly heart: Point;
  readonly portal: Point;
  /** In front of the entrance of the dungeon. */
  readonly exit: Spot;
}

/** Something the story waits for. */
export type Condition =
  | { readonly by: 'gear'; readonly gear: GearKind }
  /** It is in the bag. Only for goods that nobody asks for. */
  | { readonly by: 'goods'; readonly kind: GoodsKind }
  /** Index in `Place.switches`. */
  | { readonly by: 'switches'; readonly place: string; readonly switches: readonly number[] }
  /** Something the player has done, by its name. */
  | { readonly by: 'deed'; readonly deed: string };

/** Each staff casts its own spell. */
export type StaffKind = 'fire' | 'ice' | 'earth';

/**
 * A lever stays pulled once a sword or arrow hits it, a torch or hearth stays lit once fire touches it,
 * a crystal keeps shining once light falls on it, a weathercock stays turned once anything hits it.
 * A plate only works while the player, a block or a grown bush stands on it.
 */
export interface Switch {
  /** A hearth only warms its house, gates never wait for it. */
  readonly kind: 'lever' | 'vane' | 'plate' | 'torch' | 'hearth' | 'crystal';
  readonly position: Point;
}

export interface Beam {
  readonly position: Point;
  readonly direction: Direction;
}

/** Blocks its tiles until the condition is met. */
export interface Gate {
  readonly tiles: readonly Point[];
  readonly opens:
    | {
        readonly by: 'switches';
        /** Indices in `Place.switches`. All of them must be on. */
        readonly switches: readonly number[];
      }
    /** A small key from the same place. It is used up. */
    | { readonly by: 'key' }
    /** All monsters of the scene with the gate are defeated. */
    | { readonly by: 'monsters' }
    /** Something has happened in the story. With `until` it closes again later. */
    | { readonly by: 'deed'; readonly deed: string; readonly until?: string };
}

export interface Chest {
  readonly position: Point;
  readonly content: Treasure;
}

export type WeaponKind = 'sword' | 'longsword' | 'hammer' | 'axe';
/** What the item key can use. */
export type ItemKind = StaffKind | 'bow' | 'bombs' | 'boomerang' | 'lantern' | 'hook' | 'rod' | 'net';
export type ShieldKind = 'wood' | 'metal' | 'mirror';
export type GearKind = WeaponKind | ShieldKind | ItemKind;

export type CostumeKind = 'pirate' | 'knight' | 'ranger' | 'wizard';
/** One costume can be worn at each of them, in any combination. */
export type CostumeSlot = 'hat' | 'top' | 'trousers';
/** Only changes the looks of the hero. */
export type CostumePiece = `${CostumeKind}-${CostumeSlot}`;

export type Treasure =
  | { readonly kind: 'coins'; readonly amount: number }
  | { readonly kind: 'key' }
  /** Heals the player completely. */
  | { readonly kind: 'heart' }
  | { readonly kind: 'costume'; readonly piece: CostumePiece }
  /** One more heart for good. Heals the player completely as well. */
  | { readonly kind: 'container' }
  /** Lies in a big chest that is two tiles wide. */
  | { readonly kind: 'gear'; readonly gear: GearKind };

/** Lies in a shop. */
export interface Ware {
  readonly content: Extract<Treasure, { readonly kind: 'costume' | 'gear' | 'container' }>;
  readonly price: number;
  /** Heart containers come back, each one dearer by `raise`, until the player has found `limit` of them. */
  readonly restock?: { readonly raise: number; readonly limit: number };
  readonly position: Point;
}

export type BreakableKind = 'bush' | 'grass' | 'pot' | 'crate' | 'withered' | 'icicle';

/**
 * Bushes and grass are cut, pots are lifted and thrown, crates burst under every weapon. Withered plants and icicles only yield
 * to fire. Everything is back after a door.
 */
export interface Breakable {
  readonly kind: BreakableKind;
  readonly position: Point;
}

export type ObstacleKind = 'boulder' | 'peg' | 'notched-tree' | 'boards';

/** Blocks a way until the matching gear removes it forever. */
export interface Obstacle {
  readonly kind: ObstacleKind;
  /** Where it stands. */
  readonly tiles: readonly Point[];
  /** What becomes free. */
  readonly opens: readonly Point[];
  /** Where the trunk of a felled tree lies, from its left end to the right one. */
  readonly trunk?: readonly Point[];
}

/** What villagers ask for. */
export type GoodsKind =
  | 'fish' | 'apple' | 'flower' | 'mushroom' | 'shell'
  | 'egg' | 'date' | 'herb' | 'ball' | 'crown' | 'float' | 'pencil'
  /** For the potion. They stay in the bag. */
  | 'heartleaf' | 'fireflower' | 'springdrop';

/** A key lies around where only the boomerang gets to it. */
export type LooseKind = GoodsKind | 'key';

/** Lies in the world and goes into the bag when touched. */
export interface Goods {
  readonly kind: LooseKind;
  readonly position: Point;
}

/** "Bring me something", with a small reward in return. */
export interface Quest {
  readonly kind: GoodsKind;
  readonly amount: number;
  /** Nobody asks before that, there is only a greeting. */
  readonly since?: Condition;
  readonly reward: Reward;
}

/** What villagers give away. Keys only fit where they are found. */
export type Reward = Exclude<Treasure, { readonly kind: 'key' }>;

/** Decides how often it comes, what it is worth and how big its shadow is. */
export type Rarity = 'common' | 'uncommon' | 'rare';

/** Each has its own book, its own buyer and its own present. */
export type Collection = 'fish' | 'insects';

/** An animal for a collection. */
export interface Species {
  readonly id: string;
  readonly rarity: Rarity;
  /** Where it belongs, `fish` without it. */
  readonly collection?: Collection;
  /** Counts as this for whoever asks for it. */
  readonly goods?: GoodsKind;
}

/** Has to say that it is one, otherwise the wrong buyer would ask for it. */
export type InsectSpecies = Species & { readonly collection: 'insects' };

/** Part of a scene with inhabitants of its own, for example a pond beside a river. */
export interface Pond {
  readonly area: Area;
  readonly species: readonly Species[];
}

/** Buys every catch of one collection. */
export interface Trade {
  /** `fish` without it. */
  readonly collection?: Collection;
  /** For the complete collection, once. */
  readonly present: Reward;
  /** The present is remembered under this name. */
  readonly deed: string;
}

/** Villager one can talk to. Whoever does not roam stands on a solid tile. */
export interface Villager {
  readonly id: string;
  /** Home, roaming villagers stay close to it. */
  readonly position: Point;
  /** Looks down without it. */
  readonly facing?: Direction;
  readonly roams?: boolean;
  readonly quest?: Quest;
  readonly trade?: Trade;
  /** Turned to stone for a while, without `since` from the start. */
  readonly stone?: { readonly since?: Condition; readonly until: Condition };
  /** Is only here for a while. */
  readonly stays?: { readonly from?: Condition; readonly until?: Condition };
  /** Steps of the story, each happens once when the player talks to them. */
  readonly encounters?: readonly Encounter[];
}

export interface Encounter {
  readonly deed: string;
  readonly needs: readonly Condition[];
  /** So many texts follow one another, one without it. */
  readonly pages?: number;
}

/**
 * Below the holes of this scene lies a room of the next storey. Whoever falls lands right below the hole
 * instead of back at the entrance, so the side of the hole decides about the side of the room.
 */
export interface Drop {
  /** Index in `Place.scenes`. */
  readonly scene: number;
  /** From a tile to the one right below it. */
  readonly offset: Point;
}

/** A connected map: the overworld, a house or a cave. Measures in pixels. */
export interface Place {
  readonly tileSize: number;
  /** `solid[row][column]`: nobody gets through here. */
  readonly solid: readonly (readonly boolean[])[];
  /** Solid tiles that arrows fly over, i.e. water and chasms. */
  readonly low: readonly (readonly boolean[])[];
  /** Open water that ice turns into a way. */
  readonly water: readonly (readonly boolean[])[];
  /** Ground on which bushes can grow. */
  readonly soil: readonly (readonly boolean[])[];
  /** Sections the camera shows one after another. Together they cover the map. */
  readonly scenes: readonly Area[];
  readonly coins: readonly Point[];
  readonly doors: readonly Door[];
  readonly monsters: readonly MonsterSpawn[];
  readonly switches: readonly Switch[];
  readonly gates: readonly Gate[];
  /** Start positions of the blocks that can be pushed. */
  readonly blocks: readonly Point[];
  readonly chests: readonly Chest[];
  readonly goods: readonly Goods[];
  /** They are missing in `solid` because the player can remove them. */
  readonly breakables: readonly Breakable[];
  /** Solid until they are cleared. */
  readonly obstacles: readonly Obstacle[];
  /** Chasms. They count as solid for everything except the walking player. */
  readonly pits: readonly Point[];
  /** Cracked floor that breaks away shortly after the player steps on it. */
  readonly cracks: readonly Point[];
  readonly drops: readonly Drop[];
  /** Nobody sees them as long as something stands on them. They do not count as solid. */
  readonly shafts: readonly Shaft[];
  /** Indices of the scenes that stay dark without the lantern. */
  readonly dark: readonly number[];
  /** Footbridges over a chasm in the dark. They also count as pits until their scene is lit. */
  readonly hidden: readonly Point[];
  /** Posts that the hook grabs. They are solid. */
  readonly posts: readonly Point[];
  /** Shining crystals and where their light goes. They are solid. */
  readonly beams: readonly Beam[];
  readonly villagers: readonly Villager[];
  /** Where the hens are at home. Nobody can hurt them. */
  readonly hens: readonly Point[];
  /** Middles of the fountains. Whoever rests beside them gets well again. */
  readonly springs: readonly Point[];
  /** Their stands are solid. */
  readonly wares: readonly Ware[];
  /** What can be caught, in the order of `scenes`. Nobody bites where the list is empty. */
  readonly catches: readonly (readonly Species[])[];
  /** Inside of them `catches` does not count. */
  readonly ponds: readonly Pond[];
  /** Who flutters about, in the order of `scenes`. */
  readonly insects: readonly (readonly InsectSpecies[])[];
  /** Where insects like to sit, for example on flowers. Points on open ground. Bushes and grass count by themselves. */
  readonly perches: readonly Point[];
}

export const DIRECTIONS: Readonly<Record<Direction, Point>> = {
  up: { x: 0, y: -1 },
  down: { x: 0, y: 1 },
  left: { x: -1, y: 0 },
  right: { x: 1, y: 0 },
};

/** Centers of the tiles a chest stands on. */
export function chestTiles({ position, content }: Chest, tileSize: number): Point[] {
  return content.kind === 'gear' ? [position, { x: position.x + tileSize, y: position.y }] : [position];
}

/** Are both points on the same tile? */
export function isSameTile(a: Point, b: Point, tileSize: number): boolean {
  return (
    Math.floor(a.x / tileSize) === Math.floor(b.x / tileSize) &&
    Math.floor(a.y / tileSize) === Math.floor(b.y / tileSize)
  );
}

/** Do two squares around their centers touch? */
export function touches(a: Point, sizeA: number, b: Point, sizeB: number): boolean {
  const reach = (sizeA + sizeB) / 2;
  return Math.abs(a.x - b.x) < reach && Math.abs(a.y - b.y) < reach;
}

export function contains(area: Area, { x, y }: Point): boolean {
  return x >= area.x && x < area.x + area.width && y >= area.y && y < area.y + area.height;
}

/** Index of the scene at this position, -1 outside. */
export function sceneAt({ scenes }: Pick<Place, 'scenes'>, point: Point): number {
  return scenes.findIndex((scene) => contains(scene, point));
}

/**
 * Moves a square until it hits a solid tile or the edge.
 * The axes are separate so that it slides along obstacles.
 */
export function moveInPlace(
  from: Point,
  delta: Point,
  size: number,
  { tileSize, solid }: Pick<Place, 'tileSize' | 'solid'>,
): Point {
  const half = size / 2;

  // The edge itself does not belong to the next tile, otherwise the player sticks to the wall.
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
    // One tile at most at a time so that wide steps skip nothing.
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
