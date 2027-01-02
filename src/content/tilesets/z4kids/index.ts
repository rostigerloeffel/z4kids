import type { CostumeKind, CostumePiece, CostumeSlot, Direction, GearKind, GoodsKind, ItemKind, MonsterKind, ObstacleKind, Point, Rarity, ShieldKind, Ware, WeaponKind } from '../../../core/place';
import type { InsectId, Landscape } from '../../insects';
import type { Habitat, SpeciesId } from '../../species';
import type { Sheet } from '../armm1998';
import autumnUrl from './autumn.png';
import breakablesUrl from './breakables.png';
import bestiaryUrl from './bestiary.png';
import bossesUrl from './bosses.png';
import bridgesUrl from './bridges.png';
import bubbleUrl from './bubble.png';
import castleUrl from './castle.png';
import catchesUrl from './catches.png';
import cartsUrl from './carts.png';
import cavernUrl from './cavern.png';
import costumeHatsSwingUrl from './costume-hats-swing.png';
import costumeHatsUrl from './costume-hats.png';
import costumeTopsSwingUrl from './costume-tops-swing.png';
import costumeTopsUrl from './costume-tops.png';
import costumeTrousersSwingUrl from './costume-trousers-swing.png';
import costumeTrousersUrl from './costume-trousers.png';
import costumesUrl from './costumes.png';
import crystalUrl from './crystal.png';
import desertUrl from './desert.png';
import figuresUrl from './figures.png';
import fishingUrl from './fishing.png';
import flamesUrl from './flames.png';
import furnitureUrl from './furniture.png';
import gatesUrl from './gates.png';
import gearUrl from './gear.png';
import goodsUrl from './goods.png';
import grottoUrl from './grotto.png';
import hallUrl from './hall.png';
import iceUrl from './ice.png';
import iceTempleUrl from './icetemple.png';
import insectsUrl from './insects.png';
import itemsUrl from './items.png';
import lettersUrl from './letters.png';
import magicUrl from './magic.png';
import mapUrl from './map.png';
import menuUrl from './menu.png';
import mineUrl from './mine.png';
import monstersUrl from './monsters.png';
import padUrl from './pad.png';
import portalUrl from './portal.png';
import natureUrl from './nature.png';
import obstaclesUrl from './obstacles.png';
import ridersUrl from './riders.png';
import rootsUrl from './roots.png';
import sandstoneUrl from './sandstone.png';
import shotsUrl from './shots.png';
import snowUrl from './snow.png';
import weaponsUrl from './weapons.png';
import villageUrl from './village.png';
import stoneUrl from './stone.png';
import titleUrl from './title.png';
import titleCardsUrl from './title-cards.png';
import titleCloudsUrl from './title-clouds.png';
import titleFlagUrl from './title-flag.png';
import titleLandUrl from './title-land.png';
import titleLogoUrl from './title-logo.png';
import titleSkyUrl from './title-sky.png';
import touchBagUrl from './touch-bag.png';
import touchBombsUrl from './touch-bombs.png';
import touchBoomerangUrl from './touch-boomerang.png';
import touchHookUrl from './touch-hook.png';
import touchLanternUrl from './touch-lantern.png';
import swapHookUrl from './touch-swap-hook.png';
import swapLanternUrl from './touch-swap-lantern.png';
import touchBowUrl from './touch-bow.png';
import touchMutedUrl from './touch-muted.png';
import touchNetUrl from './touch-net.png';
import touchPadUrl from './touch-pad.png';
import touchRodUrl from './touch-rod.png';
import touchSoundUrl from './touch-sound.png';
import touchEarthUrl from './touch-staff-earth.png';
import touchFireUrl from './touch-staff-fire.png';
import touchIceUrl from './touch-staff-ice.png';
import swapBombsUrl from './touch-swap-bombs.png';
import swapBoomerangUrl from './touch-swap-boomerang.png';
import swapBowUrl from './touch-swap-bow.png';
import swapEarthUrl from './touch-swap-earth.png';
import swapFireUrl from './touch-swap-fire.png';
import swapIceUrl from './touch-swap-ice.png';
import swapNetUrl from './touch-swap-net.png';
import swapRodUrl from './touch-swap-rod.png';
import touchSwordUrl from './touch-sword.png';
import touchLongswordUrl from './touch-longsword.png';
import touchHammerUrl from './touch-hammer.png';
import touchAxeUrl from './touch-axe.png';

