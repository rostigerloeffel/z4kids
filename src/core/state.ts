import type {
  Area,
  BreakableKind,
  Condition,
  CostumeKind,
  CostumePiece,
  CostumeSlot,
  Direction,
  GearKind,
  Gate,
  GoodsKind,
  InsectSpecies,
  ItemKind,
  LooseKind,
  MonsterKind,
  ObstacleKind,
  Place,
  Point,
  Rarity,
  Reward,
  ShieldKind,
  Species,
  Spot,
  StaffKind,
  Treasure,
  Ware,
  WeaponKind,
} from './place';

/** What the hero is doing with the hands. */
export type Tool = WeaponKind | 'bow' | 'staff' | 'bombs' | 'boomerang' | 'lantern' | 'hook' | 'rod' | 'net';

/** What can hurt a monster. A `shot` is its own, thrown back by the mirror. */
export type Blade = WeaponKind | 'arrow' | 'fire' | 'shot' | 'hook' | 'bomb' | 'pot';

/** What the player has found and what is at hand. */
export interface Gear {
  readonly owned: readonly GearKind[];
  readonly weapon: WeaponKind;
  /** Holds off whatever comes from the front, without a key. */
  readonly shield?: ShieldKind;
  readonly item?: ItemKind;
  /** The swap key brings it back. */
  readonly previousItem?: ItemKind;
  /** The last weapon that leaves a hand for the shield. Choosing a shield brings it back. */
  readonly lastOneHanded?: WeaponKind;
}

/** Pieces of costumes and which of them the hero wears. Without one the own clothes show. */
export interface Wardrobe {
  readonly owned: readonly CostumePiece[];
  readonly worn: Readonly<Partial<Record<CostumeSlot, CostumeKind | undefined>>>;
}

/** A swing of a weapon. */
export interface WeaponTraits {
  readonly seconds: number;
  /** How long it is drawn back. Only then it hits. */
  readonly windup?: number;
  /** Hit area in front of the player. */
  readonly reach: number;
  readonly width: number;
  readonly damage: number;
  /** How many times further than usual a monster is pushed. */
  readonly knock: number;
}

export interface HeapTraits {
  /** Further from the middle of the room they do not slide, in pixels to each side. */
  readonly reach: Point;
  readonly count: number;
  readonly size: number;
  readonly speed: number;
  readonly slideSeconds: number;
  readonly restSeconds: number;
}

/**
 * It sits in a cart between others full of glowing coal. The train comes out of one tunnel and leaves through
 * another one. Distances in pixels.
 */
export interface TrainTraits {
  readonly cartsAhead: number;
  readonly cartsBehind: number;
  /** From the middle of one cart to the next. */
  readonly gap: number;
  /** Where the rails come out of the wall, seen from its home. All of them lead down to the height of its home. */
  readonly tunnels: readonly Point[];
  /** Nobody is there. The player can take a breath. */
  readonly awaySeconds: number;
}

/** Interrupts a fight in the way of each boss. It acts once in every beat. */
export interface OutburstTraits {
  /**
   * `hop` from spot to spot, `rain` from above, a `ring` of shots to all sides, a `volley` at the player,
   * a `slide` off the walls, or a `whirl` of all its heaps.
   */
  readonly kind: 'hop' | 'rain' | 'ring' | 'volley' | 'slide' | 'whirl';
  readonly warnSeconds: number;
  readonly beats: number;
  readonly beatSeconds: number;
  /** Where it hops, from its home. The last one should be the home itself. */
  readonly spots?: readonly Point[];
  readonly speed?: number;
}

/** Loose parts of a boss that the hook pulls out one by one. */
export interface BallTraits {
  /** So long a ball lies where the hook has dropped it. */
  readonly waitSeconds: number;
  readonly rollSpeed: number;
}

/** A boss that hides below one of several chests and shuffles them. */
export interface CupTraits {
  readonly count: number;
  /** From the middle of one chest to the next. */
  readonly gap: number;
  readonly swaps: number;
  readonly swapSeconds: number;
  /** So long one can guess. Then it comes out by itself. */
  readonly waitSeconds: number;
}

/** A boss fights in two phases. Whatever is missing stays as in its traits. */
export interface BossPhase
  extends Partial<Pick<MonsterTraits, 'speed' | 'chaseSpeed' | 'restSeconds' | 'windupSeconds' | 'walkSeconds' | 'throws' | 'movement' | 'onlyBy'>> {
  /** Makes it helpless. Everything else bounces off. `crash` is a wall it runs into. */
  readonly opensBy?: Blade | 'crash';
  /** It only feels blows in this mood, for example while its mouth is open. */
  readonly onlyWhile?: MonsterState['mood'];
  /** It only feels blows that fly this way, because its weak spot is in front. */
  readonly onlyTowards?: Direction;
  readonly openSeconds?: number;
  /** Its health of this phase is split evenly. No blow is worth more than the rest of a round, then it breaks free. */
  readonly rounds?: number;
  /** What it does between two rounds. Without one it simply goes on. */
  readonly outburst?: OutburstTraits;
  /** So many shots at once, spread out. */
  readonly shots?: number;
  /** Rides through the room in a train. A bomb on the rails goes off below it. */
  readonly train?: TrainTraits;
  /** Falls into heaps of sand, each with a flag that fire burns. */
  readonly heaps?: HeapTraits;
  /** The hook pulls out a ball. Only blows at the ball count, until it rolls back. */
  readonly balls?: BallTraits;
  /** Plays a shell game around its home. A blow at the right chest makes it helpless. */
  readonly cups?: CupTraits;
  /** Swallows bombs on the way to the player. Beside it they do nothing. */
  readonly eatsBombs?: boolean;
  /** Helpless by itself after every run. */
  readonly getsDizzy?: boolean;
  /** Spots around its home. Before every attack it jumps to another one, the others show mirror images. */
  readonly blinks?: readonly Point[];
  /** What the companion says after a defeat in this phase, first a hint, then what to do. */
  readonly tips?: readonly [string, string];
}

