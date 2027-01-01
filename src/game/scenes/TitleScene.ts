import Phaser from 'phaser';
import { TITLE_MUSIC } from '../../content/audio';
import type { Saves } from '../../platform/saves';
import { MusicPlayer } from '../audio/MusicPlayer';
import { SoundPlayer } from '../audio/SoundPlayer';
import { Controls } from '../input/Controls';
import type { GamepadInput } from '../input/GamepadInput';
import type { Frame } from '../view/frame';
import { PanoramaView } from '../view/PanoramaView';
import { ScreenView } from '../view/ScreenView';
import { TitleView, type Games, type TitleChoice } from '../view/TitleView';
import type { GameStart } from './GameScene';
import type { OverlayScene } from './OverlayScene';
import { SCENE_KEYS } from './scene-keys';

/** The main menu: the name of the game and the saved games, in front of a picture that fills the screen. */
export class TitleScene extends Phaser.Scene {
  private readonly slots: readonly Saves[];
  private readonly gamepad: GamepadInput;
  private controls!: Controls;
  private panoramaView!: PanoramaView;
  private screenView!: ScreenView;
  private menu!: OverlayScene;
  private titleView!: TitleView;
  private frame?: Frame | undefined;
  private sounds!: SoundPlayer;
  private music!: MusicPlayer;

  constructor(slots: readonly Saves[], gamepad: GamepadInput) {
    super(SCENE_KEYS.title);
    this.slots = slots;
    this.gamepad = gamepad;
  }

  create(): void {
    this.controls = new Controls(this, this.gamepad);
    // Nobody walks here, so the buttons for that stay away.
    this.controls.showMenu(true);
    this.panoramaView = new PanoramaView(this);
    this.frame = undefined;
    this.screenView = new ScreenView(this);
    this.menu = this.scene.get<OverlayScene>(SCENE_KEYS.menu);
    this.titleView = new TitleView(this.menu, this.loadGames());
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.screenView.destroy();
      this.titleView.destroy();
    });
    this.sounds = new SoundPlayer(this.sound);
    this.music = new MusicPlayer(this, () => '');
  }

  override update(_time: number, deltaMs: number): void {
    this.controls.update();
    if (this.controls.hasPadPress) this.sounds.unlock();
    const { device } = this.controls;
    const seconds = deltaMs / 1000;
    if (this.controls.takeMute()) this.sound.setMute(!this.sound.mute);
    this.fitScreen();
    this.panoramaView.render(seconds);
    const choice = this.readChoice();
    this.titleView.render(device, seconds);
    if (choice?.kind === 'erase') this.erase(choice.slot);
    if (choice?.kind === 'start') this.start(choice.slot);
    this.sounds.render();
    this.music.play(TITLE_MUSIC, false, seconds);
  }

  private readChoice(): TitleChoice | undefined {
    const { step: direction, isConfirmed, tap } = this.controls.takeChoice();
    // Enter is the other key children try.
    const isPressed = this.controls.takeMenu() || isConfirmed;
    const isEscape = this.controls.takeEscape();
    if (this.controls.takeBack() || isEscape) this.titleView.cancel();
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

  private fitScreen(): void {
    const frame = this.screenView.renderMenu(this.controls.isFullScreen);
    if (frame === this.frame) return;
    this.frame = frame;
    this.menu.setFrame(frame);
    this.titleView.setFrame(frame);
    this.panoramaView.setFrame(frame, this.titleView.layout);
  }
}
