import Phaser from 'phaser';
import { OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { BESTIARY_FRAMES, FISHING_FRAMES, ITEM_FRAMES, MAGIC_FRAMES } from '../../content/tilesets/z4kids';
import { albumOf, isBook } from '../../content/collections';
import type { Book } from '../../content/gear';
import type { PlaceMap } from '../../content/world/assemble';
import { FixedStepClock } from '../../core/fixed-step';
import {
  createInitialState,
  step,
  type GameEvent,
  type GameState,
  type PlayerCommand,
  type SimulationConfig,
} from '../../core/simulation';
import { equip } from '../../core/gear';
import { holdTalk } from '../../core/villagers';
import { hasProgressed, restoreGame, toSavedGame } from '../../core/save';
import { changeCostume, isCostumePiece } from '../../core/wardrobe';
import type { Saves } from '../../platform/saves';
import { MusicPlayer } from '../audio/MusicPlayer';
import { SoundPlayer } from '../audio/SoundPlayer';
import { Controls } from '../input/Controls';
import type { Device } from '../input/device';
import type { GamepadInput } from '../input/GamepadInput';
import { ArmorView } from '../view/ArmorView';
import { BestiaryView } from '../view/BestiaryView';
import { ChartView } from '../view/ChartView';
import { CatchView } from '../view/CatchView';
import { CollectionView } from '../view/CollectionView';
import { fallPose, holeAround, sinkPose, type FallPose } from '../view/fall';
import { DialogView } from '../view/DialogView';
import { FishingView } from '../view/FishingView';
import { FootprintsView } from '../view/FootprintsView';
import { GuideView } from '../view/GuideView';
import { HookTargetView } from '../view/HookTargetView';
import { HookView } from '../view/HookView';
import { HudView } from '../view/HudView';
import { InventoryView } from '../view/InventoryView';
import { CameraView } from '../view/CameraView';
import { NetView } from '../view/NetView';
import { PlayerView } from '../view/PlayerView';
import { showEffect } from '../view/sprites';
import { WorldView } from '../view/WorldView';
import { ScreenView } from '../view/ScreenView';
import type { Frame } from '../view/frame';
import type { OverlayScene } from './OverlayScene';
import { SCENE_KEYS } from './scene-keys';

/** Half of a glint, so that the ring ends where the spell does. */
const SPARKLE_MARGIN = 6;

/** What the title hands over. */
export interface GameStart {
  /** The chosen slot. Without one nothing is loaded or saved. */
  readonly saves?: Saves;
}

/** Connects input, simulation and view. Contains no game rules itself. */
export class GameScene extends Phaser.Scene {
  private readonly config: SimulationConfig;
  private readonly maps: Readonly<Partial<Record<string, PlaceMap>>>;
  private saves?: Saves | undefined;
  private clock!: FixedStepClock;
  private previous!: GameState;
  private current!: GameState;
  /** State in the last saved game. */
  private saved!: GameState;
  private readonly gamepad: GamepadInput;
  private controls!: Controls;
  private worldView!: WorldView;
  private playerView!: PlayerView;
  private hookView!: HookView;
  private hookTargetView!: HookTargetView;
  private footprintsView!: FootprintsView;
  private armorView!: ArmorView;
  private cameraView!: CameraView;
  private screenView!: ScreenView;
  private overlay!: OverlayScene;
  private menu!: OverlayScene;
  private frame?: Frame;
  private hudView!: HudView;
  private inventoryView!: InventoryView;
  private collectionView!: CollectionView;
  private chartView!: ChartView;
  private bestiaryView!: BestiaryView;
  private fishingView!: FishingView;
  private netView!: NetView;
  private catchView!: CatchView;
  private dialogView!: DialogView;
  private guideView!: GuideView;
  private sounds!: SoundPlayer;
  private music!: MusicPlayer;

  constructor(config: SimulationConfig, maps: Readonly<Partial<Record<string, PlaceMap>>>, gamepad: GamepadInput) {
    super(SCENE_KEYS.game);
    this.config = config;
    this.maps = maps;
    this.gamepad = gamepad;
  }

  // Phaser reuses the instance on every restart, so the state is created here.
  create({ saves }: GameStart): void {
    this.saves = saves;
    const { places, scrollSeconds } = this.config;
    this.clock = new FixedStepClock();
    const saved = this.saves?.load();
    this.current = saved ? restoreGame(saved, this.config) : createInitialState(this.config);
    this.previous = this.current;
    this.saved = this.current;
    this.controls = new Controls(this, this.gamepad);
    this.worldView = new WorldView(this, this.config, this.maps);
    this.playerView = new PlayerView(this, this.config);
    this.hookView = new HookView(this);
    this.hookTargetView = new HookTargetView(this, this.config);
    this.footprintsView = new FootprintsView(this, this.maps);
    this.armorView = new ArmorView(this);
    this.fishingView = new FishingView(this, this.config);
    this.netView = new NetView(this, this.config);
    this.catchView = new CatchView(this);
    this.guideView = new GuideView(this, this.config);
    this.cameraView = new CameraView(this.cameras.main, places, scrollSeconds, this.config.items.hookRange);
    this.frame = undefined;
    this.screenView = new ScreenView(this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.screenView.destroy();
      this.overlay.clear();
      this.menu.clear();
    });
    this.overlay = this.scene.get<OverlayScene>(SCENE_KEYS.overlay);
    this.hudView = new HudView(this.overlay);
    this.dialogView = new DialogView(this.overlay);
    this.menu = this.scene.get<OverlayScene>(SCENE_KEYS.menu);
    this.inventoryView = new InventoryView(this.menu);
    this.collectionView = new CollectionView(this.menu);
    this.chartView = new ChartView(this.menu, this.config, this.maps);
    this.bestiaryView = new BestiaryView(this.menu);
    this.sounds = new SoundPlayer(this.sound);
    this.music = new MusicPlayer(
      this,
      ({ place, scene }) => this.maps[place]?.scenes[scene]?.id ?? '',
    );
  }

  override update(_time: number, deltaMs: number): void {
    this.controls.update();
    if (this.controls.hasPadPress) this.sounds.unlock();
    const { device } = this.controls;
    if (this.controls.takeMute()) this.sound.setMute(!this.sound.mute);
    const isLeaving = this.controls.takeBack() && this.isMenuOpen;
    const isEscape = this.controls.takeEscape();
    if (this.controls.takeMenu() || isEscape || isLeaving) this.toggleInventory();
    this.controls.showMuted(this.sound.mute);
    this.controls.showGear(this.current.gear);
    this.controls.showTalk(this.current.talk !== undefined);
    this.playerView.dress(this.current.wardrobe);
    this.fitScreen(device);
    if (this.chartView.isOpen) this.useChart(device, deltaMs / 1000);
    else if (this.collectionView.isOpen) this.useCollection(device);
    else if (this.bestiaryView.isOpen) this.useBestiary(device);
    else if (this.inventoryView.isOpen) this.useInventory(device, deltaMs / 1000);
    else this.play(device, deltaMs);
    this.saveProgress();
    this.hudView.render(this.current, this.sound.mute, device);
    this.sounds.render();
    this.music.render(this.current, deltaMs / 1000);
  }

  /** Saves on its own whenever something lasting has happened. */
  private saveProgress(): void {
    if (!this.saves || !hasProgressed(this.saved, this.current)) return;
    this.saves.save(toSavedGame(this.current, this.config));
    this.saved = this.current;
  }

  private play(device: Device, deltaMs: number): void {
    const command = this.controls.readCommand();
    const view = this.cameraView.visibleArea();
    const alpha = this.clock.advance(deltaMs / 1000, (stepSeconds) => {
      const use = this.readOn(this.controls.takeUse(this.current.talk !== undefined));
      const swap = this.controls.takeSwap();
      const { state, events } = step(
        this.current,
        { ...command, swap, view, ...(use && { use }) },
        this.config,
        stepSeconds,
      );
      // Between two places there is no path along which the player could move.
      const isJump = events.some(
        ({ type }) => type === 'door-used' || type === 'portal-used' || type === 'stairs-used' || type === 'player-fainted' || type === 'player-landed',
      );
      this.previous = isJump ? state : this.current;
      this.current = state;
      events.forEach((event) => {
        this.present(event);
        this.sounds.present(event);
      });
    });
    this.worldView.render(this.previous, this.current, alpha, device, this.hiddenHeight());
    const fall = this.fallPose();
    this.playerView.render(this.previous.player, this.current, alpha, fall, this.dropProgress());
    this.hookView.render(this.previous, this.current, alpha, this.playerView.sprite);
    this.hookTargetView.render(this.current, deltaMs / 1000);
    this.footprintsView.render(this.current, this.playerView.sprite, deltaMs / 1000);
    this.armorView.render(this.current, this.playerView.sprite, deltaMs / 1000);
    this.worldView.renderPot(this.current, this.playerView.sprite, fall);
    this.worldView.renderLight(this.current, this.playerView.sprite);
    this.fishingView.render(this.current, this.playerView.sprite, device);
    this.netView.render(this.current, this.playerView.sprite, device);
    this.catchView.render(this.current, this.playerView.sprite);
    this.guideView.render(this.current, this.playerView.sprite, deltaMs / 1000);
    this.cameraView.render(this.current, this.playerView.sprite, deltaMs / 1000);
    this.dialogView.render(this.current, this.config, device, this.cameraView.isDialogLow);
  }

  /** On a narrow screen a press first shows the rest of a long text, only then the talk goes on. */
  private readOn(use: PlayerCommand['use']): PlayerCommand['use'] {
    if (!use || this.current.talk?.remaining !== 0 || !this.dialogView.turnPage()) return use;
    this.current = holdTalk(this.current, this.config);
    return undefined;
  }

  private get isMenuOpen(): boolean {
    return [this.chartView, this.collectionView, this.bestiaryView, this.inventoryView].some(({ isOpen }) => isOpen);
  }

  /** While someone is talking or the picture is moving, the inventory stays closed. */
  private toggleInventory(): void {
    const { talk, transition } = this.current;
    if (this.chartView.isOpen) this.closeChart();
    else if (this.collectionView.isOpen) this.closeCollection();
    else if (this.bestiaryView.isOpen) this.closeBestiary();
    else if (this.inventoryView.isOpen) this.closeInventory();
    else if (!talk && !transition) {
      this.controls.forget();
      this.controls.showMenu(true);
      this.anims.pauseAll();
      this.inventoryView.open(this.current);
      this.hudView.forgetBagHint();
    }
  }

  private closeInventory(): void {
    this.controls.forget();
    this.controls.showMenu(false);
    this.anims.resumeAll();
    this.inventoryView.close();
  }

  /** The world stands still, only the choice of the player counts. */
  private useInventory(device: Device, seconds: number): void {
    const { step: direction, isConfirmed, tap } = this.controls.takeChoice();
    if (direction) this.inventoryView.move(direction);
    const tapped = tap && this.inventoryView.tap(tap);
    if (tapped === 'close') {
      this.closeInventory();
      return;
    }
    const chosen = tapped ?? (isConfirmed ? this.inventoryView.confirm() : undefined);
    if (chosen === 'home') {
      // Everything lasting is already saved, so there is nothing to ask.
      this.sounds.play('lift');
      this.closeInventory();
      this.scene.start(SCENE_KEYS.title);
      return;
    }
    if (chosen === 'map') {
      this.openChart();
      return;
    }
    if (chosen === 'monster-book') {
      this.openBestiary();
    } else if (chosen && isBook(chosen)) {
      if (this.current.gear.owned.includes(albumOf(chosen).tool)) this.openCollection(chosen);
    } else if (chosen) {
      const { state, events } = isCostumePiece(chosen)
        ? changeCostume(this.current, chosen)
        : equip(this.current, chosen);
      this.current = state;
      events.forEach((event) => {
        // Effects wait until the world goes on.
        this.present(event);
        this.sounds.present(event);
      });
    }
    this.cameraView.render(this.current, this.playerView.sprite, 0);
    this.inventoryView.render(this.current, device, seconds);
  }

  /** The books lie in the inventory with what belongs to them. Going back leads there again. */
  private openCollection(book: Book): void {
    const album = albumOf(book);
    if (!this.current.gear.owned.includes(album.tool)) return;
    this.controls.forget();
    this.inventoryView.close();
    this.collectionView.open(album, this.current.catches);
  }

  private closeCollection(): void {
    this.controls.forget();
    this.collectionView.close();
    this.inventoryView.open(this.current, this.collectionView.album.book);
  }

  private useCollection(device: Device): void {
    const { step: direction, tap } = this.controls.takeChoice();
    if (direction) this.collectionView.move(direction);
    if (tap && this.collectionView.tap(tap) === 'close') this.closeCollection();
    else this.collectionView.render(this.current.catches, device);
  }

  /** The map lies in the bag as well. */
  private openChart(): void {
    this.controls.forget();
    this.inventoryView.close();
    this.chartView.open(this.current);
  }

  private closeChart(): void {
    this.controls.forget();
    this.chartView.close();
    this.inventoryView.open(this.current, 'map');
  }

  private useChart(device: Device, seconds: number): void {
    const { step: direction, tap } = this.controls.takeChoice();
    if (direction) this.chartView.move(direction, this.current);
    if (tap && this.chartView.tap(tap, this.current) === 'close') this.closeChart();
    else this.chartView.render(this.current, device, seconds);
  }

  /** Empty until the first victory, so there is nothing to open. */
  private openBestiary(): void {
    if (Object.keys(this.current.kills).length === 0) return;
    this.controls.forget();
    this.inventoryView.close();
    this.bestiaryView.open();
  }

  private closeBestiary(): void {
    this.controls.forget();
    this.bestiaryView.close();
    this.inventoryView.open(this.current, 'monster-book');
  }

  private useBestiary(device: Device): void {
    const { step: direction, tap } = this.controls.takeChoice();
    if (direction) this.bestiaryView.move(direction);
    if (tap && this.bestiaryView.tap(tap) === 'close') this.closeBestiary();
    else this.bestiaryView.render(this.current.kills, device);
  }

  private fitScreen(device: Device): void {
    const frame = this.screenView.render(this.controls.isFullScreen, device === 'touch');
    if (frame === this.frame) return;
    this.frame = frame;
    this.cameraView.setFrame(frame);
    this.overlay.setFrame(frame);
    this.menu.setFrame(frame);
    this.inventoryView.setFrame(frame);
    this.collectionView.setFrame(frame);
    this.chartView.setFrame(frame);
    this.bestiaryView.setFrame(frame);
    this.hudView.setFrame(frame);
    this.dialogView.setFrame(frame);
  }

  /** World pixels behind the bar of the browser. */
  private hiddenHeight(): number {
    return this.frame ? this.frame.coveredBottom / this.frame.zoom : 0;
  }

  private fallPose(): FallPose | undefined {
    const { transition, player, place: id } = this.current;
    const place = this.config.places[id];
    if (transition?.kind !== 'fall' || !place) return undefined;
    const progress = 1 - transition.remaining / this.config.fall.fallSeconds;
    return transition.into === 'water' ? sinkPose(progress, player) : fallPose(progress, player, holeAround(this.current, place));
  }

  /** From 1 at the ceiling to 0 on the floor. */
  private dropProgress(): number {
    const { transition } = this.current;
    return transition?.kind === 'drop' ? transition.remaining / this.config.fall.dropSeconds : 0;
  }

  private present(event: GameEvent): void {
    switch (event.type) {
      case 'coin-collected':
      case 'heart-collected':
      case 'lever-pulled':
      case 'monster-hit':
      case 'arrow-stopped':
      case 'blow-blocked':
      case 'shield-blocked':
      case 'armor-held':
        showEffect(this, event.at, 'objects', OBJECT_FRAMES.sparkle);
        break;
      case 'monster-defeated':
        showEffect(this, event.at, 'items', ITEM_FRAMES.poof);
        // A new page in the monster book.
        if (event.kills === 1) this.worldView.showSign(event.at, 'haunts', BESTIARY_FRAMES.book);
        break;
      case 'monster-mastered':
        this.worldView.showSign(event.at, 'haunts', BESTIARY_FRAMES.star);
        break;
      case 'cup-opened':
        showEffect(this, event.at, 'items', ITEM_FRAMES.poof);
        this.worldView.showPieces(event.at, 'crate');
        break;
      case 'glass-burst':
      case 'ball-burst':
        this.worldView.showPieces(event.at, 'icicle');
        break;
      case 'heap-glazed':
        this.worldView.showFlash(event.at, 24);
        break;
      case 'boss-changed':
      case 'bomb-eaten':
      case 'boss-opened':
      case 'gate-opened':
      case 'cups-placed':
      case 'shot-stopped':
      case 'shot-downed':
        showEffect(this, event.at, 'items', ITEM_FRAMES.poof);
        break;
      case 'shield-burned':
        showEffect(this, event.at, 'items', ITEM_FRAMES.burningShield);
        break;
      case 'gear-found':
        this.worldView.showTreasure(event.at, { kind: 'gear', gear: event.kind });
        break;
      case 'ware-bought':
        this.worldView.showTreasure(event.at, event.content);
        break;
      case 'ware-refused':
        this.worldView.refuseWare(event.at);
        break;
      case 'vane-turned':
        this.worldView.spinVane(event.at);
        break;
      case 'hen-teased':
      case 'hen-bumped':
        this.worldView.ruffleFeathers(event.at);
        break;
      case 'spell-ended':
        showEffect(this, event.at, 'magic', MAGIC_FRAMES.burst[event.staff]);
        break;
      case 'spell-spread':
        this.worldView.showFlash(event.at, this.config.costumes.spellRadius - SPARKLE_MARGIN);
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
      case 'collection-rewarded':
        this.worldView.showTreasure(event.at, event.reward);
        break;
      case 'player-splashed':
        showEffect(this, event.at, 'magic', MAGIC_FRAMES.burst.ice);
        break;
      case 'bomb-burst':
        this.worldView.showBlast(event.at, this.config.items.bombRadius);
        break;
      case 'obstacle-cleared':
        showEffect(this, event.at, 'items', ITEM_FRAMES.poof);
        break;
      case 'player-landed':
      case 'stairs-used':
        this.cameraView.fadeIn();
        break;
      case 'lantern-flashed':
      case 'costume-completed':
      case 'armor-ready':
        this.worldView.showFlash(event.at);
        break;
      case 'crystal-lit':
      case 'shot-returned':
      case 'boomerang-bounced':
      case 'hook-bounced':
      case 'hook-caught':
        showEffect(this, event.at, 'objects', OBJECT_FRAMES.sparkle);
        break;
      case 'deed-done':
        if (event.how === 'curse') this.cameraView.flash();
        else if (event.how === 'wake') showEffect(this, event.at, 'magic', MAGIC_FRAMES.burst.earth);
        else if (event.how === 'victory') this.worldView.showFlash(event.at, 24);
        break;
      case 'trophy-collected':
        this.worldView.showTreasure(event.at, { kind: 'container' });
        break;
      case 'portal-opened':
        this.worldView.showFlash(event.at, 24);
        break;
      case 'float-landed':
      case 'fish-bit':
      case 'line-pulled-in':
        showEffect(this, event.at, 'fishing', FISHING_FRAMES.splash);
        break;
      case 'fish-escaped':
        showEffect(this, event.at, 'fishing', FISHING_FRAMES.ring);
        break;
      case 'species-caught': {
        // Here the fish has just left the water.
        const { fishing } = this.previous;
        if (fishing) showEffect(this, fishing, 'fishing', FISHING_FRAMES.splash);
        break;
      }
      case 'basket-sold':
        this.worldView.showTreasure(event.at, { kind: 'coins', amount: event.coins });
        break;
      case 'flock-called':
      case 'monster-crumbled':
      case 'boomerang-thrown':
      case 'scene-lit':
      case 'hook-shot':
      case 'boomerang-caught':
      case 'bomb-placed':
      case 'gear-equipped':
      case 'costume-changed':
      case 'shot-thrown':
      case 'spell-cast':
      case 'monster-bound':
      case 'water-frozen':
      case 'pot-lifted':
      case 'pot-thrown':
      case 'floor-cracked':
      case 'player-fell':
      case 'talk-started':
      case 'weapon-swung':
      case 'rod-swung':
      case 'rod-cast':
      case 'net-swung':
      case 'float-nudged':
      case 'arrow-shot':
      case 'monster-alerted':
      case 'block-pushed':
      case 'player-hurt':
        break;
      case 'portal-used':
        showEffect(this, event.at, 'magic', MAGIC_FRAMES.burst.ice);
        this.cameraView.fadeIn();
        this.music.leavePlace();
        break;
      case 'door-used':
      case 'player-fainted':
        this.cameraView.fadeIn();
        this.music.leavePlace();
        break;
    }
  }
}