export interface MonsterTraits {
  readonly size: number;
  readonly health: number;
  readonly speed: number;
  /** Speed after it has seen the player. */
  readonly chaseSpeed: number;
  readonly sight: number;
  readonly restSeconds: number;
  /** Visible announcement before every attack. */
  readonly windupSeconds: number;
  readonly walkSeconds: number;
  /** `straight` only walks straight, `sideways` almost only sideways, `roll` bounces off the walls. */
  readonly movement: 'any' | 'straight' | 'sideways' | 'roll';
  /** How far it throws, if not as far as the others. */
  readonly shotRange?: number;
  /** Makes it a boss. It stands alone and never comes back. */
  readonly phases?: readonly [BossPhase, BossPhase];
  /** Sleeps until the player comes into sight and is harmless meanwhile. */
  readonly sleeps: boolean;
  /** Throws something after winding up instead of running at the player. */
  readonly throws?: boolean;
  /** Burns: its touch and its shots set wood on fire, fire does not harm it. */
  readonly isHot?: boolean;
  /** This hurts it more than anything else. */
  readonly weakness?: { readonly to: Blade; readonly damage: number };
  /** Nothing else hurts it at all. */
  readonly onlyBy?: Blade;
  /** Falls into a heap after a hit and puts itself together again after this time. */
  readonly crumbleSeconds?: number;
  /** Flies away when the lantern flares up. */
  readonly fleesLight?: boolean;
}

/** Times in seconds, distances in pixels, health in half hearts. */
export interface CombatConfig {
  readonly maxHealth: number;
  /** Hit area of the player, smaller than the picture. */
  readonly playerHitSize: number;
  readonly invulnerableSeconds: number;
  readonly knockSeconds: number;
  readonly knockSpeed: number;
  readonly weapons: Readonly<Record<WeaponKind, WeaponTraits>>;
  readonly bowSeconds: number;
  readonly arrowSpeed: number;
  readonly arrowSize: number;
  readonly arrowRange: number;
  readonly monsterHurtSeconds: number;
  readonly monsterKnockSpeed: number;
  /** Maximum distance of a monster from its place. */
  readonly leash: number;
  /** Probability from 0 to 1 that a defeated monster leaves a heart. */
  readonly heartChance: number;
  readonly coinChance: number;
  readonly heartSeconds: number;
  readonly shotSpeed: number;
  readonly shotSize: number;
  readonly shotRange: number;
  /** How long a monster is dazed after running into the shield. */
  readonly dazeSeconds: Readonly<Record<ShieldKind, number>>;
  /** Probability from 0 to 1 that a monster leaves a shield for a player without one. */
  readonly shieldChance: number;
  /** This monster leaves one for certain, counted from the start or from the loss by fire. */
  readonly shieldAfter: number;
  readonly shieldAfterFire: number;
  readonly monsters: Readonly<Record<MonsterKind, MonsterTraits>>;
  /** After so many victories over a kind, the player needs one blow less for it. */
  readonly masteryAfter: number;
}

/** Times in seconds, distances in pixels. */
export interface MagicConfig {
  /** How long the player holds up the staff. */
  readonly staffSeconds: number;
  readonly spellSpeed: number;
  readonly spellSize: number;
  readonly spellRange: number;
  readonly fireDamage: number;
  /** Everything this close to the burst of a fireball gets its share. */
  readonly blastRadius: number;
  /** How long a monster stays frozen. */
  readonly iceSeconds: number;
  /** How long a floe carries the player. */
  readonly floeSeconds: number;
  /** How many times harder a frozen monster is hit. */
  readonly brittle: number;
  /** Width of the way over water, broader than the player. */
  readonly iceWidth: number;
  /** How long the vines hold a monster. */
  readonly vineSeconds: number;
  readonly vineRadius: number;
  /** How many bushes one spell grows. */
  readonly maxBushes: number;
}

/** Bombs and everything the player throws. Times in seconds, distances in pixels. */
export interface ItemsConfig {
  /** How long the hands are busy. */
  readonly handSeconds: number;
  /** From putting a bomb down until it bursts. */
  readonly bombSeconds: number;
  readonly bombRadius: number;
  readonly bombDamage: number;
  readonly boomerangSpeed: number;
  /** Furthest distance before it turns around. */
  readonly boomerangRange: number;
  readonly boomerangSize: number;
  readonly stunSeconds: number;
  /** How far the lantern scares whoever shuns the light, and for how long. */
  readonly lanternRadius: number;
  readonly fleeSeconds: number;
  readonly hookSpeed: number;
  /** Length of the chain. */
  readonly hookRange: number;
  readonly hookSize: number;
  /** How fast the chain pulls the player to a post. */
  readonly pullSpeed: number;
  /** Monsters up to this size come along with the hook. */
  readonly smallSize: number;
}