export const SHEETS = {
  /** Recolored versions of `overworld` with the same frame numbers. */
  snow: { key: 'snow', url: snowUrl, frameWidth: 16, frameHeight: 16 },
  desert: { key: 'desert', url: desertUrl, frameWidth: 16, frameHeight: 16 },
  autumn: { key: 'autumn', url: autumnUrl, frameWidth: 16, frameHeight: 16 },
  /** Dungeon themes: `cave` in other colors with the same frame numbers, plus ledges, stairs, paving. */
  mine: { key: 'mine', url: mineUrl, frameWidth: 16, frameHeight: 16 },
  grotto: { key: 'grotto', url: grottoUrl, frameWidth: 16, frameHeight: 16 },
  roots: { key: 'roots', url: rootsUrl, frameWidth: 16, frameHeight: 16 },
  ice: { key: 'ice', url: iceUrl, frameWidth: 16, frameHeight: 16 },
  icetemple: { key: 'icetemple', url: iceTempleUrl, frameWidth: 16, frameHeight: 16 },
  castle: { key: 'castle', url: castleUrl, frameWidth: 16, frameHeight: 16 },
  /** The rooms of the castle where people live, drawn by `scripts/draw-hall.mjs`. */
  hall: { key: 'hall', url: hallUrl, frameWidth: 16, frameHeight: 16 },
  sandstone: { key: 'sandstone', url: sandstoneUrl, frameWidth: 16, frameHeight: 16 },
  crystal: { key: 'crystal', url: crystalUrl, frameWidth: 16, frameHeight: 16 },
  /** Wooden bridges with railings and beams on the banks. 16 columns. */
  bridges: { key: 'bridges', url: bridgesUrl, frameWidth: 16, frameHeight: 16 },
  /** Decoration for dungeons. 16 columns. */
  cavern: { key: 'cavern', url: cavernUrl, frameWidth: 16, frameHeight: 16 },
  /** What fills the houses, drawn by `scripts/draw-furniture.mjs`. 16 columns. */
  furniture: { key: 'furniture', url: furnitureUrl, frameWidth: 16, frameHeight: 16 },
  /** Torches and candlesticks that burn, drawn by `scripts/draw-flames.mjs`. 4 columns. */
  flames: { key: 'flames', url: flamesUrl, frameWidth: 16, frameHeight: 16 },
  /** Houses with colored roofs, shed, hens, flowers, drawn by `scripts/draw-village.mjs`. 16 columns. */
  village: { key: 'village', url: villageUrl, frameWidth: 16, frameHeight: 16 },
  /** The same file for the weathercock, which is two tiles high, see `VANE_FRAMES`. */
  vanes: { key: 'vanes', url: villageUrl, frameWidth: 16, frameHeight: 32 },
  /** Grass to cut and what remains of bushes, grass, pots and crates. 5 columns, see `BREAKABLE_ROWS`. The sixth row is for the feet. */
  breakables: { key: 'breakables', url: breakablesUrl, frameWidth: 16, frameHeight: 16 },
  /** One monster kind per row with two pictures. The shadow is part of them. */
  monsters: { key: 'monsters', url: monstersUrl, frameWidth: 24, frameHeight: 24 },
  /** One boss per row. Four pictures per phase: two steps, winding up, helpless. */
  bosses: { key: 'bosses', url: bossesUrl, frameWidth: 48, frameHeight: 48 },
  /** Portraits for the monster book and below them their dark outlines, drawn by `scripts/draw-bestiary.mjs`. 16 columns. */
  bestiary: { key: 'bestiary', url: bestiaryUrl, frameWidth: 24, frameHeight: 24 },
  /** The same file on a 16 pixel grid for the symbols in its last row, see `BESTIARY_FRAMES` and `HAUNT_FRAMES`. */
  haunts: { key: 'haunts', url: bestiaryUrl, frameWidth: 16, frameHeight: 16 },
  /** The train, drawn by `scripts/draw-carts.mjs`. */
  carts: { key: 'carts', url: cartsUrl, frameWidth: 32, frameHeight: 32 },
  riders: { key: 'riders', url: ridersUrl, frameWidth: 48, frameHeight: 60 },
  /** The way out behind a boss, four pictures of one turn, drawn by `scripts/draw-portal.mjs`. */
  portal: { key: 'portal', url: portalUrl, frameWidth: 32, frameHeight: 32 },
  /** What the bosses throw. */
  shots: { key: 'shots', url: shotsUrl, frameWidth: 16, frameHeight: 16 },
  /** More people, in the layout of `villagers`: Lina, witch, knight, dog, kettle. */
  figures: { key: 'figures', url: figuresUrl, frameWidth: 16, frameHeight: 32 },
  /** Everybody from `villagers` and `figures` in stone. Per direction with open and closed eyes. 8 columns. */
  stone: { key: 'stone', url: stoneUrl, frameWidth: 16, frameHeight: 32 },
  /** Weapons, gates, block, lamps, HUD. 16 columns. */
  items: { key: 'items', url: itemsUrl, frameWidth: 16, frameHeight: 16 },
  /** Barred gates, two tiles high, see `gateFrame`. */
  gates: { key: 'gates', url: gatesUrl, frameWidth: 16, frameHeight: 32 },
  /** Icons of the other gear and what flies or lies around of it. 16 columns. */
  gear: { key: 'gear', url: gearUrl, frameWidth: 16, frameHeight: 16 },
  /** The hero swinging the weapons and staffs of `SWING_ROWS`. 24 columns, see `swingFrames`. */
  weapons: { key: 'weapons', url: weaponsUrl, frameWidth: 64, frameHeight: 64 },
  /** What blocks a way, see `OBSTACLE_FRAMES`. 16 columns. */
  obstacles: { key: 'obstacles', url: obstaclesUrl, frameWidth: 16, frameHeight: 16 },
  /** The same file on a 32 pixel grid for the notched trees. */
  trees: { key: 'trees', url: obstaclesUrl, frameWidth: 32, frameHeight: 32 },
  /** The same file as `gear` for posts and crystals, which are two tiles high. */
  posts: { key: 'posts', url: gearUrl, frameWidth: 16, frameHeight: 32 },
  /** Staffs, spells and what they do to the world. 16 columns. */
  magic: { key: 'magic', url: magicUrl, frameWidth: 16, frameHeight: 16 },
  /** Fir and cacti. 6 columns. */
  nature: { key: 'nature', url: natureUrl, frameWidth: 16, frameHeight: 16 },
  /** Pieces of costumes: one row per place, one column per costume. Below stand and sign of the shop. */
  costumes: { key: 'costumes', url: costumesUrl, frameWidth: 16, frameHeight: 16 },
  /** Costumes over the hero in `character.png` of `armm1998`, one frame per costume with all of his pictures. */
  costumeHats: { key: 'costume-hats', url: costumeHatsUrl, frameWidth: 272, frameHeight: 256 },
  costumeTops: { key: 'costume-tops', url: costumeTopsUrl, frameWidth: 272, frameHeight: 256 },
  costumeTrousers: { key: 'costume-trousers', url: costumeTrousersUrl, frameWidth: 272, frameHeight: 256 },
  /** The same over the middle 48 x 48 pixels of every picture in `weapons`. */
  costumeHatsSwing: { key: 'costume-hats-swing', url: costumeHatsSwingUrl, frameWidth: 1152, frameHeight: 336 },
  costumeTopsSwing: { key: 'costume-tops-swing', url: costumeTopsSwingUrl, frameWidth: 1152, frameHeight: 336 },
  costumeTrousersSwing: { key: 'costume-trousers-swing', url: costumeTrousersSwingUrl, frameWidth: 1152, frameHeight: 336 },
  /** Goods, in the order of `GOODS_FRAMES`. */
  goods: { key: 'goods', url: goodsUrl, frameWidth: 16, frameHeight: 16 },
  /** Empty speech bubble with room for one of the goods. */
  bubble: { key: 'bubble', url: bubbleUrl, frameWidth: 24, frameHeight: 24 },
  /**
   * Everything that can be caught, looking to the left. 16 columns: fish, their dark outlines, insects, their outlines,
   * see `catchFrames`.
   */
  catches: { key: 'catches', url: catchesUrl, frameWidth: 24, frameHeight: 24 },
  /** Float, rings, jumping fish and the symbols of the waters. 16 columns, see `FISHING_FRAMES`. */
  fishing: { key: 'fishing', url: fishingUrl, frameWidth: 16, frameHeight: 16 },
  /** The same file on a 32 pixel grid: shadows under water and the rod in the hand, see `SHADOW_FRAMES` and `HELD_RODS`. */
  angling: { key: 'angling', url: fishingUrl, frameWidth: 32, frameHeight: 32 },
  /** Insects in the world, symbols of the landscapes and the shadow in flight. 16 columns, see `insectFrames`. */
  insects: { key: 'insects', url: insectsUrl, frameWidth: 16, frameHeight: 16 },
  /** The same file on a 32 pixel grid: the net in the hand, see `HELD_NETS`. */
  netting: { key: 'netting', url: insectsUrl, frameWidth: 32, frameHeight: 32 },
  /** Places and panels of the inventory. */
  menu: { key: 'menu', url: menuUrl, frameWidth: 24, frameHeight: 24 },
  /** Symbols of the map, drawn by `scripts/draw-map.mjs`, see `MAP_FRAMES`. */
  map: { key: 'map', url: mapUrl, frameWidth: 16, frameHeight: 16 },
  /** Buttons of a gamepad, drawn by `scripts/draw-pad.mjs`, see `PAD_FRAMES`. */
  pad: { key: 'pad', url: padUrl, frameWidth: 16, frameHeight: 16 },
  /** The name of the game, drawn by `scripts/draw-title.mjs`. */
  logo: { key: 'logo', url: titleUrl, frameWidth: 120, frameHeight: 38 },
  /** The same file on a 16 pixel grid for the symbols of the title, see `TITLE_FRAMES`. */
  title: { key: 'title', url: titleUrl, frameWidth: 16, frameHeight: 16 },
  largeLogo: { key: 'large-logo', url: titleLogoUrl, frameWidth: 208, frameHeight: 62 },
  /** Picture of the main menu in layers, see `PANORAMA`. They repeat sideways. */
  titleSky: { key: 'title-sky', url: titleSkyUrl, frameWidth: 16, frameHeight: 320 },
  titleClouds: { key: 'title-clouds', url: titleCloudsUrl, frameWidth: 640, frameHeight: 96 },
  titleLand: { key: 'title-land', url: titleLandUrl, frameWidth: 640, frameHeight: 368 },
  titleFlag: { key: 'title-flag', url: titleFlagUrl, frameWidth: 16, frameHeight: 16 },
  /** Cards of the saved games, see `CARD_FRAMES`. */
  titleCards: { key: 'title-cards', url: titleCardsUrl, frameWidth: 24, frameHeight: 24 },
  /** White font with umlauts for tinting, left-aligned. 16 columns, see `LETTERS`. */
  letters: { key: 'letters', url: lettersUrl, frameWidth: 8, frameHeight: 16 },
} as const satisfies Record<string, Sheet>;

