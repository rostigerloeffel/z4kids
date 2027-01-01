import Phaser from 'phaser';
import { MUSIC, MUSIC_TIMING, musicFor, SHAKERS, type MusicName, type ShakerName } from '../../content/audio';
import { isInCombat } from '../../core/combat';
import type { GameState } from '../../core/state';
import { approach, shakerPosition, shakerRate } from './battle-beat';
import { BattleMood } from './battle-mood';

type Track = Phaser.Sound.HTML5AudioSound | Phaser.Sound.WebAudioSound | Phaser.Sound.NoAudioSound;

/** This many decoded tracks stay in memory. Each takes about 40 MB. */
const MAX_LOADED = 4;

/** Fades between tracks. In combat the music goes on unchanged and a quick shaker joins in. */
export class MusicPlayer {
  private readonly scene: Phaser.Scene;
  private readonly sceneName: (state: GameState) => string;
  private readonly mood = new BattleMood(MUSIC_TIMING.battleLingerSeconds);
  /** Recently used tracks are at the end. */
  private readonly tracks = new Map<MusicName, Track>();
  private readonly loading = new Set<MusicName>();
  /** Volume from 0 to 1, without the gain per track. */
  private readonly levels = new Map<MusicName, number>();

  private shaker?: Track;
  private shakerLevel = 0;

  constructor(scene: Phaser.Scene, sceneName: (state: GameState) => string) {
    this.scene = scene;
    this.sceneName = sceneName;
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      [...this.tracks.keys()].forEach((name) => {
        this.unload(name);
      });
      this.stopShaker();
    });
  }

  /** After a change of place combat is over. */
  leavePlace(): void {
    this.mood.reset();
  }

  render(state: GameState, seconds: number): void {
    this.play(musicFor(state.place, this.sceneName(state)), this.mood.update(isInCombat(state), seconds), seconds);
  }

  /** Call it in every frame: it fades in one track and everything else out. */
  play(region: MusicName, isFighting: boolean, seconds: number): void {
    this.request(region);
    for (const [name, track] of this.tracks) {
      const level = this.levels.get(name) ?? 0;
      const target = name === region ? 1 : 0;
      const next = approach(level, target, seconds / MUSIC_TIMING.fadeSeconds);
      if (target > 0 && !track.isPlaying) track.play({ loop: true, volume: 0 });
      if (next !== level) {
        track.setVolume(next * MUSIC[name].volume);
        this.levels.set(name, next);
      }
      if (next === 0 && track.isPlaying && target === 0) track.stop();
    }
    this.renderShaker(region, isFighting, seconds);
    this.unloadOldest(region);
  }

  private renderShaker(region: MusicName, isFighting: boolean, seconds: number): void {
    const { beats, shaker: name } = MUSIC[region];
    const track = this.tracks.get(region);
    const key = shakerKey(name);
    // While the music of a new place is still loading, there is nothing to play along to.
    if (this.shaker?.key !== key || !track?.isPlaying) this.stopShaker();
    const { shakerInSeconds, shakerOutSeconds } = MUSIC_TIMING;
    const change = seconds / (isFighting ? shakerInSeconds : shakerOutSeconds);
    this.shakerLevel = approach(this.shakerLevel, isFighting ? 1 : 0, change);
    if (this.shakerLevel === 0 || !track?.isPlaying) {
      this.stopShaker();
      return;
    }
    if (!this.shaker) {
      if (!this.scene.cache.audio.exists(key)) return;
      this.shaker = this.scene.sound.add(key, { loop: true, volume: 0 });
      const meter = { beats, bar: SHAKERS[name].bar };
      const { duration } = this.shaker;
      this.shaker.play({
        loop: true,
        volume: 0,
        rate: shakerRate(meter, track.duration, duration),
        seek: shakerPosition(meter, track.duration, duration, track.seek),
      });
    }
    this.shaker.setVolume(this.shakerLevel * SHAKERS[name].volume);
  }

  private stopShaker(): void {
    this.shaker?.destroy();
    this.shaker = undefined;
    this.shakerLevel = 0;
  }

  private request(name: MusicName): void {
    const known = this.tracks.get(name);
    if (known) {
      this.tracks.delete(name);
      this.tracks.set(name, known);
      return;
    }
    const { cache, load, sound } = this.scene;
    const key = musicKey(name);
    const add = (): void => {
      this.loading.delete(name);
      if (!this.tracks.has(name)) this.tracks.set(name, sound.add(key, { loop: true, volume: 0 }));
    };
    // The scene before this one may have ended while the track was still being decoded. It is in the cache then, and
    // the loader skips it without an event.
    if (cache.audio.exists(key)) {
      add();
      return;
    }
    // A track that fails to load stays here: it is silent, but the game runs.
    if (this.loading.has(name)) return;
    this.loading.add(name);
    load.once(`filecomplete-audio-${key}`, add);
    load.audio(key, MUSIC[name].url);
    load.start();
  }

  private unloadOldest(...needed: readonly MusicName[]): void {
    for (const name of [...this.tracks.keys()]) {
      if (this.tracks.size <= MAX_LOADED) return;
      const isSilent = (this.levels.get(name) ?? 0) === 0;
      if (isSilent && !needed.includes(name)) this.unload(name);
    }
  }

  private unload(name: MusicName): void {
    this.tracks.get(name)?.destroy();
    this.tracks.delete(name);
    this.levels.delete(name);
    this.scene.cache.audio.remove(musicKey(name));
  }
}

function musicKey(name: MusicName): string {
  return `music-${name}`;
}

export function shakerKey(name: ShakerName): string {
  return `shaker-${name}`;
}
