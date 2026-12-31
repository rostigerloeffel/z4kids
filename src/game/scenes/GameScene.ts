import Phaser from 'phaser';
import { OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { ITEM_FRAMES } from '../../content/tilesets/z4kids';
import type { PlaceMap } from '../../content/world/assemble';
import { FixedStepClock } from '../../core/fixed-step';
import {
  createInitialState,
  step,
  type GameEvent,
  type GameState,
  type SimulationConfig,
} from '../../core/simulation';
import { KeyboardInput } from '../input/KeyboardInput';
import { HudView } from '../view/HudView';
import { CameraView } from '../view/CameraView';
import { PlayerView } from '../view/PlayerView';
import { showEffect } from '../view/sprites';
import { WorldView } from '../view/WorldView';
import { SCENE_KEYS } from './scene-keys';

/** Verbindet Eingabe, Simulation und Darstellung. Enthält selbst keine Spielregeln. */
export class GameScene extends Phaser.Scene {
  private readonly config: SimulationConfig;
  private readonly maps: Readonly<Partial<Record<string, PlaceMap>>>;
  private clock!: FixedStepClock;
  private previous!: GameState;
  private current!: GameState;
  private controls!: KeyboardInput;
  private worldView!: WorldView;
  private playerView!: PlayerView;
  private cameraView!: CameraView;
  private hudView!: HudView;

  constructor(config: SimulationConfig, maps: Readonly<Partial<Record<string, PlaceMap>>>) {
    super(SCENE_KEYS.game);
    this.config = config;
    this.maps = maps;
  }

  // Phaser verwendet die Instanz bei jedem Neustart wieder, deshalb entsteht der Zustand hier.
  create(): void {
    const { places, scrollSeconds, combat } = this.config;
    this.clock = new FixedStepClock();
    this.current = createInitialState(this.config);
    this.previous = this.current;
    this.controls = new KeyboardInput(this);
    this.worldView = new WorldView(this, places, this.maps);
    this.playerView = new PlayerView(this, combat.swordSeconds);
    this.cameraView = new CameraView(this.cameras.main, places, scrollSeconds);
    this.hudView = new HudView(this);
  }

  override update(_time: number, deltaMs: number): void {
    const command = this.controls.readCommand();
    const alpha = this.clock.advance(deltaMs / 1000, (stepSeconds) => {
      const attack = this.controls.takeAttack();
      const { state, events } = step(
        this.current,
        { ...command, ...(attack && { attack }) },
        this.config,
        stepSeconds,
      );
      // Zwischen zwei Orten gibt es keinen Weg, über den sich die Figur bewegen könnte.
      const isJump = events.some(({ type }) => type === 'door-used' || type === 'player-fainted');
      this.previous = isJump ? state : this.current;
      this.current = state;
      events.forEach((event) => {
        this.present(event);
      });
    });
    this.worldView.render(this.previous, this.current, alpha);
    this.playerView.render(this.previous.player, this.current.player, alpha);
    this.cameraView.render(this.current, this.playerView.sprite);
    this.hudView.render(this.current);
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
      case 'chest-opened':
        this.worldView.showTreasure(event.at, event.content);
        break;
      case 'player-hurt':
        break;
      case 'door-used':
      case 'player-fainted':
        this.cameraView.fadeIn();
        break;
    }
  }
}