export const CAVE_SHEETS = ['mine', 'grotto', 'roots', 'ice', 'icetemple', 'sandstone', 'crystal', 'castle', 'hall'] as const;
export type CaveSheet = (typeof CAVE_SHEETS)[number];

/** Frames in every sheet of `CAVE_SHEETS`. */
export const CAVE_FRAMES = {
  /** Floor shortly before it breaks away. */
  breaking: 23,
  hole: 17,
} as const;

/** Hole in the ground outside, in `village`. */
export const SHAFT_FRAME = 249;

/** Row in `breakables` per land. Pots and crates have their own pieces. */
const BREAKABLE_ROWS: Readonly<Partial<Record<string, number>>> = { overworld: 0, snow: 1, desert: 2, autumn: 3, pot: 4, crate: 6 };

/** Tuft, stubble, the picture sequence of the flying pieces and the blades in front of the feet. */
export function breakableFrames(row: string): {
  readonly tuft: number;
  readonly stubble: number;
  readonly pieces: readonly number[];
  readonly feet: number;
} {
  const land = BREAKABLE_ROWS[row] ?? 0;
  const first = 5 * land;
  return { tuft: first, stubble: first + 1, pieces: [first + 2, first + 3, first + 4], feet: 25 + land };
}

export function tuftFrames(): number[] {
  return Object.keys(BREAKABLE_ROWS).map((row) => breakableFrames(row).tuft);
}

