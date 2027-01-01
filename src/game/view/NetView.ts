import type Phaser from 'phaser';
import { ALBUMS, caughtIn } from '../../content/collections';
import { SHEETS } from '../../content/tilesets';
import { HELD_NETS, ITEM_FRAMES, NET_FRAMES } from '../../content/tilesets/z4kids';
import { insectAhead } from '../../core/insects';
import type { Point } from '../../core/place';
import type { GameState, SimulationConfig } from '../../core/state';
import { figureDepth, TOP_DEPTH } from './depth';

/** Shares of the lifting after which the next picture follows. In the last one the net is down and catches. */
const LIFT_STEPS = [0.35, 0.7] as const;
/** Further down than the tile ahead. */
const IN_FRONT = 20;
const KEY_OFFSET = 22;
/** At the upper edge of the screen it is beside the insect instead. */
const KEY_ASIDE = 18;
const KEY_MS = 250;

/** The net in the hand, and the key for it until the first insect is caught. */
export class NetView {
  private readonly scene: Phaser.Scene;
  private readonly config: SimulationConfig;
  private readonly net: Phaser.GameObjects.Image;
  private readonly key: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, config: SimulationConfig) {
    this.scene = scene;
    this.config = config;
    this.net = scene.add.image(0, 0, SHEETS.netting.key);
    this.key = scene.add.image(0, 0, SHEETS.items.key).setDepth(TOP_DEPTH);
  }

  /** `hero` is the drawn position of the player. */
  render(state: GameState, hero: Point, isTouch: boolean): void {
    this.renderSwing(state, hero);
    this.renderKey(state, isTouch);
  }

  private renderSwing({ player: { action, facing, y: feet } }: GameState, hero: Point): void {
    const isSwinging = action?.tool === 'net' && action.species === undefined;
    this.net.setVisible(isSwinging);
    if (!isSwinging) return;
    const { seconds, liftSeconds } = this.config.insects.net;
    const lifted = (seconds - action.remaining) / liftSeconds;
    const { frame, isFlipped = false, x, y } = HELD_NETS[facing][lifted < LIFT_STEPS[0] ? 0 : lifted < LIFT_STEPS[1] ? 1 : 2];
    this.net
      .setFrame(frame)
      .setFlipX(isFlipped)
      .setPosition(hero.x + x, hero.y + y)
      .setDepth(figureDepth(feet) + { up: -1, left: 1, right: 1, down: IN_FRONT }[facing]);
  }

  /** Above the insect that the net would catch right now. */
  private renderKey(state: GameState, isTouch: boolean): void {
    const { gear, player, talk, transition, catches } = state;
    const isReady = gear.item === 'net' && player.carrying === undefined && !player.action && !talk && !transition;
    const insect = isReady && caughtIn(ALBUMS.insects, catches).length === 0 ? insectAhead(state, this.config) : undefined;
    this.key.setVisible(insect !== undefined);
    if (!insect) return;
    if (isTouch) this.key.setTexture(SHEETS.insects.key, NET_FRAMES.netKey);
    else this.key.setTexture(SHEETS.items.key, ITEM_FRAMES.xKey);
    const beat = Math.floor(this.scene.time.now / KEY_MS) % 2;
    const above = Math.round(insect.y) - KEY_OFFSET - beat;
    const isHidden = above - this.key.height / 2 < this.scene.cameras.main.worldView.top;
    this.key.setPosition(Math.round(insect.x) + (isHidden ? KEY_ASIDE : 0), isHidden ? Math.round(insect.y) - beat : above);
  }
}