/** What a complete costume does for whoever wears it. Times in seconds, distances in pixels. */
export interface CostumesConfig {
  /** Pirate: coins and hearts this close roll to the player, if nothing is in between. */
  readonly lootReach: number;
  /** Faster than the player, so that they arrive. */
  readonly lootSpeed: number;
  /** Knight: after holding off a hit, the armor needs this long until it holds off the next one. */
  readonly armorSeconds: number;
  /** Ranger: share of the usual distance at which monsters and insects notice the player. */
  readonly alertness: number;
  /** Wizard: a spell that hits a monster gets everybody this close as well. */
  readonly spellRadius: number;
}

/** Everything that is caught for the collection, no matter with what. */
export interface CollectingConfig {
  /** How often a species comes compared to the others. */
  readonly weights: Readonly<Record<Rarity, number>>;
  /** So many times more often comes what is still missing in the collection. */
  readonly missingFactor: number;
  /** What one catch is sold for. */
  readonly prices: Readonly<Record<Rarity, number>>;
  /** For every new species. */
  readonly firstCatchCoins: number;
}

/** Times in seconds. */
export interface FishingConfig {
  /** Length of the line. */
  readonly castTiles: number;
  /** Until the float lands on the water. */
  readonly castSeconds: number;
  /** Shortest and longest time until the bite, including the nibbling. */
  readonly waitSeconds: readonly [number, number];
  readonly nibbleSeconds: number;
  /** How long the player can pull. */
  readonly biteSeconds: number;
  /** After a miss until the next one sets off. */
  readonly escapeSeconds: number;
  /** How long the player holds up a catch that is already known. */
  readonly showSeconds: number;
  /** How long the hands are busy with pulling the line in, or with a cast on dry land. */
  readonly handSeconds: number;
}

/** Insects in the world and the net for them. Times in seconds, distances in pixels. */
export interface InsectsConfig {
  /** Fewest and most insects of a scene. In between its open ground decides. */
  readonly count: readonly [number, number];
  readonly tilesPerInsect: number;
  /** After a catch until the next one turns up. */
  readonly arrivalSeconds: number;
  /** Newcomers keep this distance from the player where there is room. */
  readonly arrivalDistance: number;
  readonly restSeconds: readonly [number, number];
  /** Shortest and longest flight. */
  readonly flight: readonly [number, number];
  /** Units per second. */
  readonly speed: number;
  readonly fleeSpeed: number;
  /** How far a flight swings to the side, as a share of its length. */
  readonly bend: readonly [number, number];
  /** Probability from 0 to 1 that it heads for a flower or bush instead of the bare ground. */
  readonly perchChance: number;
  /** Probability from 0 to 1 that it comes closer to a player who stands still. */
  readonly curiosity: number;
  /** A player who moves this close startles it. It hesitates first and stays if the player stops. */
  readonly shyness: Readonly<Record<Rarity, { readonly distance: number; readonly hesitateSeconds: number }>>;
  /** Hit area of an insect, larger than its picture. */
  readonly size: number;
  /** Swing of the net, the area lies in front of the player. */
  readonly net: {
    readonly seconds: number;
    /** It is raised that long first, so that a child sees the swing even if it catches something. */
    readonly liftSeconds: number;
    readonly reach: number;
    readonly width: number;
    /** How long the player holds up a catch that is already known. */
    readonly showSeconds: number;
  };
}

export interface PuzzleConfig {
  /** How long the player pushes until a block slides. */
  readonly pushSeconds: number;
  /** How fast the picture moves to a gate that is out of sight, and the shortest and longest way in seconds. */
  readonly panSpeed: number;
  readonly panSeconds: readonly [number, number];
  /** How long the picture rests at the gate. */
  readonly holdSeconds: number;
}

export interface BreakingConfig {
  readonly throwSpeed: number;
  readonly throwRange: number;
  /** Hit area of a flying pot. */
  readonly throwSize: number;
  /** Probability from 0 to 1 that a heart or a coin is inside. */
  readonly lootChance: Readonly<Record<BreakableKind, number>>;
}

export interface FallConfig {
  readonly fallSeconds: number;
  /** From the ceiling of the room below to its floor. */
  readonly dropSeconds: number;
  /** Time between the first step on cracked floor and the hole. */
  readonly crackSeconds: number;
}

export interface TalkConfig {
  /** How far in front of the player someone is still within earshot. */
  readonly reach: number;
  readonly width: number;
  /** How long a text cannot be dismissed so that nobody skips it by accident. */
  readonly holdSeconds: number;
  /** The same for a tip: whoever has just fainted is still hitting the key. */
  readonly tipSeconds: number;
}

/** Start values of a simulation. They come from `content/`, never from the core itself. */
export interface SimulationConfig {
  readonly places: Readonly<Partial<Record<string, Place>>>;
  readonly start: Spot;
  readonly playerSize: number;
  /** Units per second. */
  readonly playerSpeed: number;
  /** So much of a scene is seen at once and drawn into the map. */
  readonly sight: Pick<Area, 'width' | 'height'>;
  /** Distance at which coins and hearts are collected. */
  readonly coinReach: number;
  /** Duration in which the picture moves on to the neighbouring scene. */
  readonly scrollSeconds: number;
  /** Distance the player walks into the new scene on their own meanwhile. */
  readonly scrollDistance: number;
  /** Pause after a door until the player walks again. */
  readonly doorSeconds: number;
  readonly combat: CombatConfig;
  readonly magic: MagicConfig;
  readonly items: ItemsConfig;
  readonly costumes: CostumesConfig;
  readonly collecting: CollectingConfig;
  readonly fishing: FishingConfig;
  readonly insects: InsectsConfig;
  readonly puzzle: PuzzleConfig;
  readonly talk: TalkConfig;
  readonly roaming: RoamingConfig;
  readonly hens: HensConfig;
  readonly spring: SpringConfig;
  readonly fall: FallConfig;
  readonly breaking: BreakingConfig;
  /** Without it nobody leads the way. */
  readonly story?: Story;
}