export const GOODS_FRAMES: Readonly<Record<GoodsKind, number>> = {
  fish: 0,
  apple: 1,
  flower: 2,
  mushroom: 3,
  shell: 4,
  egg: 5,
  date: 6,
  herb: 7,
  ball: 8,
  crown: 9,
  float: 14,
  pencil: 15,
  heartleaf: 11,
  fireflower: 12,
  springdrop: 13,
};

const CATCH_COLUMNS: Readonly<Record<SpeciesId, number>> = {
  trout: 0, perch: 1, salmon: 2, pike: 3, carp: 4, catfish: 5, boot: 6, herring: 7, plaice: 8, octopus: 9,
  pufferfish: 10, goldfish: 11, eel: 12, icefish: 13, lanternfish: 14,
};

/** Frames from `catches`: the picture and the outline for what is still missing. */
export function catchFrames(id: SpeciesId | InsectId): { readonly picture: number; readonly outline: number } {
  const picture = isInsectId(id) ? 32 + INSECT_COLUMNS[id] : CATCH_COLUMNS[id];
  return { picture, outline: picture + 16 };
}

/** The same in `catches` and `insects`. */
const INSECT_COLUMNS: Readonly<Record<InsectId, number>> = {
  brimstone: 0, ladybird: 1, grasshopper: 2, bumblebee: 3, swallowtail: 4, blue: 5, dragonfly: 6, 'dung-beetle': 7,
  'stag-beetle': 8, firefly: 9, cricket: 10, moth: 11, 'painted-lady': 12, 'gold-beetle': 13, 'leaf-insect': 14,
};

function isInsectId(id: SpeciesId | InsectId): id is InsectId {
  return Object.hasOwn(INSECT_COLUMNS, id);
}

/**
 * Frames from `insects`, looking to the left, mirrored for the other direction. Two wing beats for the flight,
 * the first of them is also the twitch of a startled one.
 */
export function insectFrames(id: InsectId): { readonly rest: number; readonly wings: readonly [number, number] } {
  const column = INSECT_COLUMNS[id];
  return { rest: column, wings: [16 + column, 32 + column] };
}

/** The feet of a resting insect, in pixels from the top of its frame. Flying ones are centered. */
export const INSECT_FEET = 13;

/** Frames from `insects`. */
export const NET_FRAMES = {
  /** On the ground below whatever flies. */
  shadow: 15,
  /** The item key on the touch screen with the net on it. */
  netKey: 54,
} as const;

/** Symbols of the landscapes, from `insects`. */
export const LANDSCAPE_FRAMES: Readonly<Record<Landscape, number>> = { meadow: 48, forest: 49, shore: 50, autumn: 51, desert: 52, cavern: 53 };

/** What stands for insects in speech bubbles and texts, from `insects`. */
export const INSECT_SIGN = 55;

/** Frames from `fishing`. */
export const FISHING_FRAMES = {
  /** On the water, nudged and pulled under. The water line is 3 pixels below the middle. */
  float: 0,
  nudged: 1,
  sunk: 2,
  /** Grows and fades, for fish close to the surface. */
  ring: [3, 4, 5, 6],
  splash: [7, 8, 9],
  /** Out of the water, in the air and in again, from left to right. */
  jump: [10, 11, 12],
  /** The item key on the touch screen with the rod on it. */
  rodKey: 24,
  /** Empty, for the pause in between. */
  calm: 23,
} as const;

/** The float without the rings around it, for the flight. */
export const FLOAT_BODY = { x: 5, y: 3, width: 5, height: 7 } as const;

/** Symbols of the waters, from `fishing`. */
export const WATER_FRAMES: Readonly<Record<Habitat, number>> = { river: 16, lake: 17, sea: 18, ice: 19, oasis: 20, cave: 21 };

/**
 * Two beats of the tail from `angling`, centered. `side` swims to the right and `down` downwards,
 * the other two directions are mirrored.
 */
