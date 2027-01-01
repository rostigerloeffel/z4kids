import type Phaser from 'phaser';
import { insectOf } from '../../content/insects';
import { SHEETS } from '../../content/tilesets';
import { INSECT_FEET, insectFrames, NET_FRAMES } from '../../content/tilesets/z4kids';
import type { Point } from '../../core/place';
import type { GameState, Insect } from '../../core/state';
import { insectDepth } from './depth';
import { syncSprites } from './sprites';

const FLAP_MS = 90;
/** It twitches quickly and hops on the spot, so a child sees that it has noticed something. */
const TWITCH_MS = 60;
/** Height above the ground in flight, and how much it bobs there. */
const HEIGHT = 11;
const BOB = { height: 2, ms: 260 };
/** So much of a flight goes into rising, and the same into landing. */
const RISE_SHARE = 0.2;
/** The picture of a resting insect stands on its feet. */
const MIDDLE = INSECT_FEET - SHEETS.insects.frameHeight / 2;
/** On the ground, below everybody. */
const SHADOW_DEPTH = 0.4;
/** Newcomers flutter in from up there. */
const ARRIVAL = { ms: 1400, x: 30, y: 44, sway: 9 };

interface InsectSprite {
  readonly body: Phaser.GameObjects.Image;
  readonly shadow: Phaser.GameObjects.Image;
  /** Missing for those that have been there from the start. */
  readonly arrivedAt?: number | undefined;
  destroy(): void;
}

/** Insects at rest and in flight, with a shadow below. */
export class InsectsView {
  private readonly scene: Phaser.Scene;
  private readonly sprites = new Map<number, InsectSprite>();
  /** Place and scene the insects were last drawn in. */
  private shown = '';

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
  }

  render(previous: GameState, { swarm, place }: GameState, alpha: number): void {
    const before = new Map((previous.swarm?.insects ?? []).map((insect) => [insect.id, insect]));
    const where = swarm ? `${place} ${String(swarm.scene)}` : '';
    const isSame = where === this.shown;
    this.shown = where;
    syncSprites(
      this.sprites,
      swarm?.insects ?? [],
      () => this.create(isSame),
      (sprite, insect) => {
        const from = before.get(insect.id) ?? insect;
        const at = { x: from.x + (insect.x - from.x) * alpha, y: from.y + (insect.y - from.y) * alpha };
        this.update(sprite, insect, at);
      },
    );
  }

  private create(isNewcomer: boolean): InsectSprite {
    const shadow = this.scene.add.image(0, 0, SHEETS.insects.key, NET_FRAMES.shadow).setDepth(SHADOW_DEPTH);
    const body = this.scene.add.image(0, 0, SHEETS.insects.key);
    return {
      body,
      shadow,
      arrivedAt: isNewcomer ? this.scene.time.now : undefined,
      destroy: () => {
        body.destroy();
        shadow.destroy();
      },
    };
  }

  private update({ body, shadow, arrivedAt }: InsectSprite, insect: Insect, at: Point): void {
    const { id, species, facing, phase } = insect;
    const card = insectOf(species.id);
    if (!card) return;
    const { rest, wings } = insectFrames(card.id);
    const arriving = arrivedAt === undefined ? 0 : Math.max(0, 1 - (this.scene.time.now - arrivedAt) / ARRIVAL.ms);
    const side = facing === 'left' ? 1 : -1;
    const sway = Math.sin(arriving * 2 * Math.PI) * ARRIVAL.sway;
    const isFlying = phase === 'fly' || arriving > 0;
    const isUp = this.beat(isFlying ? FLAP_MS : TWITCH_MS, id) === 1;
    const height = heightOf(insect) + arriving * ARRIVAL.y + (isFlying ? this.beat(BOB.ms, id) * BOB.height : 0);
    const hop = phase === 'startled' && isUp ? 1 : 0;
    const x = Math.round(at.x + side * (arriving * ARRIVAL.x + sway));
    const y = Math.round(at.y);
    body
      .setFrame(isFlying ? wings[isUp ? 1 : 0] : phase === 'startled' && isUp ? wings[0] : rest)
      .setFlipX(facing === 'right')
      .setPosition(x, y - MIDDLE - Math.round(height) - hop)
      .setAlpha(Math.min(1, 2 * (1 - arriving)))
      .setDepth(insectDepth(at.y));
    shadow.setVisible(isFlying).setPosition(x, y);
  }

  /** 0 or 1 in turns, not for all insects at the same time. */
  private beat(duration: number, id: number): number {
    return Math.floor(this.scene.time.now / duration + id * 0.37) % 2;
  }
}

/** Up at the start and down again at the end. */
function heightOf(insect: Insect): number {
  if (insect.phase !== 'fly') return 0;
  const share = 1 - insect.remaining / insect.seconds;
  return HEIGHT * Math.min(1, share / RISE_SHARE, (1 - share) / RISE_SHARE);
}