/** Villagers on their walks. */
export interface RoamingConfig {
  /** Units per second. */
  readonly speed: number;
  /** Distance from home in tiles. */
  readonly radius: number;
  /** Usual length of a break. */
  readonly restSeconds: number;
}

export interface VillagerState extends Point {
  readonly facing: Direction;
  /** Center of the tile the villager walks to. */
  readonly target?: Point;
  /** Time left until the next walk. */
  readonly remaining: number;
}

/** Times in seconds, distances in pixels. */
export interface HensConfig {
  readonly size: number;
  /** Shortest and longest break, in which they peck. */
  readonly restSeconds: readonly [number, number];
  readonly walkSeconds: readonly [number, number];
  /** Units per second, strolling, stepping aside and frightened. */
  readonly speed: number;
  readonly hurrySpeed: number;
  readonly fleeSpeed: number;
  /** Furthest distance from home before they turn back. */
  readonly radius: number;
  /** They step aside for a player who moves this close. */
  readonly shyness: number;
  readonly fleeSeconds: number;
  /** So long after a hit the next one does not count. */
  readonly graceSeconds: number;
  /** After so many hits they call the others. */
  readonly patience: number;
  readonly flock: {
    readonly seconds: number;
    /** Until the first one comes, and from one to the next. */
    readonly delaySeconds: number;
    readonly everySeconds: number;
    readonly speed: number;
    /** From here they fly towards the player and as far beyond. */
    readonly distance: number;
    /** How much they miss. */
    readonly spread: number;
    /** After a push until the next one. */
    readonly restSeconds: number;
  };
}

export interface HenState extends Point {
  readonly facing: 'left' | 'right';
  readonly mood: 'rest' | 'walk' | 'hurry' | 'flee';
  /** Time left in the current mood. */
  readonly remaining: number;
  readonly heading: Point;
}

/** A hen of the flock in the air. */
export interface Bird extends Point {
  readonly id: number;
  readonly heading: Point;
  /** Distance it still flies. */
  readonly range: number;
}

/** What happens when somebody teases the hens too often. */
export interface Flock {
  /** So long new ones turn up. */
  readonly remaining: number;
  /** Time until the next one. */
  readonly next: number;
  /** Time until one of them may push the player again. */
  readonly rest: number;
  readonly birds: readonly Bird[];
}

/** Fountains that make the player well again. */
export interface SpringConfig {
  /** Distance from the middle of the fountain. */
  readonly reach: number;
  /** For every half of a heart. */
  readonly seconds: number;
}

/** Intention of the player for one step. Each axis lies between -1 and 1. */
export interface PlayerCommand {
  readonly moveX: number;
  readonly moveY: number;
  /** Valid for exactly one step. */
  readonly use?: 'weapon' | 'item';
  /** Brings back the previous item. Valid for exactly one step. */
  readonly swap?: boolean;
  /** Section of the world in the picture. Only a gate outside of it has to be shown. */
  readonly view?: Area;
}

export interface PlayerState extends Point {
  readonly facing: Direction;
  readonly moving: boolean;
  readonly health: number;
  readonly maxHealth: number;
  /** Time left after a hit in which nothing hurts. */
  readonly invulnerable: number;
  readonly action?: {
    readonly tool: Tool;
    readonly remaining: number;
    /** The `id` of a catch that is already known. It is held up for a moment. */
    readonly species?: string;
    /** The `id` of the insect that was in front of the net when it was swung. */
    readonly aim?: number | undefined;
    /** The `id`s of all monsters this swing has already hit. */
    readonly struck?: readonly number[];
  };
  /** Knockback after a hit. */
  readonly knock?: { readonly direction: Point; readonly remaining: number };
  /** How long the player has been pushing against a block. */
  readonly pushing: number;
  /** Index in `Place.breakables` of the pot above the head. */
  readonly carrying?: number | undefined;
}

export interface MonsterState extends Point {
  /** Index in `Place.monsters`. */
  readonly id: number;
  readonly kind: MonsterKind;
  readonly scene: number;
  readonly home: Point;
  readonly facing: Direction;
  readonly health: number;
  /** An `open` boss is helpless. A heap is harmless, and only the weapon it fears does anything to it. */
  readonly mood: 'sleep' | 'rest' | 'windup' | 'walk' | 'flee' | 'heap' | 'open';
  /** Only bosses get into the second phase. */
  readonly phase?: 1;
  /** What is left of it. The monster itself is nowhere then. */
  readonly heaps?: readonly Heap[];
  /** The other carts of its train, from the front to the back. */
  readonly carts?: readonly Point[];
  /** On the rails. Without it a train is away. */
  readonly ride?: Ride;
  /** In the middle of its outburst nothing hurts it. */
  readonly outburst?: Outburst;
  /** Hides below one of its chests. */
  readonly cups?: Cups;
  /** Torn out of it, with the time until it rolls back. */
  readonly ball?: Point & { readonly waiting: number };
  /** Time left in the current mood. */
  readonly remaining: number;
  readonly heading: Point;
  readonly chasing: boolean;
  readonly hurt?: {
    readonly direction: Point;
    readonly remaining: number;
    /** Only pushed back by a shield. */
    readonly isUnharmed?: boolean;
  };
  /** Frozen or held by vines. It neither moves nor hurts anybody meanwhile. */
  readonly bound?: { readonly by: BondKind; readonly remaining: number };
}