export const SHADOW_FRAMES: Readonly<Record<Rarity, { readonly side: readonly [number, number]; readonly down: readonly [number, number] }>> = {
  common: { side: [8, 9], down: [16, 17] },
  uncommon: { side: [10, 11], down: [18, 19] },
  rare: { side: [12, 13], down: [20, 21] },
};

interface HeldRod {
  /** From `angling`. */
  readonly frame: number;
  readonly isFlipped?: boolean;
  /** Center of the picture, counted from the position of the hero. */
  readonly x: number;
  readonly y: number;
  /** Where the line starts, counted from the same position. */
  readonly tip: Point;
}

/**
 * The rod in the hand while the line is out, `raised` for casting and pulling in, and `aside` during a talk,
 * leaning away from whoever stands in front.
 */
export const HELD_RODS: Readonly<Record<Direction | 'raised' | 'aside', HeldRod>> = {
  right: { frame: 24, x: 12, y: -8, tip: { x: 24, y: -17 } },
  left: { frame: 24, isFlipped: true, x: -12, y: -8, tip: { x: -24, y: -17 } },
  up: { frame: 25, x: 6, y: -11, tip: { x: 7, y: -24 } },
  down: { frame: 26, x: -4, y: 11, tip: { x: -5, y: 21 } },
  raised: { frame: 27, x: 5, y: -10, tip: { x: -1, y: -23 } },
  aside: { frame: 27, isFlipped: true, x: 8, y: -10, tip: { x: 13, y: -23 } },
};

interface HeldNet {
  /** From `netting`. */
  readonly frame: number;
  readonly isFlipped?: boolean;
  /** Center of the picture, counted from the position of the hero. */
  readonly x: number;
  readonly y: number;
}

/** The swing of the net in three pictures: lifted, halfway and out in front, where it catches. */
export const HELD_NETS: Readonly<Record<Direction, readonly [HeldNet, HeldNet, HeldNet]>> = {
  right: [{ frame: 16, x: 10, y: -14 }, { frame: 17, x: 17, y: -13 }, { frame: 18, x: 19, y: -2 }],
  left: [{ frame: 16, isFlipped: true, x: -10, y: -14 }, { frame: 17, isFlipped: true, x: -17, y: -13 }, { frame: 18, isFlipped: true, x: -19, y: -2 }],
  // From one side to the other
  up: [{ frame: 19, x: 12, y: -15 }, { frame: 20, x: 4, y: -16 }, { frame: 19, isFlipped: true, x: -12, y: -15 }],
  down: [{ frame: 21, isFlipped: true, x: -11, y: 14 }, { frame: 22, x: -3, y: 15 }, { frame: 21, x: 5, y: 14 }],
};

/** Check mark for what is already in the bag, from `goods`. */
export const CHECK_FRAME = 10;

/** Shadow on the ground below goods, from `goods`. */
export const GOODS_SHADOW_FRAME = 16;

/** Characters in frame order and their widths in pixels. */
export const LETTERS =
  "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzÄÖÜäöüß0123456789.,!?-:'";
export const LETTER_WIDTHS =
  '8777667666668866666888866866566566256385666644567554868665574656666662226422';

/** Rows of `bosses`. In `shots` their missiles are in the same order, only coal comes last. */
const BOSS_ROWS = { treant: 0, golem: 1, yeti: 2, witch: 3, hermit: 4, engine: 5 } as const;
export type BossKind = keyof typeof BOSS_ROWS;
const BOSS_POSES = { step: 0, windup: 2, open: 3 } as const;

export function hasBossLook(kind: MonsterKind): kind is BossKind {
  return Object.hasOwn(BOSS_ROWS, kind);
}

/** `step` is 0 or 1 and only matters while walking. */
export function bossFrame(kind: BossKind, phase: number, pose: keyof typeof BOSS_POSES, step = 0): number {
  return 8 * BOSS_ROWS[kind] + 4 * phase + BOSS_POSES[pose] + (pose === 'step' ? step : 0);
}

/** Last row of `bosses`: what they fall into. `melting` is glass that turns to sand again. */
export const BOSS_EXTRAS = { glassHeap: 48, melting: 49, chest: 62, peepingChest: 63 } as const;

/** The snowman after his first ball is gone, his head alone and a loose ball. */
export const SNOWMAN_FRAMES = { step: [56, 57], windup: 58, head: 59, ball: [60, 61] } as const;

/** Carts with glowing coal, two pictures. Add `upright` for a cart that drives up or down. */
export const CART_FRAMES = { full: [0, 1], upright: 3 } as const;

/** The engine in its cart. */
export const RIDER_FRAMES = { front: [0, 1], frontOpen: 2, side: 3, sideOpen: 4, back: 5 } as const;

/** Frame from `shots`, `undefined` for everybody who is not a boss. */
export function bossShotFrame(kind: MonsterKind): number | undefined {
  return hasBossLook(kind) ? BOSS_ROWS[kind] : undefined;
}

const DIRECTION_ORDER: readonly Direction[] = ['down', 'right', 'up', 'left'];

/** Row of a person: the first four in `villagers`, the others in `figures`. */
export function lookFrame(look: number, facing: Direction, step: number): { readonly sheet: 'villagers' | 'figures'; readonly frame: number } {
  const [sheet, row] = look < 4 ? (['villagers', look] as const) : (['figures', look - 4] as const);
  return { sheet, frame: 16 * row + 4 * DIRECTION_ORDER.indexOf(facing) + step };
}

