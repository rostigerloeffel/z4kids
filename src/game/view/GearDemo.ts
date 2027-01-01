import type Phaser from 'phaser';
import type { Belonging } from '../../content/gear';
import type { SheetName } from '../../content/tilesets';
import { HERO_CARRY_FRAMES, HERO_WALK_FRAMES, OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { PROPS } from '../../content/tilesets/armm1998/props';
import { BESTIARY_FRAMES, breakableFrames, catchFrames, CRACKED_STONE, CRYSTAL_FRAMES, FISHING_FRAMES, FLOAT_BODY, GEAR_FRAMES, HELD_NETS, HELD_RODS, HELD_SHIELDS, insectFrames, ITEM_FRAMES, MAGIC_FRAMES, MONSTER_FRAMES, obstacleFrames, POST_FRAME, REMAINS_FRAMES, swingFrames, TREE_FRAME, type SwingKind } from '../../content/tilesets/z4kids';
import type { Area, Point } from '../../core/place';
import { ChainedHook } from './HookView';
import { dressedKey } from './outfit';
import { addRay, drawLine, showRay } from './sprites';

const TILE = 16;
/** Edge of the stage. */
const BORDER = 3;
const FEET_ORIGIN_Y = 0.625;
const SWING_ORIGIN_Y = 36 / 64;
const TREE_ORIGIN_Y = 0.75;
const POST_ORIGIN_Y = 0.75;
const NIGHT = 0x0c0a18;
const NIGHT_ALPHA = 0.8;
const GRASS = 0;
/** River from bank to bank. */
const RIVER = [282, 283, 283, 284] as const;

/** Seconds of the loop: wait, act, let it fly, show the result. */
const CYCLE = 3;
const ACT_AT = 0.7;
const ACT_SECONDS = 0.35;
const FLIGHT_SECONDS = 0.35;
const BURST_SECONDS = 0.35;
const FUSE_SECONDS = 1;
/** Casting, bite and catch, on a longer loop than the rest so that the float floats for a while. */
const ANGLING = { cycle: 4, flight: 0.35, biteAt: 1.8, catchAt: 2.5, sag: 4, floatTop: 5 };

/** A catch above the raised hands, or beside the hero on a stage too low for that. */
const HOLD = { rise: 24, half: 12, aside: 20, low: 5 };
/** An insect flutters about, the net comes down, the hero shows the catch. `reach` is from the feet to the middle of the net. */
const NETTING = { cycle: 4, swingAt: 1.4, swing: 0.35, catchAt: 1.9, reach: 28, flap: 0.09, height: 6 };

/** The hero stands in the middle. Distance to the target beside, far away and across a river, which shares the middle. */
const DISTANCE = { near: 20, far: 48, pulled: 64 };
/** From the feet up to the middle of the hero. */
const HALF_HERO = 9;

const SOIL = [[48, 49, 50], [64, 65, 66], [80, 81, 82]] as const;

/** What is inside of the edge. */
interface Stage {
  readonly x: number;
  readonly width: number;
  readonly top: number;
  readonly bottom: number;
}

type Picture = readonly [sheet: SheetName, frame: number];

interface Demo {
  readonly before?: Picture;
  readonly after?: Picture;
  readonly burst: readonly Picture[];
  /** Weapons are part of the picture of the hero. */
  readonly swing?: SwingKind;
  /** In the hand while acting. */
  readonly held?: Picture;
  readonly flying?: Picture;
  /** On the arm all the time. What flies comes from the target and bounces off. */
  readonly shield?: Picture;
  readonly ground?: 'river' | 'soil';
  /** The stage is dark until the hero acts. */
  readonly isNight?: boolean;
  /** Light from above that the shield turns to the target. */
  readonly shines?: boolean;
  /** The chained hook takes the hero along to the target. */
  readonly pulls?: boolean;
  /** Lies beside the target from the first moment on until everything bursts. */
  readonly fuse?: Picture;
  /** Hangs on the line in the end. */
  readonly prey?: Picture;
  /** Flutters in front of the net, and how it looks up close. */
  readonly insect?: { readonly wings: readonly Picture[]; readonly caught: Picture };
}

const pictures = (sheet: SheetName, frames: readonly number[]): Picture[] => frames.map((frame) => [sheet, frame]);
const BUSH: Picture = ['overworld', PROPS.bush.frames[0]?.[0] ?? 0];
const SLIME: Picture = ['monsters', MONSTER_FRAMES.slime[0]];
const EMBER: Picture = ['monsters', MONSTER_FRAMES.ember[0]];
const { stubble, pieces } = breakableFrames('overworld');
const { spell, burst, floes } = MAGIC_FRAMES;

/** Everything explains itself with the thing it was made for. */
const DEMOS: Readonly<Record<Belonging, Demo>> = {
  sword: { before: BUSH, after: ['breakables', stubble], burst: pictures('breakables', pieces), swing: 'sword' },
  longsword: {
    before: SLIME,
    burst: pictures('items', ITEM_FRAMES.poof),
    swing: 'longsword',
  },
  hammer: {
    before: ['obstacles', obstacleFrames('peg', 'overworld')[0] ?? 0],
    after: ['obstacles', REMAINS_FRAMES.peg],
    burst: pictures('objects', OBJECT_FRAMES.sparkle),
    swing: 'hammer',
  },
  axe: {
    before: ['trees', TREE_FRAME],
    after: ['obstacles', REMAINS_FRAMES.chips],
    burst: pictures('items', ITEM_FRAMES.poof),
    swing: 'axe',
  },
  wood: {
    before: SLIME,
    after: SLIME,
    burst: pictures('objects', OBJECT_FRAMES.sparkle),
    flying: SLIME,
    shield: ['items', HELD_SHIELDS.wood.side],
  },
  metal: {
    before: EMBER,
    after: EMBER,
    burst: pictures('objects', OBJECT_FRAMES.sparkle),
    flying: ['items', ITEM_FRAMES.coal[0]],
    shield: ['items', HELD_SHIELDS.metal.side],
  },
  mirror: {
    before: ['posts', CRYSTAL_FRAMES[0]],
    after: ['posts', CRYSTAL_FRAMES[1]],
    burst: pictures('objects', OBJECT_FRAMES.sparkle),
    held: ['gear', HELD_SHIELDS.mirror.side],
    shines: true,
  },
  bow: {
    before: ['objects', OBJECT_FRAMES.lever[0]],
    after: ['objects', OBJECT_FRAMES.lever[1]],
    burst: pictures('objects', OBJECT_FRAMES.sparkle),
    held: ['items', ITEM_FRAMES.bow],
    flying: ['items', ITEM_FRAMES.arrow],
  },
  bombs: {
    before: ['obstacles', CRACKED_STONE],
    burst: pictures('magic', burst.fire),
    fuse: ['gear', GEAR_FRAMES.bombs],
  },
  boomerang: {
    before: ['objects', OBJECT_FRAMES.coin[0]],
    burst: pictures('objects', OBJECT_FRAMES.sparkle),
    flying: ['gear', GEAR_FRAMES.boomerang],
    held: ['gear', GEAR_FRAMES.boomerang],
    ground: 'river',
  },
  lantern: {
    before: ['objects', OBJECT_FRAMES.chest[0]],
    after: ['objects', OBJECT_FRAMES.chest[0]],
    burst: pictures('objects', OBJECT_FRAMES.sparkle),
    held: ['gear', GEAR_FRAMES.heldLantern],
    isNight: true,
  },
  hook: {
    before: ['posts', POST_FRAME],
    after: ['posts', POST_FRAME],
    burst: pictures('objects', OBJECT_FRAMES.sparkle),
    pulls: true,
    ground: 'river',
  },
  rod: {
    burst: pictures('fishing', FISHING_FRAMES.splash),
    prey: ['catches', catchFrames('perch').picture],
    ground: 'river',
  },
  net: {
    burst: pictures('objects', OBJECT_FRAMES.sparkle),
    insect: { wings: pictures('insects', insectFrames('brimstone').wings), caught: ['catches', catchFrames('brimstone').picture] },
  },
  book: {
    before: ['gear', GEAR_FRAMES.book],
    after: ['gear', GEAR_FRAMES.book],
    burst: pictures('objects', OBJECT_FRAMES.sparkle),
    held: ['catches', catchFrames('perch').picture],
    flying: ['catches', catchFrames('perch').picture],
  },
  'insect-book': {
    before: ['gear', GEAR_FRAMES.insectBook],
    after: ['gear', GEAR_FRAMES.insectBook],
    burst: pictures('objects', OBJECT_FRAMES.sparkle),
    held: ['catches', catchFrames('brimstone').picture],
    flying: ['catches', catchFrames('brimstone').picture],
  },
  'monster-book': {
    before: ['haunts', BESTIARY_FRAMES.book],
    after: ['haunts', BESTIARY_FRAMES.book],
    burst: pictures('objects', OBJECT_FRAMES.sparkle),
    held: SLIME,
    flying: SLIME,
  },
  fire: {
    before: ['magic', PROPS.thicket.frames[0]?.[0] ?? 0],
    burst: pictures('magic', burst.fire),
    swing: 'fire',
    flying: ['magic', spell.fire[0]],
  },
  ice: {
    after: ['magic', floes[0]],
    burst: pictures('magic', burst.ice),
    swing: 'ice',
    flying: ['magic', spell.ice[0]],
    ground: 'river',
  },
  earth: {
    after: BUSH,
    burst: pictures('magic', burst.earth),
    swing: 'earth',
    flying: ['magic', spell.earth[0]],
    ground: 'soil',
  },
};

/** Small stage in the inventory: the hero uses the thing under the cursor, over and over. */
export class GearDemo {
  private readonly scene: Phaser.Scene;
  private readonly images: Phaser.GameObjects.Image[] = [];
  private readonly hero: Phaser.GameObjects.Image;
  private readonly held: Phaser.GameObjects.Image;
  private readonly target: Phaser.GameObjects.Image;
  private readonly flying: Phaser.GameObjects.Image;
  private readonly burst: Phaser.GameObjects.Image;
  private readonly line: Phaser.GameObjects.Graphics;
  private readonly chained: ChainedHook;
  private readonly stageTop: number;
  private readonly rays: readonly Phaser.GameObjects.Rectangle[][];
  private readonly night: Phaser.GameObjects.Rectangle;
  private readonly demo?: Demo | undefined;
  private readonly startX: number;
  private readonly targetX: number;
  private readonly feetY: number;

  constructor(scene: Phaser.Scene, stage: Area, kind: Belonging | undefined) {
    this.scene = scene;
    this.demo = kind && DEMOS[kind];
    const inner = {
      x: stage.x + BORDER,
      width: stage.width - 2 * BORDER,
      top: stage.y + BORDER,
      bottom: stage.y + stage.height - BORDER,
    };
    const middle = Math.round(inner.x + inner.width / 2);
    const isFar = this.demo?.flying ?? this.demo?.fuse ?? this.demo?.shines ?? this.demo?.prey ?? this.demo?.insect;
    if (this.demo?.pulls) {
      this.startX = middle - Math.round((DISTANCE.pulled + TILE) / 2) + TILE / 2;
      this.targetX = this.startX + DISTANCE.pulled;
    } else {
      this.startX = middle;
      // On a narrow stage the target moves closer, so that it is there as a whole.
      this.targetX = Math.min(middle + (isFar ? DISTANCE.far : DISTANCE.near), inner.x + inner.width - TILE / 2);
    }
    this.feetY = Math.round((inner.top + inner.bottom) / 2) + HALF_HERO;
    const tileY = this.feetY - 3;
    this.addGround(inner, { x: this.targetX - TILE / 2, y: tileY - TILE / 2 });
    if (this.demo?.ground === 'soil') this.addSoil(inner, this.targetX, tileY);
    this.target = this.add(this.targetX, tileY, ['objects', 0]);
    this.held = this.add(0, 0, ['objects', 0]);
    this.hero = this.add(this.startX, this.feetY, ['hero', HERO_WALK_FRAMES.right[0]]).setOrigin(0.5, FEET_ORIGIN_Y);
    this.flying = this.add(0, tileY, ['objects', 0]);
    this.burst = this.add(this.targetX, tileY, ['objects', 0]);
    this.chained = new ChainedHook(scene);
    this.line = scene.add.graphics();
    this.stageTop = inner.top;
    this.rays = [addRay(scene), addRay(scene)];
    this.night = scene.add
      .rectangle(inner.x, inner.top, inner.width, inner.bottom - inner.top, NIGHT, NIGHT_ALPHA)
      .setOrigin(0);
    this.render(0);
  }

  render(seconds: number): void {
    const { demo } = this;
    if (demo?.prey) {
      this.night.setVisible(false);
      this.renderAngling(demo, demo.prey, seconds % ANGLING.cycle);
      return;
    }
    if (demo?.insect) {
      this.night.setVisible(false);
      this.renderNetting(demo, demo.insect, seconds % NETTING.cycle);
      return;
    }
    const time = seconds % CYCLE;
    const acting = demo ? (time - ACT_AT) / ACT_SECONDS : -1;
    const isActing = acting >= 0 && acting < 1;
    const flight = (time - ACT_AT) / FLIGHT_SECONDS;
    const hitAt = ACT_AT + (demo?.flying ? FLIGHT_SECONDS : ACT_SECONDS / 2);
    const bursting = (time - hitAt) / BURST_SECONDS;

    this.night.setVisible(demo?.isNight === true && time < hitAt);
    if (demo?.shines) {
      this.renderMirror(demo, time >= ACT_AT, time - ACT_AT);
      return;
    }
    if (demo?.shield) {
      this.renderGuard(demo, demo.shield, flight, bursting);
      return;
    }
    if (demo?.fuse) {
      this.renderFuse(demo, demo.fuse, time - ACT_AT);
      return;
    }
    if (demo?.pulls) {
      this.renderPull(demo, flight);
      return;
    }
    const swing = demo?.swing;
    if (isActing && swing) this.show(this.hero, ['weapons', at(swingFrames(swing, 'right'), acting)]);
    else this.show(this.hero, ['hero', HERO_WALK_FRAMES.right[0]]);
    this.show(this.target, time < hitAt ? demo?.before : demo?.after);
    this.show(this.held, isActing ? demo?.held : undefined);
    this.held.setPosition(this.startX + 9, this.feetY - (demo?.held?.[0] === 'items' ? 2 : 6));
    this.show(this.flying, flight >= 0 && flight < 1 ? demo?.flying : undefined);
    this.flying.x = Math.round(this.startX + 10 + (this.targetX - this.startX - 10) * Math.max(0, flight));
    this.show(this.burst, demo && bursting >= 0 && bursting < 1 ? at(demo.burst, bursting) : undefined);
  }

  /** The hook flies to the post, then the chain pulls the hero across. The same picture as outside. */
  private renderPull({ before, burst }: Demo, flight: number): void {
    const pulled = Math.min(1, Math.max(0, flight - 1));
    this.hero.x = Math.round(this.startX + (this.targetX - TILE - this.startX) * pulled);
    this.show(this.hero, ['hero', HERO_WALK_FRAMES.right[0]]);
    this.show(this.target, before);
    this.show(this.held, undefined);
    this.show(this.flying, undefined);
    if (flight >= 0 && pulled < 1) {
      const { y } = this.target;
      const hook = { x: this.startX + (this.targetX - this.startX) * Math.min(1, flight), y };
      this.chained.show({ hand: { x: this.hero.x, y }, hook, direction: 'right' });
    } else this.chained.hide();
    const bursting = ((flight - 1) * FLIGHT_SECONDS) / BURST_SECONDS;
    this.show(this.burst, bursting >= 0 && bursting < 1 ? at(burst, bursting) : undefined);
  }

  /** Light falls from above. As soon as the shield is up, it goes on to the target. */
  private renderMirror(demo: Demo, isUp: boolean, shining: number): void {
    const [falling, turned] = this.rays;
    const middle = { x: this.startX, y: this.feetY - 6 };
    const top = { x: this.startX, y: this.stageTop };
    if (falling) showRay(falling, { from: top, to: middle });
    if (turned) showRay(turned, isUp ? { from: middle, to: { x: this.targetX - 4, y: middle.y } } : undefined);
    const bursting = shining / BURST_SECONDS;
    this.show(this.target, isUp ? demo.after : demo.before);
    this.show(this.held, isUp ? demo.held : undefined);
    this.held.setPosition(this.startX + 5, this.feetY + 1);
    this.show(this.flying, undefined);
    this.show(this.burst, bursting >= 0 && bursting < 1 ? at(demo.burst, bursting) : undefined);
  }

  /** Cast, wait, bite, catch. The same pictures as outside. */
  private renderAngling({ burst }: Demo, prey: Picture, time: number): void {
    const { flight, biteAt, catchAt, sag, floatTop } = ANGLING;
    const isCaught = time >= catchAt;
    const isBiting = time >= biteAt && !isCaught;
    const flown = Math.min(1, Math.max(0, (time - ACT_AT) / flight));
    const isOut = time >= ACT_AT && !isCaught;
    const { frame, x, y, tip } = HELD_RODS[time < ACT_AT ? 'raised' : 'right'];
    this.show(this.hero, ['hero', (isCaught ? HERO_CARRY_FRAMES.down : HERO_WALK_FRAMES.right)[0]]);
    this.show(this.held, isCaught ? undefined : ['angling', frame]);
    this.held.setPosition(this.startX + x, this.feetY + y);

    const from = { x: this.startX + tip.x, y: this.feetY + tip.y };
    const float = { x: Math.round(from.x + (this.targetX - from.x) * flown), y: Math.round(from.y + (this.feetY - 3 - from.y) * flown) };
    this.show(this.flying, isOut ? ['fishing', isBiting ? FISHING_FRAMES.sunk : FISHING_FRAMES.float] : undefined);
    this.flying.setPosition(float.x, float.y);
    if (flown < 1) this.flying.setCrop(FLOAT_BODY.x, FLOAT_BODY.y, FLOAT_BODY.width, FLOAT_BODY.height);
    else this.flying.setCrop();
    this.line.setVisible(isOut);
    if (isOut) drawLine(this.line, from, { x: float.x - 1, y: float.y - (isBiting ? 0 : floatTop) }, isBiting ? 0 : sag);

    // It jumps over to the hero, above the raised hands.
    this.show(this.target, isCaught ? prey : isBiting ? ['objects', OBJECT_FRAMES.exclamation] : undefined);
    if (isCaught) this.holdUp(this.target);
    else this.target.setPosition(this.targetX, this.feetY - TILE - 3);
    const splashing = [ACT_AT + flight, biteAt, catchAt].map((start) => (time - start) / BURST_SECONDS).find((share) => share >= 0 && share < 1);
    this.show(this.burst, splashing === undefined ? undefined : at(burst, splashing));
  }

  private holdUp(image: Phaser.GameObjects.Image): void {
    const { rise, half, aside, low } = HOLD;
    const isLow = this.feetY - rise - half < this.stageTop;
    image.setPosition(this.startX + (isLow ? aside : 0), this.feetY - (isLow ? low : rise));
  }

  /** The same pictures as outside. */
  private renderNetting({ burst }: Demo, { wings, caught }: NonNullable<Demo['insect']>, time: number): void {
    const { swingAt, swing, catchAt, reach, flap, height } = NETTING;
    const isCaught = time >= catchAt;
    const held = at(HELD_NETS.right, Math.max(0, (time - swingAt) / swing));
    this.show(this.hero, ['hero', (isCaught ? HERO_CARRY_FRAMES.down : HERO_WALK_FRAMES.right)[0]]);
    this.show(this.held, time >= swingAt && !isCaught ? ['netting', held.frame] : undefined);
    this.held.setPosition(this.startX + held.x, this.feetY + held.y);
    // It sways from side to side and comes down right where the net goes.
    const away = Math.max(0, 1 - time / swingAt);
    const beat = Math.floor(time / flap);
    this.show(this.target, isCaught ? caught : wings[beat % wings.length]);
    if (isCaught) this.holdUp(this.target);
    else {
      const x = this.startX + reach + 14 * away + 5 * Math.sin(away * 3 * Math.PI);
      this.target.setPosition(Math.round(x), this.feetY - Math.round(height + 12 * away));
    }
    this.show(this.flying, undefined);
    const bursting = (time - catchAt) / BURST_SECONDS;
    this.show(this.burst, bursting >= 0 && bursting < 1 ? at(burst, bursting) : undefined);
    this.burst.setPosition(this.startX + reach, this.feetY - height);
  }

  private renderFuse(demo: Demo, bomb: Picture, burning: number): void {
    const bursting = (burning - FUSE_SECONDS) / BURST_SECONDS;
    this.show(this.target, bursting < 0 ? demo.before : demo.after);
    this.show(this.held, undefined);
    this.show(this.flying, burning >= 0 && bursting < 0 ? bomb : undefined);
    this.flying.x = this.targetX - TILE;
    this.show(this.burst, bursting >= 0 && bursting < 1 ? at(demo.burst, bursting) : undefined);
  }

  /** There and back again. A monster that comes itself leaves its place meanwhile. */
  private renderGuard(demo: Demo, shield: Picture, flight: number, bursting: number): void {
    const isFlying = flight >= 0 && flight < 2;
    this.show(this.target, isFlying && demo.flying === demo.before ? undefined : demo.before);
    this.show(this.held, shield);
    this.held.setPosition(this.startX + 5, this.feetY + 1);
    this.show(this.flying, isFlying ? demo.flying : undefined);
    const near = this.startX + 14;
    this.flying.x = Math.round(near + (this.targetX - near) * Math.abs(1 - flight));
    this.show(this.burst, bursting >= 0 && bursting < 1 ? at(demo.burst, bursting) : undefined);
    this.burst.x = near - 4;
  }

  destroy(): void {
    this.chained.destroy();
    [...this.images, ...this.rays.flat(), this.night, this.line].forEach((image) => {
      image.destroy();
    });
  }

  /** Tiles around the one of the target. What reaches over the edge is cut off. */
  private addGround(stage: Stage, target: Point): void {
    const { x, width, top, bottom } = stage;
    // Whoever is pulled crosses the river, otherwise the target lies in it.
    const start = this.demo?.pulls ? -3 : -1;
    const first = Math.floor((x - target.x) / TILE);
    for (let y = target.y - Math.ceil((target.y - top) / TILE) * TILE; y < bottom; y += TILE) {
      for (let column = first; target.x + column * TILE < x + width; column++) {
        const bank = this.demo?.ground === 'river' ? RIVER[column - start] : undefined;
        this.addTile(stage, { x: target.x + column * TILE, y }, ['overworld', bank ?? GRASS]);
      }
    }
  }

  /** The smallest bed, as far as the stage shows it. */
  private addSoil(stage: Stage, x: number, y: number): void {
    SOIL.forEach((line, row) => {
      line.forEach((frame, column) => {
        this.addTile(stage, { x: x + (column - 1.5) * TILE, y: y + (row - 1.5) * TILE }, ['magic', frame]);
      });
    });
  }

  private addTile({ x, width, top, bottom }: Stage, corner: Point, picture: Picture): void {
    const left = Math.max(0, x - corner.x);
    const hidden = Math.max(0, top - corner.y);
    const [right, low] = [Math.min(TILE, x + width - corner.x), Math.min(TILE, bottom - corner.y)];
    if (right <= left || low <= hidden) return;
    this.add(corner.x, corner.y, picture).setOrigin(0).setCrop(left, hidden, right - left, low - hidden);
  }

  private add(x: number, y: number, [sheet, frame]: Picture): Phaser.GameObjects.Image {
    const image = this.scene.add.image(x, y, dressedKey(sheet), frame);
    this.images.push(image);
    return image;
  }

  private show(image: Phaser.GameObjects.Image, picture: Picture | undefined): void {
    image.setVisible(picture !== undefined);
    if (!picture) return;
    const [sheet, frame] = picture;
    image.setTexture(dressedKey(sheet), frame);
    // Large pictures stand on the same ground.
    if (sheet === 'weapons') image.setOrigin(0.5, SWING_ORIGIN_Y);
    else if (image === this.hero) image.setOrigin(0.5, FEET_ORIGIN_Y);
    else image.setOrigin(0.5, sheet === 'trees' ? TREE_ORIGIN_Y : sheet === 'posts' ? POST_ORIGIN_Y : 0.5);
  }
}

/** Frame of a sequence for a progress from 0 to 1. */
function at<T>(frames: readonly T[], progress: number): T {
  const frame = frames[Math.min(frames.length - 1, Math.floor(progress * frames.length))];
  if (frame === undefined) throw new Error('A picture sequence is empty.');
  return frame;
}