/** From one tunnel to another one. `at` counts the pixels since the start deep in the first tunnel. */
export interface Ride {
  readonly from: number;
  readonly to: number;
  readonly at: number;
  /** Once woken up it takes care, no bomb stops it again on the same ride. */
  readonly isWary?: boolean;
}

export interface Outburst {
  /** Until it begins. */
  readonly warning: number;
  readonly elapsed: number;
  readonly drops: readonly Drop[];
}

/** Falls from above and lands when the time is up. */
export interface Drop extends Point {
  readonly remaining: number;
}

/** The chests stand in a row, the places are counted from the left. */
export interface Cups {
  readonly under: number;
  readonly swapsLeft: number;
  /** Two chests change their places, `done` goes from 0 to 1. */
  readonly swap?: { readonly from: number; readonly to: number; readonly done: number };
  readonly waiting: number;
}

/** Times left in seconds. It slides first and rests afterwards. */
export interface Heap extends Point {
  readonly heading: Point;
  readonly sliding: number;
  readonly resting: number;
  /** So long ago its flag has burnt. */
  readonly burntFor?: number;
}

export interface Bomb extends Point {
  readonly remaining: number;
  /** In the belly of a boss. */
  readonly isEaten?: boolean;
}

export interface Arrow extends Point {
  readonly id: number;
  readonly direction: Direction;
  /** Distance it still flies. */
  readonly range: number;
}

/** Thrown by a monster. */
export interface Shot extends Point {
  readonly id: number;
  /** Who has thrown it. */
  readonly from: MonsterKind;
  readonly heading: Point;
  readonly isHot: boolean;
  /** Distance it still flies. */
  readonly range: number;
  /** Thrown back by the mirror shield, now it hits monsters. */
  readonly isReturned?: boolean;
}

/** Fireball, ice beam or the spell of the earth on its way. */
export interface Spell extends Point {
  readonly id: number;
  readonly staff: StaffKind;
  readonly direction: Direction;
  /** Distance it still flies. */
  readonly range: number;
  /** Number of bushes it has grown so far. */
  readonly grown: number;
}

/** Pot in the air. */
export interface Thrown extends Point {
  /** Index in `Place.breakables`. */
  readonly pot: number;
  readonly direction: Direction;
  /** Distance it still flies. */
  readonly range: number;
}

/** Lies around for a while after a monster or an object is gone. */
export interface Loot extends Point {
  readonly id: number;
  readonly kind: 'heart' | 'coin' | 'shield';
  /** Without it, it stays as long as the player does. */
  readonly remaining?: number;
  /** The coin of the place that rolls here. Until somebody picks it up, it still belongs there. */
  readonly home?: Point;
}

/** What holds a monster in place for a while: ice, vines or a blow on the head. */
export type BondKind = 'ice' | 'earth' | 'stun';

/** Flies straight until `range` is used up, then back to the player. */
export interface Boomerang extends Point {
  readonly direction: Direction;
  readonly range: number;
}

/** Hook on its chain: flies out, pulls the player to a post or comes back, maybe with a monster. */
export interface Hook extends Point {
  readonly direction: Direction;
  /** Distance it still flies. */
  readonly range: number;
  readonly phase: 'out' | 'pull' | 'back';
  /** Where the player ends up. */
  readonly target?: Point;
  /** Monster on the hook. Of a boss it is only the loose ball. */
  readonly caught?: number;
}

/** Center of a frozen water tile and the time until it melts. */
export interface Floe extends Point {
  readonly remaining: number;
}

/** The line is out, the position is the one of the float. Every phase lasts for `remaining`. */
export type Fishing = Point & {
  readonly remaining: number;
  /** The player still presses the direction from before the cast. That does not count as walking off. */
  readonly isPushing: boolean;
} & (
    | { readonly phase: 'cast' }
    /** Somebody is on the way, nudges the float, pulls it down and, if nobody reacts, swims away again. */
    | { readonly phase: 'wait' | 'nibble' | 'bite' | 'escape'; readonly species: Species }
  );

/** Harmless and unharmed by weapons. Every phase lasts for `remaining`. */
export type Insect = Point & {
  readonly id: number;
  readonly species: InsectSpecies;
  readonly scene: number;
  readonly facing: 'left' | 'right';
  readonly remaining: number;
} & (
    /** When startled it twitches its wings. It flies off unless the player stops. */
    | { readonly phase: 'rest' | 'startled' }
    | {
        readonly phase: 'fly';
        readonly from: Point;
        readonly to: Point;
        /** Furthest distance from the straight line, to one side or the other. */
        readonly bend: number;
        /** Length of the whole flight. */
        readonly seconds: number;
      }
  );

/** The insects of a scene. While the picture pans, those of the scene before are still among them. */
export interface Swarm {
  readonly scene: number;
  /** That many live here. */
  readonly size: number;
  readonly insects: readonly Insect[];
  /** Time left until the next one turns up, if somebody is missing. */
  readonly arrival: number;
}

