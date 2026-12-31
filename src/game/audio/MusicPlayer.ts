import Phaser from 'phaser';
import { battleMusicFor, MUSIC, MUSIC_TIMING, musicFor, type MusicName } from '../../content/audio';
import { isInCombat } from '../../core/combat';
import type { GameState } from '../../core/state';
import { BattleMood } from './battle-mood';

type Track = Phaser.Sound.HTML5AudioSound | Phaser.Sound.WebAudioSound | Phaser.Sound.NoAudioSound;

/** So viele entpackte Stücke bleiben im Speicher. Jedes belegt rund 40 MB. */
const MAX_LOADED = 4;

/**
 * Blendet zwischen den Stücken über. Die Musik des Ortes pausiert im Kampf
 * und geht danach an derselben Stelle weiter.
 */
export class MusicPlayer {
  private readonly scene: Phaser.Scene;
  private readonly sceneName: (state: GameState) => string;
  private readonly mood = new BattleMood(MUSIC_TIMING.battleLingerSeconds);
  /** Zuletzt gebrauchte Stücke stehen hinten. */
  private readonly tracks = new Map<MusicName, Track>();
  private readonly loading = new Set<MusicName>();
  /** Lautstärke von 0 bis 1, noch ohne den Ausgleich je Stück. */
  private readonly levels = new Map<MusicName, number>();

  constructor(scene: Phaser.Scene, sceneName: (state: GameState) => string) {
    this.scene = scene;
    this.sceneName = sceneName;
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      [...this.tracks.keys()].forEach((name) => {
        this.unload(name);
      });
    });
  }

  /** Nach einem Ortswechsel ist der Kampf vorbei. */
  leavePlace(): void {
    this.mood.reset();
  }

  render(state: GameState, seconds: number): void {
    const region = musicFor(state.place, this.sceneName(state));
    const battle = battleMusicFor(region);
    const isFighting = this.mood.update(isInCombat(state), seconds);

    this.request(region);
    // Schon laden, wenn Monster in der Nähe sind, damit der Wechsel sofort hörbar ist.
    if (isFighting || state.monsters.length > 0) this.request(battle);

    const wanted = isFighting && this.tracks.has(battle) ? battle : region;
    const fadeSeconds = isFighting ? MUSIC_TIMING.battleFadeSeconds : MUSIC_TIMING.fadeSeconds;
    for (const [name, track] of this.tracks) {
      const level = this.levels.get(name) ?? 0;
      const target = name === wanted ? 1 : 0;
      const change = seconds / fadeSeconds;
      const next = target > level ? Math.min(1, level + change) : Math.max(0, level - change);
      if (target > 0 && !track.isPlaying) {
        if (track.isPaused) track.resume();
        else track.play({ loop: true, volume: 0 });
      }
      if (next !== level) {
        track.setVolume(next * MUSIC[name].volume);
        this.levels.set(name, next);
      }
      if (next === 0 && track.isPlaying && target === 0) {
        if (name === region) track.pause();
        else track.stop();
      }
    }
    this.unloadOldest(region, battle);
  }

  private request(name: MusicName): void {
    const known = this.tracks.get(name);
    if (known) {
      this.tracks.delete(name);
      this.tracks.set(name, known);
      return;
    }
    // Ein Stück, das sich nicht laden lässt, bleibt hier stehen: Dann ist es still, das Spiel läuft.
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