/** The same person in stone. */
export function stoneFrame(look: number, facing: Direction, isBlinking: boolean): number {
  return 8 * look + 2 * DIRECTION_ORDER.indexOf(facing) + (isBlinking ? 1 : 0);
}

/** Frames from `monsters`. The log comes from `armm1998`. */
export const MONSTER_FRAMES: Readonly<Record<Exclude<MonsterKind, 'log' | BossKind>, readonly [number, number]>> = {
  slime: [0, 1],
  crab: [2, 3],
  stoneling: [4, 5],
  bat: [6, 7],
  frostling: [8, 9],
  scorpion: [10, 11],
  ember: [12, 13],
  rattler: [14, 15],
};

const PORTRAIT_COLUMNS: Readonly<Record<MonsterKind, number>> = {
  slime: 0, log: 1, crab: 2, stoneling: 3, bat: 4, frostling: 5, scorpion: 6, ember: 7, rattler: 8,
  treant: 9, hermit: 10, golem: 11, yeti: 12, engine: 13, witch: 14,
};

/** Frames from `bestiary`: the picture and the outline for whoever has never been defeated. */
export function portraitFrames(kind: MonsterKind): { readonly picture: number; readonly outline: number } {
  const picture = PORTRAIT_COLUMNS[kind];
  return { picture, outline: picture + 16 };
}

/** Frames from `haunts`. */
export const BESTIARY_FRAMES = { book: 72, star: 73, smallStar: 80 } as const;

/** Symbols of the places that no other book knows, from `haunts`. */
export const HAUNT_FRAMES = { mountains: 74, snow: 75, mine: 76, 'sand-temple': 77, 'ice-temple': 78, castle: 79 } as const;

/** What is left of a rattler until it gets up again, from `monsters`. */
export const HEAP_FRAME = 16;

const SWING_ROWS = { sword: 0, longsword: 1, hammer: 2, axe: 3, fire: 4, ice: 5, earth: 6 } as const;
export type SwingKind = keyof typeof SWING_ROWS;
const SWING_COLUMNS: Readonly<Record<Direction, number>> = { down: 0, up: 6, right: 12, left: 18 };
/**
 * Pictures of a swing, all equally long: drawing back, two of the stroke, the hit, its end, lowering the weapon.
 * Blades are fast, axe and hammer hang in the air for a moment and rest again where they hit.
 */
const BLADE_STEPS = [0, 1, 2, 3, 3, 4, 5];
const CHOP_STEPS = [0, 1, 1, 2, 3, 3, 4, 4, 5, 5];
/** A staff goes up only briefly, then it points ahead and its tip shines. */
const STAFF_STEPS = [0, 1, 2, 2, 3, 3];
const SWING_STEPS: Readonly<Record<SwingKind, readonly number[]>> = {
  sword: BLADE_STEPS,
  longsword: BLADE_STEPS,
  hammer: CHOP_STEPS,
  axe: CHOP_STEPS,
  fire: STAFF_STEPS,
  ice: STAFF_STEPS,
  earth: STAFF_STEPS,
};

/** Frames from `weapons`. */
export function swingFrames(kind: SwingKind, facing: Direction): number[] {
  const first = 24 * SWING_ROWS[kind] + SWING_COLUMNS[facing];
  return SWING_STEPS[kind].map((step) => first + step);
}

/** Buttons on the touch screen, outside the picture of the game. */
export const TOUCH_IMAGES = {
  pad: touchPadUrl,
  weapons: {
    sword: touchSwordUrl,
    longsword: touchLongswordUrl,
    hammer: touchHammerUrl,
    axe: touchAxeUrl,
  } satisfies Record<WeaponKind, string>,
  bag: touchBagUrl,
  items: {
    bow: touchBowUrl,
    bombs: touchBombsUrl,
    boomerang: touchBoomerangUrl,
    lantern: touchLanternUrl,
    hook: touchHookUrl,
    fire: touchFireUrl,
    ice: touchIceUrl,
    earth: touchEarthUrl,
    rod: touchRodUrl,
    net: touchNetUrl,
  } satisfies Record<ItemKind, string>,
  swaps: {
    bow: swapBowUrl,
    bombs: swapBombsUrl,
    boomerang: swapBoomerangUrl,
    lantern: swapLanternUrl,
    hook: swapHookUrl,
    fire: swapFireUrl,
    ice: swapIceUrl,
    earth: swapEarthUrl,
    rod: swapRodUrl,
    net: swapNetUrl,
  } satisfies Record<ItemKind, string>,
  sound: touchSoundUrl,
  muted: touchMutedUrl,
} as const;

/** Frames from `magic`. The ice beam is drawn pointing right. */
export const MAGIC_FRAMES = {
  /** For the HUD and the chest. */
  staff: { fire: 0, ice: 1, earth: 2 },
  swapKey: 7,
  /** The companion of the hero, wings up and down. */
  guide: [42, 43],
  /** The crystal in the castle as a goal. */
  crystal: 44,
  /** Torch that does not burn: its far rim, one tile up, and the bowl. The burning one is `PROPS.brazier`. */
  coldTorch: { rim: 9, bowl: 8 },
  spell: { fire: [16, 17], ice: [22, 23], earth: [27, 28] },
  burst: { fire: [18, 19, 20, 21], ice: [24, 25, 26], earth: [29, 30, 31] },
  floes: [32, 33, 34],
  bound: { ice: 35, earth: 36, stun: 40 },
} as const;

