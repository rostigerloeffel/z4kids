import Phaser from 'phaser';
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
import { CameraView } from '../view/CameraView';
import { PlayerView } from '../view/PlayerView';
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

  constructor(config: SimulationConfig, maps: Readonly<Partial<Record<string, PlaceMap>>>) {
    super(SCENE_KEYS.game);
    this.config = config;
    this.maps = maps;
  }

  // Phaser verwendet die Instanz bei jedem Neustart wieder, deshalb entsteht der Zustand hier.
  create(): void {
    const { places, scrollSeconds } = this.config;
    this.clock = new FixedStepClock();
    this.current = createInitialState(this.config);
    this.previous = this.current;
    this.controls = new KeyboardInput(this);
    this.worldView = new WorldView(this, places, this.maps);
    this.playerView = new PlayerView(this);
    this.cameraView = new CameraView(this.cameras.main, places, scrollSeconds);
  }

  override update(_time: number, deltaMs: number): void {
    const command = this.controls.readCommand();
    const alpha = this.clock.advance(deltaMs / 1000, (stepSeconds) => {
      const { state, events } = step(this.current, command, this.config, stepSeconds);
      // Zwischen zwei Orten gibt es keinen Weg, über den sich die Figur bewegen könnte.
      this.previous = state.place === this.current.place ? this.current : state;
      this.current = state;
      events.forEach((event) => {
        this.present(event);
      });
    });
    this.worldView.render(this.current);
    this.playerView.render(this.previous.player, this.current.player, alpha);
    this.cameraView.render(this.current, this.playerView.sprite);
  }

  private present(event: GameEvent): void {
    switch (event.type) {
      case 'coin-collected':
        this.worldView.sparkle(event.at);
        break;
      case 'door-used':
        this.cameraView.fadeIn();
        break;
    }
  }
}
