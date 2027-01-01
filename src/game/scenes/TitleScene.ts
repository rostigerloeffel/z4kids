import Phaser from 'phaser';
import type { PlaceMap } from '../../content/world/assemble';
import { FixedStepClock } from '../../core/fixed-step';
import { createInitialState, step, type GameState, type SimulationConfig } from '../../core/simulation';
import type { Saves } from '../../platform/saves';
import { MusicPlayer } from '../audio/MusicPlayer';
import { SoundPlayer } from '../audio/SoundPlayer';
import { Controls } from '../input/Controls';
import { CameraView } from '../view/CameraView';
import type { Frame } from '../view/frame';
import { PlayerView } from '../view/PlayerView';
import { ScreenView } from '../view/ScreenView';
import { TitleView, type Games, type TitleChoice } from '../view/TitleView';
import { WorldView } from '../view/WorldView';
import type { GameStart } from './GameScene';
import type { OverlayScene } from './OverlayScene';
import { SCENE_KEYS } from './scene-keys';

const IDLE = { moveX: 0, moveY: 0 } as const;

/** The name of the game and the choice of a saved game, in front of a place where life goes on. */
export class TitleScene extends Phaser.Scene {
  private readonly config: SimulationConfig;
  private readonly maps: Readonly<Partial<Record<string, PlaceMap>>>;
  private readonly slots: readonly Saves[];
  private clock!: FixedStepClock;
  private previous!: GameState;
  private current!: GameState;
  private controls!: Controls;
  private worldView!: WorldView;
  private playerView!: PlayerView;
  private cameraView!: CameraView;
  private screenView!: ScreenView;
  private menu!: OverlayScene;
  private titleView!: TitleView;
  private frame?: Frame | undefined;
  private sounds!: SoundPlayer;
  private music!: MusicPlayer;

  constructor(config: SimulationConfig, maps: Readonly<Partial<Record<string, PlaceMap>>>, slots: readonly Saves[]) {
    super(SCENE_KEYS.title);
    this.config = config;
    this.maps = maps;
    this.slots = slots;
  }

  create(): void {
    const { places, scrollSeconds } = this.config;
    this.clock = new FixedStepClock();
    this.current = createInitialState(this.config);
    this.previous = this.current;
    this.controls = new Controls(this);
    // Nobody walks here, so the buttons for that stay away.
    this.controls.showMenu(true);
    this.worldView = new WorldView(this, this.config, this.maps);
    this.playerView = new PlayerView(this, this.config);
    // Whoever comes back from a game may have left in a costume.
    this.playerView.dress(this.current.wardrobe);
    this.cameraView = new CameraView(this.cameras.main, places, scrollSeconds);
    this.frame = undefined;
    this.screenView = new ScreenView(this, places);
    this.menu = this.scene.get<OverlayScene>(SCENE_KEYS.menu);
    this.titleView = new TitleView(this.menu, this.loadGames());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.screenView.destroy();
      this.titleView.destroy();
    });
    this.sounds = new SoundPlayer(this.sound);
    this.music = new MusicPlayer(this, ({ place, scene }) => this.maps[place]?.scenes[scene]?.id ?? '');
  }

  override update(_time: number, deltaMs: number): void {
    const { isTouch } = this.controls;
    const seconds = deltaMs / 1000;
    if (this.controls.takeMute()) this.sound.setMute(!this.sound.mute);
    this.fitScreen(isTouch);
    this.renderWorld(isTouch, seconds);
    const choice = this.readChoice();
    this.titleView.render(isTouch, seconds);
    if (choice?.kind === 'erase') this.erase(choice.slot);
    if (choice?.kind === 'start') this.start(choice.slot);
    this.sounds.render();
    this.music.render(this.current, seconds);
  }

  private readChoice(): TitleChoice | undefined {
    const { step: direction, isConfirmed, tap } = this.controls.takeChoice();
    // Enter is the other key children try.
    const isPressed = this.controls.takeMenu() || isConfirmed;
    if (direction) this.titleView.move(direction);
    if (!tap && !isPressed) return undefined;
    this.sounds.play('lift');
    return tap ? this.titleView.tap(tap) : this.titleView.confirm();
  }

  private loadGames(): Games {
    return this.slots.map((slot) => slot.load());
  }

  private erase(slot: number): void {
    this.slots[slot]?.clear();
    this.titleView.setGames(this.loadGames());
  }

  private start(slot: number): void {
    const saves = this.slots[slot];
    const start: GameStart = saves ? { saves } : {};
    this.scene.start(SCENE_KEYS.game, start);
  }

  private renderWorld(isTouch: boolean, seconds: number): void {
    const alpha = this.clock.advance(seconds, (stepSeconds) => {
      this.previous = this.current;
      this.current = step(this.current, IDLE, this.config, stepSeconds).state;
    });
    const hidden = this.frame ? this.frame.coveredBottom / this.frame.worldZoom : 0;
    this.worldView.render(this.previous, this.current, alpha, isTouch, hidden);
    this.playerView.render(this.previous.player, this.current, alpha, 0, 0);
    this.cameraView.render(this.current, this.playerView.sprite, seconds);
  }

  private fitScreen(isTouch: boolean): void {
    const frame = this.screenView.render(this.current.place, isTouch);
    if (frame === this.frame) return;
    this.frame = frame;
    this.cameraView.setFrame(frame);
    this.menu.setFrame(frame, frame.menuZoom);
    this.titleView.setFrame(frame);
  }
}