/**
 * Frame from `gates` for one of the tiles of a gate, given from left to right or from top to bottom.
 * The ends carry the posts.
 */
export function gateFrame(index: number, count: number, isUpright: boolean): number {
  const part = index === 0 ? 0 : index === count - 1 ? 2 : 1;
  return part + (isUpright ? 3 : 0);
}

/** Frames from `items`. Arrow and bow point to the right. */
export const ITEM_FRAMES = {
  arrow: 0,
  bow: 1,
  keyDoor: 3,
  block: 4,
  lampOff: 5,
  lampOn: 6,
  key: 7,
  sword: 8,
  poof: [9, 10, 11],
  spaceKey: 12,
  xKey: 13,
  muted: 14,
  swordKey: 15,
  bag: 16,
  enterKey: 17,
  /** Visible on white as well. */
  bowIcon: 18,
  woodShield: 19,
  metalShield: 20,
  coal: [21, 22],
  burningShield: [23, 24, 23, 24, 25, 9, 10],
} as const;

/** Frames from `gear`. */
export const GEAR_FRAMES = {
  bombs: 0,
  /** The spark on the fuse flickers. */
  fuse: [16, 17],
  /** Right before it bursts. */
  hotBomb: 18,
  boomerang: 1,
  /** One turn. */
  spinning: [19, 20, 21, 22],
  hammer: 2,
  axe: 3,
  longsword: 4,
  hook: 5,
  lantern: 6,
  mirrorShield: 7,
  rod: 10,
  /** The collection of everything caught with the rod. */
  book: 11,
  net: 32,
  /** The collection of everything caught with the net, a pad to draw in. */
  insectBook: 33,
  /** Small enough for the hand. */
  heldLantern: 25,
  /** Pointing right, one link of its chain and the grip that stays in the hand. */
  hookHead: 26,
  link: 27,
  hookGrip: 34,
  /** What the rattler throws. */
  mallet: [23, 24],
} as const;

/** From `posts`. */
export const POST_FRAME = 12;
/** Crystal without and with light in it. */
export const CRYSTAL_FRAMES = [13, 14] as const;

/** Turns of the weathercock from `vanes`: right, to the front, left and to the back. */
export const VANE_FRAMES = { tarnished: [80, 81, 82, 83], polished: [84, 85, 86, 87] } as const;

const HEN_POSES = { stand: 0, peck: 1, step: 2, flap: 3 } as const;

/** Frame from `village`, looking to the left. There are two kinds, and `beat` 0 or 1 only matters in the air. */
export function henFrame(kind: number, pose: keyof typeof HEN_POSES, beat = 0): number {
  return 192 + 5 * (kind % 2) + HEN_POSES[pose] + beat;
}
/** What a frightened hen loses, from `village`. */
export const FEATHER_FRAMES = [202, 203, 204] as const;

/** Paving in every cave sheet by row and column, and the edge above the abyss. */
export const FOOTBRIDGE_FRAMES = [[263, 264], [303, 304]] as const;
export const FOOTBRIDGE_EDGE = 18;
/** First of four frames by row and column: the paving runs out on the bank that lies on this side of the bridge. */
export const FOOTBRIDGE_BANKS = { north: 371, south: 375, west: 379, east: 383 } as const;
/** Outline of the stones beside the abyss. */
export const FOOTBRIDGE_OUTLINES = { west: 387, east: 388, north: 389 } as const;
/** Half of the edge, where the bank on this side covers the rest. */
export const FOOTBRIDGE_HALF_EDGES = { west: 390, east: 391 } as const;

/** Frames from `obstacles` in the order of the tiles of an obstacle. */
const OBSTACLE_FRAMES: Readonly<Record<ObstacleKind, readonly number[]>> = {
  boulder: [0, 1, 16, 17],
  peg: [3],
  'notched-tree': [32, 33, 48, 49],
  boards: [8, 24, 40],
};

/** The crown of a notched tree looks like the forest around it. */
const TREE_COLUMNS: Readonly<Partial<Record<string, number>>> = { autumn: 2, snow: 4 };

export function obstacleFrames(kind: ObstacleKind, land: string): readonly number[] {
  const shift = kind === 'notched-tree' ? (TREE_COLUMNS[land] ?? 0) : 0;
  return OBSTACLE_FRAMES[kind].map((frame) => frame + shift);
}

/** Notched tree as one picture, from `trees`. */
export const TREE_FRAME = 8;

/** What stays on the ground, from `obstacles`. */
export const REMAINS_FRAMES = {
  peg: 19,
  chips: 4,
  splinters: 41,
  /** Felled trunk from the left end to the right one. */
  trunk: [5, 6, 7],
} as const;

/** A single cracked stone, from `obstacles`. */
export const CRACKED_STONE = 2;

interface HeldShield {
  readonly sheet: 'items' | 'gear';
  readonly front: number;
  readonly side: number;
}

