import { DUNGEONS } from '../world/dungeons';
import type { MonsterKind } from '../../core/place';
import autumnUrl from './music/autumn.ogg';
import caveUrl from './music/cave.ogg';
import coastUrl from './music/coast.ogg';
import desertUrl from './music/desert.ogg';
import forestUrl from './music/forest.ogg';
import meadowUrl from './music/meadow.ogg';
import mountainsUrl from './music/mountains.ogg';
import shaker3EighthsUrl from './music/shaker-3-eighths.wav';
import shaker4EighthsUrl from './music/shaker-4-eighths.wav';
import shaker4SixteenthsUrl from './music/shaker-4-sixteenths.wav';
import snowUrl from './music/snow.ogg';
import templeUrl from './music/temple.ogg';
import villageUrl from './music/village.ogg';
import arrowStoppedUrl from './sounds/arrow-stopped.ogg';
import batUrl from './sounds/bat.wav';
import blastUrl from './sounds/blast.wav';
import blockUrl from './sounds/block.ogg';
import bowUrl from './sounds/bow.wav';
import clangUrl from './sounds/clang.wav';
import coinUrl from './sounds/coin.wav';
import coinsUrl from './sounds/coins.wav';
import cluck1Url from './sounds/cluck-1.wav';
import cluck2Url from './sounds/cluck-2.wav';
import crackUrl from './sounds/crack.wav';
import creakUrl from './sounds/creak.wav';
import crowUrl from './sounds/crow.wav';
import crumbleUrl from './sounds/crumble.wav';
import rattlerUrl from './sounds/rattler.wav';
import crabUrl from './sounds/crab.ogg';
import doorUrl from './sounds/door.wav';
import earthUrl from './sounds/earth.wav';
import emberUrl from './sounds/ember.wav';
import fallUrl from './sounds/fall.wav';
import fireUrl from './sounds/fire.wav';
import floeUrl from './sounds/floe.wav';
import splashUrl from './sounds/splash.wav';
import frostlingUrl from './sounds/frostling.ogg';
import fullHeartUrl from './sounds/full-heart.wav';
import gateUrl from './sounds/gate.ogg';
import goodsUrl from './sounds/goods.wav';
import heartUrl from './sounds/heart.wav';
import iceUrl from './sounds/ice.wav';
import keyUrl from './sounds/key.wav';
import leverUrl from './sounds/lever.ogg';
import liftUrl from './sounds/lift.wav';
import lockUrl from './sounds/lock.ogg';
import logUrl from './sounds/log.ogg';
import monsterDefeatedUrl from './sounds/monster-defeated.wav';
import monsterHitUrl from './sounds/monster-hit.wav';
import playerFaintedUrl from './sounds/player-fainted.wav';
import playerHurtUrl from './sounds/player-hurt.wav';
import rustleUrl from './sounds/rustle.wav';
import scorpionUrl from './sounds/scorpion.ogg';
import shatterUrl from './sounds/shatter.wav';
import slimeUrl from './sounds/slime.wav';
import solvedUrl from './sounds/solved.wav';
import puzzleUrl from './sounds/puzzle.wav';
import stonelingUrl from './sounds/stoneling.ogg';
import sword1Url from './sounds/sword-1.wav';
import sword2Url from './sounds/sword-2.wav';
import sword3Url from './sounds/sword-3.wav';
import rewardUrl from './sounds/reward.wav';
import talkUrl from './sounds/talk.wav';

export interface AudioClip {
  readonly url: string;
  /** Evens out recordings of different loudness. 1 is unchanged. */
  readonly volume: number;
  /** Waits so many seconds, so that it does not drown in a louder sound of the same event. */
  readonly delay?: number;
}

export interface MusicClip extends AudioClip {
  /** Beats in the whole loop. The first bar starts with the file. */
  readonly beats: number;
  /** Shaker that joins in combat. Its bar must fit the music. */
  readonly shaker: ShakerName;
}

/**
 * One bar of a quiet, quick shaker. It gives combat its pace while the music itself never changes.
 * All of them shake four to seven times per second, whatever the tempo of the music.
 */
export const SHAKERS = {
  threeEighths: { url: shaker3EighthsUrl, volume: 0.3, bar: 3 },
  fourEighths: { url: shaker4EighthsUrl, volume: 0.3, bar: 4 },
  fourSixteenths: { url: shaker4SixteenthsUrl, volume: 0.3, bar: 4 },
} as const satisfies Record<string, AudioClip & { readonly bar: number }>;

export type ShakerName = keyof typeof SHAKERS;

/** Music loops and is loaded only when needed. */
export const MUSIC = {
  meadow: { url: meadowUrl, volume: 0.22, beats: 192, shaker: 'fourEighths' },
  coast: { url: coastUrl, volume: 0.26, beats: 80, shaker: 'fourSixteenths' },
  forest: { url: forestUrl, volume: 0.22, beats: 144, shaker: 'fourSixteenths' },
  mountains: { url: mountainsUrl, volume: 0.3, beats: 128, shaker: 'fourSixteenths' },
  snow: { url: snowUrl, volume: 0.6, beats: 132, shaker: 'threeEighths' },
  desert: { url: desertUrl, volume: 1.9, beats: 164, shaker: 'fourSixteenths' },
  autumn: { url: autumnUrl, volume: 0.28, beats: 128, shaker: 'fourSixteenths' },
  village: { url: villageUrl, volume: 0.25, beats: 192, shaker: 'fourSixteenths' },
  cave: { url: caveUrl, volume: 0.26, beats: 128, shaker: 'fourSixteenths' },
  temple: { url: templeUrl, volume: 0.25, beats: 128, shaker: 'fourSixteenths' },
} as const satisfies Record<string, MusicClip>;