/** While a transition runs, input has no effect. */
export type Transition =
  | {
      readonly kind: 'scroll';
      readonly fromScene: number;
      readonly direction: Point;
      readonly remaining: number;
    }
  | { readonly kind: 'door'; readonly remaining: number }
  /** The player drops into a hole or through melting ice. */
  | { readonly kind: 'fall'; readonly into: 'hole' | 'water'; readonly remaining: number }
  /** And arrives from above in the room below. */
  | { readonly kind: 'drop'; readonly remaining: number }
  /** The picture moves to a gate out of sight, shows how it opens and comes back. */
  | {
      readonly kind: 'reveal';
      readonly phase: 'there' | 'hold' | 'back';
      readonly gate: number;
      readonly at: Point;
      /** Length of the way there, and of the way back. */
      readonly panSeconds: number;
      /** Until the phase is over. */
      readonly remaining: number;
    };

/** Where the story leads. */
export interface Destination {
  readonly place: string;
  readonly position: Point;
}

/** One stretch of the main thread. It is over as soon as its goal is met, however the player got there. */
export interface Chapter extends Destination {
  readonly id: string;
  readonly goal: Condition;
  /** Villager whose face stands for the goal. */
  readonly who?: string;
  /** Names of the texts. The last one tells what to do. */
  readonly lines: readonly string[];
  /** The hero wonders about it alone, because the companion has not turned up yet. */
  readonly isThought?: boolean;
}

/** Something happens as soon as the player gets to this area. */
export interface Visit {
  readonly deed: string;
  readonly place: string;
  readonly area: Area;
  readonly needs: readonly Condition[];
  /** Lightning strikes. */
  readonly isCurse?: boolean;
}

export interface Story {
  /** Told once, before the first chapter the player hears about. */
  readonly intro: readonly string[];
  readonly chapters: readonly Chapter[];
  readonly visits?: readonly Visit[];
  readonly epilogue: readonly string[];
  /** So long nothing may happen before the next text. */
  readonly quietSeconds: number;
}

/** The companion tells what comes next. */
export interface Tale {
  readonly part: 'tale';
  /** Names of the texts still to come, the first one is shown. */
  readonly lines: readonly string[];
  readonly remaining: number;
}

/** What the companion says about the boss that has just won. */
export interface Tip {
  readonly part: 'tip';
  readonly text: string;
  readonly remaining: number;
}

/** A new species, held up for everybody to see. The world stands still meanwhile. */
export interface Discovery {
  readonly part: 'catch';
  /** Its `id`. */
  readonly species: string;
  readonly remaining: number;
}

/**
 * Current talk with a villager, the world stands still meanwhile. `greet` is a greeting, `ask` the request,
 * `thanks` the handover and `after` a greeting once the quest is solved. `deed` is a step of the story and
 * `stone` the silence of somebody turned to stone. In a `sale` the basket has just been paid, and `present` is
 * the thanks for a complete collection.
 */
export interface Talk {
  /** Index in `Place.villagers`. */
  readonly villager: number;
  readonly part: 'greet' | 'ask' | 'thanks' | 'after' | 'deed' | 'stone' | 'sale' | 'present';
  /** Name of the step for `deed`. */
  readonly deed?: string;
  /** Texts of the step that are already behind, none without it. */
  readonly page?: number;
  /** What the basket was worth in a `sale`. */
  readonly coins?: number;
  /** Time left until the text can be dismissed. */
  readonly remaining: number;
}

export type Kills = Readonly<Partial<Record<MonsterKind, number>>>;

export type Losses = Readonly<Partial<Record<MonsterKind, readonly [number, number]>>>;

type PerPlace<T> = Readonly<Partial<Record<string, readonly T[]>>>;

