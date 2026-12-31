import Phaser from 'phaser';
import { DRUMS, MUSIC, MUSIC_TIMING, musicFor, type MusicName } from '../../content/audio';
import { isInCombat } from '../../core/combat';
import type { GameState } from '../../core/state';
import { approach, drumPosition, drumRate } from './battle-beat';
import { BattleMood } from './battle-mood';

type Track = Phaser.Sound.HTML5AudioSound | Phaser.Sound.WebAudioSound | Phaser.Sound.NoAudioSound;

/** This many decoded tracks stay in memory. Each takes about 40 MB. */
const MAX_LOADED = 4;

/** Fades between tracks. In combat the music of the place gets faster and drums join in. */
export class MusicPlayer {
  private readonly scene: Phaser.Scene;
  private readonly sceneName: (state: GameState) => string;
  private readonly mood = new BattleMood(MUSIC_TIMING.battleLingerSeconds);
  /** Recently used tracks are at the end. */
  private readonly tracks = new Map<MusicName, Track>();
  private readonly loading = new Set<MusicName>();
  /** Volume from 0 to 1, without the gain per track. */
  private readonly levels = new Map<MusicName, number>();

  /** 1 is the normal speed. */
  private tempo = 1;
  private drums?: Track;
  private drumLevel = 0;

  constructor(scene: Phaser.Scene, sceneName: (state: GameState) => string) {
    this.scene = scene;
    this.sceneName = sceneName;
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      [...this.tracks.keys()].forEach((name) => {
        this.unload(name);
      });
      this.stopDrums();
    });
  }

  /** After a change of place combat is over. */
  leavePlace(): void {
    this.mood.reset();
  }

  render(state: GameState, seconds: number): void {
    const region = musicFor(state.place, this.sceneName(state));
    const isFighting = this.mood.update(isInCombat(state), seconds);
    const battleChange = seconds / MUSIC_TIMING.battleFadeSeconds;
    const { battleTempo } = MUSIC_TIMING;
    this.tempo = approach(this.tempo, isFighting ? battleTempo : 1, battleChange * (battleTempo - 1));

    this.request(region);
    for (const [name, track] of this.tracks) {
      const level = this.levels.get(name) ?? 0;
      const target = name === region ? 1 : 0;
      const next = approach(level, target, seconds / MUSIC_TIMING.fadeSeconds);
      if (target > 0 && !track.isPlaying) track.play({ loop: true, volume: 0 });
      if (track.rate !== this.tempo) track.setRate(this.tempo);
      if (next !== level) {
        track.setVolume(next * MUSIC[name].volume);
        this.levels.set(name, next);
      }
      if (next === 0 && track.isPlaying && target === 0) track.stop();
    }
    this.renderDrums(region, isFighting, battleChange);
    this.unloadOldest(region);
  }

  private renderDrums(region: MusicName, isFighting: boolean, change: number): void {
    const track = this.tracks.get(region);
    // While the music of a new place is still loading, there is nothing to drum along to.
    if (this.drums?.key !== drumsKey(region) || !track?.isPlaying) this.stopDrums();
    this.drumLevel = approach(this.drumLevel, isFighting ? 1 : 0, change);
    if (this.drumLevel === 0 || !track?.isPlaying) {
      this.stopDrums();
      return;
    }
    const meter = MUSIC[region];
    if (!this.drums) {
      const key = drumsKey(region);
      if (!this.scene.cache.audio.exists(key)) return;
      this.drums = this.scene.sound.add(key, { loop: true, volume: 0 });
      this.drums.play({
        loop: true,
        volume: 0,
        rate: drumRate(meter, track.duration, this.drums.duration) * this.tempo,
        seek: drumPosition(meter, track.duration, this.drums.duration, track.seek),
      });
    }
    const rate = drumRate(meter, track.duration, this.drums.duration) * this.tempo;
    if (this.drums.rate !== rate) this.drums.setRate(rate);
    this.drums.setVolume(this.drumLevel * DRUMS[meter.bar].volume);
  }

  private stopDrums(): void {
    this.drums?.destroy();
    this.drums = undefined;
    this.drumLevel = 0;
  }

  private request(name: MusicName): void {
    const known = this.tracks.get(name);
    if (known) {
      this.tracks.delete(name);
      this.tracks.set(name, known);
      return;
    }
    // A track that fails to load stays here: it is silent, but the game runs.
    if (this.loading.has(name)) return;
    this.loading.add(name);
    const { load, sound } = this.scene;
    const key = musicKey(name);
    load.once(`filecomplete-audio-${key}`, () => {
      this.loading.delete(name);
      this.tracks.set(name, sound.add(key, { loop: true, volume: 0 }));
    });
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

/** The drums that fit the bar of a piece. BootScene loads them. */
export function drumsKeyFor(bar: keyof typeof DRUMS): string {
  return `drums-${String(bar)}`;
}

function drumsKey(name: MusicName): string {
  return drumsKeyFor(MUSIC[name].bar);
}
