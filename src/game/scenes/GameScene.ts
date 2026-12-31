import Phaser from 'phaser';
import { OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { ITEM_FRAMES, MAGIC_FRAMES } from '../../content/tilesets/z4kids';
import type { PlaceMap } from '../../content/world/assemble';
import { FixedStepClock } from '../../core/fixed-step';
import {
  createInitialState,
  step,
  type GameEvent,
  type GameState,
  type SimulationConfig,
} from '../../core/simulation';
import { nextStaff } from '../../core/magic';
import { MusicPlayer } from '../audio/MusicPlayer';
import { SoundPlayer } from '../audio/SoundPlayer';
import { Controls } from '../input/Controls';
import { DialogView } from '../view/DialogView';
import { HudView } from '../view/HudView';
import { CameraView } from '../view/CameraView';
import { PlayerView } from '../view/PlayerView';
import { showEffect } from '../view/sprites';
import { WorldView } from '../view/WorldView';
import { ScreenView } from '../view/ScreenView';
import type { Frame } from '../view/frame';
import type { OverlayScene } from './OverlayScene';
import { SCENE_KEYS } from './scene-keys';

/** Connects input, simulation and view. Contains no game rules itself. */
export class GameScene extends Phaser.Scene {
  private readonly config: SimulationConfig;
  private readonly maps: Readonly<Partial<Record<string, PlaceMap>>>;
  private clock!: FixedStepClock;
  private previous!: GameState;
  private current!: GameState;
  private controls!: Controls;
  private worldView!: WorldView;
  private playerView!: PlayerView;
  private cameraView!: CameraView;
  private screenView!: ScreenView;
  private overlay!: OverlayScene;
  private frame?: Frame;
  private hudView!: HudView;
  private dialogView!: DialogView;
  private sounds!: SoundPlayer;
  private music!: MusicPlayer;

  constructor(config: SimulationConfig, maps: Readonly<Partial<Record<string, PlaceMap>>>) {
    super(SCENE_KEYS.game);
    this.config = config;
    this.maps = maps;
  }

  // Phaser reuses the instance on every restart, so the state is created here.
  create(): void {
    const { places, scrollSeconds, combat } = this.config;
    this.clock = new FixedStepClock();
    this.current = createInitialState(this.config);
    this.previous = this.current;
    this.controls = new Controls(this);
    this.worldView = new WorldView(this, this.config, this.maps);
    this.playerView = new PlayerView(this, combat.swordSeconds);
    this.cameraView = new CameraView(this.cameras.main, places, scrollSeconds);
    this.frame = undefined;
    this.screenView = new ScreenView(this, places);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.screenView.destroy();
    });
    this.overlay = this.scene.get<OverlayScene>(SCENE_KEYS.overlay);
    this.hudView = new HudView(this.overlay);
    this.dialogView = new DialogView(this.overlay);
    this.sounds = new SoundPlayer(this.sound);
    this.music = new MusicPlayer(
      this,
      ({ place, scene }) => this.maps[place]?.scenes[scene]?.id ?? '',
    );
  }

  override update(_time: number, deltaMs: number): void {
    if (this.controls.takeMute()) this.sound.setMute(!this.sound.mute);
    const command = this.controls.readCommand();
    const alpha = this.clock.advance(deltaMs / 1000, (stepSeconds) => {
      const attack = this.controls.takeAttack(this.current.talk !== undefined);
      const swap = this.controls.takeSwap();
      const { state, events } = step(
        this.current,
        { ...command, swap, ...(attack && { attack }) },
        this.config,
        stepSeconds,
      );
      // Between two places there is no path along which the player could move.
      const isJump = events.some(
        ({ type }) => type === 'door-used' || type === 'player-fainted' || type === 'player-landed',
      );
      this.previous = isJump ? state : this.current;
      this.current = state;
      events.forEach((event) => {
        this.present(event);
        this.sounds.present(event);
      });
    });
    const { isTouch } = this.controls;
    this.controls.showMuted(this.sound.mute);
    this.controls.showStaffs(this.current.staff, nextStaff(this.current));
    this.fitScreen(isTouch);
    this.worldView.render(this.previous, this.current, alpha, isTouch, this.hiddenHeight());
    this.playerView.render(this.previous.player, this.current, alpha, this.fallProgress());
    this.worldView.renderPot(this.current, this.playerView.sprite);
    this.cameraView.render(this.current, this.playerView.sprite);
    this.hudView.render(this.current, this.sound.mute, isTouch);
    this.dialogView.render(this.current, this.config, isTouch, (y) => this.cameraView.toOverlayY(y));
    this.sounds.render();
    this.music.render(this.current, deltaMs / 1000);
  }

  private fitScreen(isTouch: boolean): void {
    const frame = this.screenView.render(this.current.place, isTouch);
    if (frame === this.frame) return;
    this.frame = frame;
    this.cameraView.setFrame(frame);
    this.overlay.setFrame(frame);
    this.hudView.setFrame(frame);
    this.dialogView.setFrame(frame);
  }

  /** World pixels behind the bar of the browser. */
  private hiddenHeight(): number {
    return this.frame ? this.frame.coveredBottom / this.frame.worldZoom : 0;
  }

  /** From 0 at the edge to 1 at the bottom. */
  private fallProgress(): number {
    const { transition } = this.current;
    return transition?.kind === 'fall' ? 1 - transition.remaining / this.config.fall.fallSeconds : 0;
  }

  private present(event: GameEvent): void {
    switch (event.type) {
      case 'coin-collected':
      case 'heart-collected':
      case 'lever-pulled':
      case 'monster-hit':
      case 'arrow-stopped':
        showEffect(this, event.at, 'objects', OBJECT_FRAMES.sparkle);
        break;
      case 'monster-defeated':
      case 'gate-opened':
        showEffect(this, event.at, 'items', ITEM_FRAMES.poof);
        break;
      case 'spell-ended':
        showEffect(this, event.at, 'magic', MAGIC_FRAMES.burst[event.staff]);
        break;
      case 'torch-lit':
        showEffect(this, event.at, 'magic', MAGIC_FRAMES.burst.fire);
        break;
      case 'bush-grown':
        showEffect(this, event.at, 'magic', MAGIC_FRAMES.burst.earth);
        break;
      case 'object-broken':
        this.worldView.showPieces(event.at, event.kind);
        break;
      case 'chest-opened':
        this.worldView.showTreasure(event.at, event.content);
        break;
      case 'goods-collected':
        this.worldView.showGoods(event.at, event.kind);
        break;
      case 'quest-solved':
        this.worldView.showTreasure(event.at, event.reward);
        break;
      case 'player-landed':
        this.cameraView.fadeIn();
        break;
      case 'staff-swapped':
      case 'spell-cast':
      case 'monster-bound':
      case 'water-frozen':
      case 'pot-lifted':
      case 'pot-thrown':
      case 'floor-cracked':
      case 'player-fell':
      case 'talk-started':
      case 'sword-swung':
      case 'arrow-shot':
      case 'monster-alerted':
      case 'block-pushed':
      case 'player-hurt':
        break;
      case 'door-used':
      case 'player-fainted':
        this.cameraView.fadeIn();
        this.music.leavePlace();
        break;
    }
  }
}