export interface GameState {
  readonly place: string;
  /** Index of the visible scene in `places[place].scenes`. */
  readonly scene: number;
  /** The game continues here when the player runs out of hearts. */
  readonly entry: Spot;
  readonly player: PlayerState;
  readonly transition?: Transition;
  readonly talk?: Talk | Tale | Tip | Discovery | undefined;
  /** Defeats against every boss, one number per phase. */
  readonly losses: Losses;
  /** The last chapter of the story the player has heard about. */
  readonly told?: string | undefined;
  /** After loading a game the current chapter is told once more. */
  readonly isReminded: boolean;
  /** Time without a fight or an action since something new is to be told. */
  readonly quiet: number;
  /** Score: collected coins. */
  readonly score: number;
  /** Small keys. They only fit in the place where they were found. */
  readonly keys: Readonly<Partial<Record<string, number>>>;
  /** Indices of the gates that are open forever (key or defeated monsters). */
  readonly unlocked: PerPlace<number>;
  /** Coins still lying around. */
  readonly coins: PerPlace<Point>;
  /** Indices of the pulled levers, lit torches, hearths and crystals. */
  readonly pulled: PerPlace<number>;
  /** Cracked floor the player has stepped on. At 0 it is a hole. Whole again on the next visit. */
  readonly breaking: readonly { readonly index: number; readonly remaining: number }[];
  /** Indices of the opened chests. */
  readonly opened: PerPlace<number>;
  /** Indices of the obstacles that are gone forever. */
  readonly cleared: PerPlace<number>;
  /** Bag with goods. */
  readonly bag: Readonly<Partial<Record<GoodsKind, number>>>;
  /** Indices of the goods picked up. */
  readonly taken: PerPlace<number>;
  /** The collections: every species that has ever been caught, in the order of the first catch. */
  readonly catches: readonly string[];
  /** Catches by species that are not sold yet. */
  readonly basket: Readonly<Partial<Record<string, number>>>;
  /** The monster book: victories by kind, over all visits. */
  readonly kills: Kills;
  /** Villagers whose quest is solved. */
  readonly helped: readonly string[];
  /** Names of the steps of the story that have happened. */
  readonly deeds: readonly string[];
  /** What the player has seen of every place, one character per square of the map. See `chart.ts`. */
  readonly charted: PerPlace<string>;
  /** Blocks in the current place. After a door they are back at the start, so there is no dead end. */
  readonly blocks: readonly Point[];
  /** In the order of `Place.villagers`. After a door they are back home. */
  readonly villagers: readonly VillagerState[];
  /** In the order of `Place.hens`. After a door they are back home. */
  readonly hens: readonly HenState[];
  /** How often the hens have been hit since the last time the flock came. */
  readonly teased: number;
  readonly flock?: Flock | undefined;
  /** Time beside a fountain since the last half of a heart. */
  readonly rested: number;
  readonly monsters: readonly MonsterState[];
  /** Indices of the defeated monsters. After a door they are back. */
  readonly defeated: readonly number[];
  readonly arrows: readonly Arrow[];
  readonly shots: readonly Shot[];
  readonly gear: Gear;
  readonly wardrobe: Wardrobe;
  /** Time until the armor of a complete knight holds off a hit again. */
  readonly armorRest: number;
  /** How many heart containers the player has bought or found in chests. */
  readonly containers: number;
  /** Deeds whose boss has already given its heart container. They do not make the ones in the shop dearer. */
  readonly trophies: readonly string[];
  /** The how manieth monster from now on leaves a shield for certain, while the player has none. */
  readonly shieldDue: number;
  readonly spells: readonly Spell[];
  /** Frozen water tiles. After a door the ice is gone. */
  readonly frozen: readonly Floe[];
  /** Last dry place before the player stepped on the ice. */
  readonly shore?: Point | undefined;
  /** Centers of the tiles with grown bushes. After a door they are gone. */
  readonly grown: readonly Point[];
  readonly loot: readonly Loot[];
  /** Indices of the breakables that are cut, lifted or broken. After a door they are back. */
  readonly broken: readonly number[];
  readonly thrown?: Thrown | undefined;
  readonly boomerang?: Boomerang | undefined;
  readonly hook?: Hook | undefined;
  readonly fishing?: Fishing | undefined;
  /** Missing where no insects live. Starts anew in every scene and is never saved. */
  readonly swarm?: Swarm | undefined;
  /** Indices of the dark scenes that have been lit. After a door to another place they are dark again. */
  readonly lit: readonly number[];
  /** Lies on the ground until its fuse has burnt down. */
  readonly bomb?: Bomb | undefined;
  /** Running number for arrows, spells and loot. */
  readonly nextId: number;
  readonly seed: number;
}

