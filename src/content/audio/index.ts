import { DUNGEONS } from '../world/dungeons';
import type { MonsterKind } from '../../core/place';
import autumnUrl from './music/autumn.ogg';
import caveUrl from './music/cave.ogg';
import coastUrl from './music/coast.ogg';
import desertUrl from './music/desert.ogg';
import drums3Url from './music/drums-3.wav';
import drums4Url from './music/drums-4.wav';
import forestUrl from './music/forest.ogg';
import meadowUrl from './music/meadow.ogg';
import mountainsUrl from './music/mountains.ogg';
import snowUrl from './music/snow.ogg';
import templeUrl from './music/temple.ogg';
import villageUrl from './music/village.ogg';
import arrowStoppedUrl from './sounds/arrow-stopped.ogg';
import batUrl from './sounds/bat.wav';
import blockUrl from './sounds/block.ogg';
import bowUrl from './sounds/bow.wav';
import coinUrl from './sounds/coin.wav';
import coinsUrl from './sounds/coins.wav';
import crackUrl from './sounds/crack.wav';
import crabUrl from './sounds/crab.ogg';
import doorUrl from './sounds/door.wav';
import fallUrl from './sounds/fall.wav';
import frostlingUrl from './sounds/frostling.ogg';
import fullHeartUrl from './sounds/full-heart.wav';
import gateUrl from './sounds/gate.ogg';
import goodsUrl from './sounds/goods.wav';
import heartUrl from './sounds/heart.wav';
import keyUrl from './sounds/key.wav';
import leverUrl from './sounds/lever.ogg';
import lockUrl from './sounds/lock.ogg';
import logUrl from './sounds/log.ogg';
import monsterDefeatedUrl from './sounds/monster-defeated.wav';
import monsterHitUrl from './sounds/monster-hit.wav';
import playerFaintedUrl from './sounds/player-fainted.wav';
import playerHurtUrl from './sounds/player-hurt.wav';
import scorpionUrl from './sounds/scorpion.ogg';
import slimeUrl from './sounds/slime.wav';
import solvedUrl from './sounds/solved.wav';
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
}

export interface MusicClip extends AudioClip {
  /** Beats in the whole loop. The first bar starts with the file. */
  readonly beats: number;
  /** Beats per bar, selects the drums. */
  readonly bar: keyof typeof DRUMS;
}

/** One bar of quiet drums, joins the music of the place in combat. */
export const DRUMS = {
  3: { url: drums3Url, volume: 0.35 },
  4: { url: drums4Url, volume: 0.42 },
} as const satisfies Record<number, AudioClip>;

/** Music loops and is loaded only when needed. */
export const MUSIC = {
  meadow: { url: meadowUrl, volume: 0.22, beats: 192, bar: 4 },
  coast: { url: coastUrl, volume: 0.26, beats: 80, bar: 4 },
  forest: { url: forestUrl, volume: 0.22, beats: 144, bar: 4 },
  mountains: { url: mountainsUrl, volume: 0.3, beats: 128, bar: 4 },
  snow: { url: snowUrl, volume: 0.6, beats: 132, bar: 3 },
  desert: { url: desertUrl, volume: 1.9, beats: 164, bar: 4 },
  autumn: { url: autumnUrl, volume: 0.28, beats: 128, bar: 4 },
  village: { url: villageUrl, volume: 0.25, beats: 192, bar: 4 },
  cave: { url: caveUrl, volume: 0.26, beats: 128, bar: 4 },
  temple: { url: templeUrl, volume: 0.25, beats: 128, bar: 4 },
} as const satisfies Record<string, MusicClip>;

export type MusicName = keyof typeof MUSIC;

export const MUSIC_TIMING = {
  fadeSeconds: 1.2,
  /** In combat the music of the place continues a little faster, with drums. */
  battleTempo: 1.08,
  battleFadeSeconds: 0.8,
  /** How long combat lingers. Otherwise the music would flip on every short escape. */
  battleLingerSeconds: 3,
} as const;

/** Music of a place. Applies to all scenes missing from `SCENE_MUSIC`. */
const PLACE_MUSIC: Readonly<Partial<Record<string, MusicName>>> = {
  overworld: 'meadow',
  snow: 'snow',
  desert: 'desert',
  autumn: 'autumn',
  'castle-hall': 'mountains',
  'crystal-cave': 'cave',
  ...Object.fromEntries(Object.keys(DUNGEONS).map((id) => [id, 'cave'])),
  'ice-temple': 'temple',
  'sand-temple': 'temple',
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
  castle: 'mountains',
  'fishing-bay': 'coast',
  'river-mouth': 'coast',
  'cliff-beach': 'coast',
};

/** Houses sound like a village. */
export function musicFor(place: string, scene: string): MusicName {
  return SCENE_MUSIC[scene] ?? PLACE_MUSIC[place] ?? 'village';
}

export const SOUNDS = {
  sword1: { url: sword1Url, volume: 0.45 },
  sword2: { url: sword2Url, volume: 0.45 },
  sword3: { url: sword3Url, volume: 0.45 },
  bow: { url: bowUrl, volume: 0.5 },
  arrowStopped: { url: arrowStoppedUrl, volume: 0.45 },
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
  solved: { url: solvedUrl, volume: 0.2 },
  door: { url: doorUrl, volume: 0.6 },
  crack: { url: crackUrl, volume: 0.6 },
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
} as const satisfies Record<string, AudioClip> & Record<MonsterKind, AudioClip>;

export type SoundName = keyof typeof SOUNDS;