/** Shields on the arm: seen from the front and from the side. */
export const HELD_SHIELDS: Readonly<Record<ShieldKind, HeldShield>> = {
  wood: { sheet: 'items', front: 26, side: 27 },
  metal: { sheet: 'items', front: 28, side: 29 },
  mirror: { sheet: 'gear', front: 8, side: 9 },
};

/** Frames from `menu`. */
export const MENU_FRAMES = { key: 0, worn: 1, hollow: 2, cursor: 3, panel: 4 } as const;

/** Frames from `pad`: the four buttons under the right thumb with the one to press, and the one for menus. */
export const PAD_FRAMES = { use: 0, item: 1, swap: 2, bag: 3 } as const;

/** Frames from `map`: the button, a sign for every map, and the marks that stand on a tile. */
export const MAP_FRAMES = {
  map: 0,
  cave: 1,
  castle: 2,
  lands: { overworld: 3, desert: 4, snow: 5, autumn: 6 },
  hero: 7,
  chest: 8,
  lock: 9,
  entrance: 10,
  /** The marks for a map on which a tile is hardly larger than a pixel. */
  small: { chest: 11, lock: 12, entrance: 13 },
} as const;

/** Cards of saved games from `titleCards`. */
export const CARD_FRAMES = { saved: 0, chosen: 1, free: 2 } as const;

/** Row of `titleLand` where the meadow begins, and the colors that go on above the sky and below the land. */
export const PANORAMA = { ridge: 112, skyColor: 0x2c66b8, grassColor: 0x3abe41 } as const;

/** Frames from `title`. */
export const TITLE_FRAMES = { bin: 25, cross: 26, check: 27, home: 28 } as const;

/** Order of the costumes in all of their sheets. */
const COSTUME_COLUMNS: Readonly<Record<CostumeKind, number>> = { pirate: 0, knight: 1, ranger: 2, wizard: 3 };
const COSTUME_ROWS: Readonly<Record<CostumeSlot, number>> = { hat: 0, top: 1, trousers: 2 };

/** What a ware lies on, from `costumes`. */
export const STAND_FRAME = 12;
/** One more heart in its golden setting, from `costumes`. */
const CONTAINER_FRAME = 16;

/** Sheets with what is drawn over the hero, with and without a large weapon. */
/** They reach over the trousers, all other tops end below the belt. */
export const LONG_TOPS: readonly CostumeKind[] = ['pirate'];

export const COSTUME_LAYERS = {
  hat: { body: 'costumeHats', swing: 'costumeHatsSwing' },
  top: { body: 'costumeTops', swing: 'costumeTopsSwing' },
  trousers: { body: 'costumeTrousers', swing: 'costumeTrousersSwing' },
} as const satisfies Record<CostumeSlot, { readonly body: keyof typeof SHEETS; readonly swing: keyof typeof SHEETS }>;
/** Frame of the hats that covers the hair no hat leaves visible. */
export const UNDER_HAT = 4;

export function costumeColumn(kind: CostumeKind): number {
  return COSTUME_COLUMNS[kind];
}

/** Frame from `costumes`. */
export function costumeIcon(piece: CostumePiece): number {
  const [kind, slot] = piece.split('-') as [CostumeKind, CostumeSlot];
  return 4 * COSTUME_ROWS[slot] + COSTUME_COLUMNS[kind];
}

/** What stands for a thing in the inventory and beside the hearts. */
export const GEAR_ICONS: Readonly<Record<GearKind, { readonly sheet: 'items' | 'magic' | 'gear'; readonly frame: number }>> = {
  sword: { sheet: 'items', frame: ITEM_FRAMES.sword },
  longsword: { sheet: 'gear', frame: GEAR_FRAMES.longsword },
  hammer: { sheet: 'gear', frame: GEAR_FRAMES.hammer },
  axe: { sheet: 'gear', frame: GEAR_FRAMES.axe },
  wood: { sheet: 'items', frame: ITEM_FRAMES.woodShield },
  metal: { sheet: 'items', frame: ITEM_FRAMES.metalShield },
  mirror: { sheet: 'gear', frame: GEAR_FRAMES.mirrorShield },
  bow: { sheet: 'items', frame: ITEM_FRAMES.bowIcon },
  bombs: { sheet: 'gear', frame: GEAR_FRAMES.bombs },
  boomerang: { sheet: 'gear', frame: GEAR_FRAMES.boomerang },
  lantern: { sheet: 'gear', frame: GEAR_FRAMES.lantern },
  hook: { sheet: 'gear', frame: GEAR_FRAMES.hook },
  rod: { sheet: 'gear', frame: GEAR_FRAMES.rod },
  net: { sheet: 'gear', frame: GEAR_FRAMES.net },
  fire: { sheet: 'magic', frame: MAGIC_FRAMES.staff.fire },
  ice: { sheet: 'magic', frame: MAGIC_FRAMES.staff.ice },
  earth: { sheet: 'magic', frame: MAGIC_FRAMES.staff.earth },
};

/** What can be bought, the same wherever it is found. */
export function wareIcon(content: Ware['content']): { readonly sheet: 'costumes' | 'items' | 'magic' | 'gear'; readonly frame: number } {
  if (content.kind === 'gear') return GEAR_ICONS[content.gear];
  return { sheet: 'costumes', frame: content.kind === 'costume' ? costumeIcon(content.piece) : CONTAINER_FRAME };
}