/** One-time occurrences the view can react to. */
export type GameEvent =
  | { readonly type: 'coin-collected'; readonly at: Point }
  | { readonly type: 'heart-collected'; readonly at: Point }
  | { readonly type: 'weapon-swung'; readonly weapon: WeaponKind }
  | { readonly type: 'arrow-shot' }
  /** A monster has spotted the player and winds up. */
  | { readonly type: 'monster-alerted'; readonly at: Point; readonly kind: MonsterKind }
  | { readonly type: 'monster-hit'; readonly at: Point }
  /** `kills` counts this one as well. */
  | { readonly type: 'monster-defeated'; readonly at: Point; readonly kind: MonsterKind; readonly kills: number }
  /** From now on the player needs one blow less for this kind. */
  | { readonly type: 'monster-mastered'; readonly at: Point; readonly kind: MonsterKind }
  | { readonly type: 'monster-crumbled'; readonly at: Point }
  /** The trick has worked. */
  | { readonly type: 'boss-opened'; readonly at: Point }
  /** The second phase begins. */
  | { readonly type: 'boss-changed'; readonly at: Point; readonly kind: MonsterKind }
  /** It does nothing to a boss, a different idea is needed. */
  | { readonly type: 'blow-blocked'; readonly at: Point }
  | { readonly type: 'object-broken'; readonly at: Point; readonly kind: BreakableKind }
  | { readonly type: 'obstacle-cleared'; readonly at: Point; readonly kind: ObstacleKind }
  | { readonly type: 'boomerang-thrown' }
  | { readonly type: 'boomerang-bounced'; readonly at: Point }
  | { readonly type: 'boomerang-caught' }
  | { readonly type: 'scene-lit' }
  | { readonly type: 'lantern-flashed'; readonly at: Point }
  | { readonly type: 'hook-shot' }
  | { readonly type: 'hook-caught'; readonly at: Point }
  | { readonly type: 'hook-bounced'; readonly at: Point }
  | { readonly type: 'bomb-placed'; readonly at: Point }
  | { readonly type: 'bomb-burst'; readonly at: Point }
  | { readonly type: 'bomb-eaten'; readonly at: Point }
  | { readonly type: 'flag-burnt'; readonly at: Point }
  | { readonly type: 'ball-burst'; readonly at: Point }
  | { readonly type: 'cups-placed'; readonly at: Point }
  | { readonly type: 'cup-opened'; readonly at: Point; readonly isRight: boolean }
  /** Shot out of the air by an arrow. */
  | { readonly type: 'shot-downed'; readonly at: Point; readonly from: MonsterKind }
  | { readonly type: 'pot-lifted'; readonly at: Point }
  | { readonly type: 'pot-thrown' }
  | { readonly type: 'arrow-stopped'; readonly at: Point }
  | { readonly type: 'lever-pulled'; readonly at: Point }
  /** It spins every time, but only the first time counts. */
  | { readonly type: 'vane-turned'; readonly at: Point }
  | { readonly type: 'hen-teased'; readonly at: Point }
  /** One hit too many. */
  | { readonly type: 'flock-called' }
  | { readonly type: 'hen-bumped'; readonly at: Point }
  | { readonly type: 'torch-lit'; readonly at: Point }
  | { readonly type: 'crystal-lit'; readonly at: Point }
  | { readonly type: 'shot-returned'; readonly at: Point }
  | { readonly type: 'shot-thrown'; readonly at: Point }
  | { readonly type: 'shot-stopped'; readonly at: Point }
  | { readonly type: 'shield-blocked'; readonly at: Point; readonly shield: ShieldKind }
  | { readonly type: 'shield-burned'; readonly at: Point }
  /** Picked up from the ground. */
  | { readonly type: 'gear-found'; readonly at: Point; readonly kind: GearKind }
  | { readonly type: 'gear-equipped'; readonly kind: GearKind }
  /** Put on or taken off. */
  | { readonly type: 'costume-changed'; readonly piece: CostumePiece; readonly isWorn: boolean }
  /** Hat, top and trousers belong together, from now on they help. */
  | { readonly type: 'costume-completed'; readonly at: Point; readonly kind: CostumeKind }
  | { readonly type: 'armor-held'; readonly at: Point }
  /** It holds off the next hit again. */
  | { readonly type: 'armor-ready'; readonly at: Point }
  | { readonly type: 'ware-bought'; readonly at: Point; readonly content: Ware['content'] }
  /** Not enough coins. */
  | { readonly type: 'ware-refused'; readonly at: Point }
  | { readonly type: 'spell-cast'; readonly staff: StaffKind }
  | { readonly type: 'spell-ended'; readonly staff: StaffKind; readonly at: Point }
  /** The spell of a complete wizard reaches further than usual. */
  | { readonly type: 'spell-spread'; readonly staff: StaffKind; readonly at: Point }
  | { readonly type: 'monster-bound'; readonly at: Point; readonly by: BondKind }
  | { readonly type: 'player-splashed'; readonly at: Point }
  | { readonly type: 'water-frozen'; readonly at: Point }
  | { readonly type: 'bush-grown'; readonly at: Point }
  | { readonly type: 'block-pushed'; readonly at: Point }
  | { readonly type: 'gate-opened'; readonly at: Point; readonly by: Gate['opens']['by'] }
  | { readonly type: 'chest-opened'; readonly at: Point; readonly content: Treasure }
  | { readonly type: 'goods-collected'; readonly at: Point; readonly kind: LooseKind }
  | { readonly type: 'talk-started'; readonly part: Talk['part'] | Tale['part'] | Tip['part'] }
  | { readonly type: 'quest-solved'; readonly at: Point; readonly reward: Reward }
  /** No water in reach. */
  | { readonly type: 'rod-swung' }
  | { readonly type: 'rod-cast'; readonly at: Point }
  | { readonly type: 'float-landed'; readonly at: Point }
  | { readonly type: 'float-nudged'; readonly at: Point }
  | { readonly type: 'fish-bit'; readonly at: Point }
  | { readonly type: 'fish-escaped'; readonly at: Point }
  | { readonly type: 'line-pulled-in'; readonly at: Point }
  | { readonly type: 'net-swung' }
  | { readonly type: 'species-caught'; readonly at: Point; readonly species: string; readonly isNew: boolean }
  | { readonly type: 'basket-sold'; readonly at: Point; readonly coins: number }
  | { readonly type: 'collection-rewarded'; readonly at: Point; readonly reward: Reward }
  | {
      readonly type: 'deed-done';
      readonly deed: string;
      readonly at: Point;
      /** `wake` means somebody is no longer made of stone. */
      readonly how: 'talk' | 'wake' | 'victory' | 'visit' | 'curse';
    }
  | { readonly type: 'floor-cracked'; readonly at: Point }
  | { readonly type: 'player-fell' }
  /** `drop` means a room further down, otherwise the entrance of the scene. */
  /** `above` is a room further down, a discovery. */
  | { readonly type: 'player-landed'; readonly from: 'above' | 'hole' | 'water' }
  | { readonly type: 'player-hurt' }
  | { readonly type: 'player-fainted' }
  | { readonly type: 'door-used' }
  /** The heart container of a boss. */
  | { readonly type: 'trophy-collected'; readonly at: Point }
  | { readonly type: 'portal-opened'; readonly at: Point }
  /** `at` is where the player arrives. */
  | { readonly type: 'portal-used'; readonly at: Point }
  | { readonly type: 'stairs-used'; readonly to: 'up' | 'down' };

/** Intermediate result of the partial steps. */
export interface StepResult {
  readonly state: GameState;
  readonly events: readonly GameEvent[];
}