export type MusicName = keyof typeof MUSIC;

export const MUSIC_TIMING = {
  fadeSeconds: 1.2,
  /** The shaker comes quickly and leaves slowly, so a short escape is barely audible. */
  shakerInSeconds: 0.6,
  shakerOutSeconds: 2.5,
  /** How long combat lingers. Otherwise the music would flip on every short escape. */
  battleLingerSeconds: 3,
} as const;

/** Music of a place. Applies to all scenes missing from `SCENE_MUSIC`. */
const PLACE_MUSIC: Readonly<Partial<Record<string, MusicName>>> = {
  overworld: 'meadow',
  snow: 'snow',
  desert: 'desert',
  autumn: 'autumn',
  'crystal-cave': 'cave',
  'smugglers-tunnel': 'cave',
  'dye-cellar': 'cave',
  ...Object.fromEntries(Object.keys(DUNGEONS).map((id) => [id, 'cave'])),
  'ice-temple': 'temple',
  'sand-temple': 'temple',
  castle: 'mountains',
};

const SCENE_MUSIC: Readonly<Partial<Record<string, MusicName>>> = {
  village: 'village',
  'snow-village': 'village',
  'caravan-camp': 'village',
  'autumn-hamlet': 'village',
  'north-forest': 'forest',
  'deep-forest': 'forest',
  'mountain-lake': 'mountains',
  waterfall: 'mountains',
  'castle-moat': 'mountains',
  'fishing-bay': 'coast',
  'river-mouth': 'coast',
  'cliff-beach': 'coast',
};

/** The main menu sounds as safe as a village. */
export const TITLE_MUSIC: MusicName = 'village';

/** Houses sound like a village. */
export function musicFor(place: string, scene: string): MusicName {
  return SCENE_MUSIC[scene] ?? PLACE_MUSIC[place] ?? 'village';
}

export const SOUNDS = {
  sword1: { url: sword1Url, volume: 0.45 },
  sword2: { url: sword2Url, volume: 0.45 },
  sword3: { url: sword3Url, volume: 0.45 },
  bow: { url: bowUrl, volume: 0.5 },
  fire: { url: fireUrl, volume: 0.35 },
  blast: { url: blastUrl, volume: 0.4 },
  ice: { url: iceUrl, volume: 0.2 },
  splash: { url: splashUrl, volume: 0.4 },
  floe: { url: floeUrl, volume: 0.1 },
  earth: { url: earthUrl, volume: 0.3 },
  arrowStopped: { url: arrowStoppedUrl, volume: 0.45 },
  clang: { url: clangUrl, volume: 0.45 },
  monsterHit: { url: monsterHitUrl, volume: 0.28 },
  monsterDefeated: { url: monsterDefeatedUrl, volume: 0.18 },
  playerHurt: { url: playerHurtUrl, volume: 0.45 },
  playerFainted: { url: playerFaintedUrl, volume: 0.25 },
  coin: { url: coinUrl, volume: 0.26 },
  coins: { url: coinsUrl, volume: 0.25 },
  heart: { url: heartUrl, volume: 0.18 },
  fullHeart: { url: fullHeartUrl, volume: 0.15 },
  key: { url: keyUrl, volume: 0.28 },
  lever: { url: leverUrl, volume: 0.6 },
  lock: { url: lockUrl, volume: 0.8 },
  gate: { url: gateUrl, volume: 0.6 },
  block: { url: blockUrl, volume: 0.5 },
  rustle: { url: rustleUrl, volume: 0.3 },
  shatter: { url: shatterUrl, volume: 0.4 },
  lift: { url: liftUrl, volume: 0.14 },
  solved: { url: solvedUrl, volume: 0.2 },
  // The gate is loudest at the beginning.
  puzzle: { url: puzzleUrl, volume: 0.3, delay: 0.3 },
  door: { url: doorUrl, volume: 0.6 },
  crack: { url: crackUrl, volume: 0.6 },
  crumble: { url: crumbleUrl, volume: 0.3 },
  rattler: { url: rattlerUrl, volume: 0.25 },
  cluck1: { url: cluck1Url, volume: 0.35 },
  cluck2: { url: cluck2Url, volume: 0.35 },
  // It announces the flock after the frightened hen.
  crow: { url: crowUrl, volume: 0.35, delay: 0.15 },
  creak: { url: creakUrl, volume: 0.35 },
  fall: { url: fallUrl, volume: 0.28 },
  talk: { url: talkUrl, volume: 0.16 },
  goods: { url: goodsUrl, volume: 0.3 },
  reward: { url: rewardUrl, volume: 0.3 },
  slime: { url: slimeUrl, volume: 0.6 },
  log: { url: logUrl, volume: 0.4 },
  crab: { url: crabUrl, volume: 0.9 },
  stoneling: { url: stonelingUrl, volume: 0.45 },
  bat: { url: batUrl, volume: 0.17 },
  frostling: { url: frostlingUrl, volume: 0.5 },
  scorpion: { url: scorpionUrl, volume: 1.1 },
  ember: { url: emberUrl, volume: 0.35 },
  // The bosses sound like their small relatives.
  treant: { url: logUrl, volume: 0.5 },
  golem: { url: stonelingUrl, volume: 0.55 },
  yeti: { url: frostlingUrl, volume: 0.6 },
  witch: { url: earthUrl, volume: 0.4 },
  hermit: { url: crabUrl, volume: 1 },
  engine: { url: emberUrl, volume: 0.5 },
} as const satisfies Record<string, AudioClip> & Record<MonsterKind, AudioClip>;

export type SoundName = keyof typeof SOUNDS;
