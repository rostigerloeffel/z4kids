import Phaser from 'phaser';
import { PROPS, type Light, type Prop } from '../../content/tilesets/armm1998/props';
import type { PlaceMap } from '../../content/world/assemble';
import { scatter } from '../../content/world/terrain';
import { sceneAt, type Place, type Point } from '../../core/place';
import { isSwitchOn } from '../../core/puzzle';
import type { GameState } from '../../core/state';
import { nightOf } from './night';

const COLOR = [255, 160, 64] as const;
/** Brightens what is dark and warms what is as bright as snow, neither does both. */
const SHARES = { brighten: 0.8, warm: 0.4 } as const;
/** From the inside to the outside. `reach` is the share of the radius. */
const RINGS = [
  { reach: 0.34, alpha: 0.28 },
  { reach: 0.56, alpha: 0.2 },
  { reach: 0.78, alpha: 0.13 },
  { reach: 1, alpha: 0.07 },
] as const;
/** The light breathes by whole pixels. So little that it never flashes. */
const BREATHS = 3;
const BREATHS_PER_SECOND = 5;
/** When a fire has gone out its light draws in, in pixels per millisecond, until it is this small. */
const FADE_PER_MS = 0.09;
const SMALLEST = 6;
/** Above everybody who stands in the light, below the dark. */
const DEPTH = 99_999;

/** Fire that moves: a spell, a shot or a monster. `x` and `y` are where it is drawn. */
export interface Fire extends Point {
  /** Unique among everything that moves. */
  readonly id: string;
  readonly radius: number;
}

interface FixedGlow {
  readonly glow: Glow;
  readonly center: Point;
  readonly radius: number;
  readonly scene: number;
  /** The torch or hearth that has to burn first. */
  readonly switchIndex?: number;
}

/** Flickering light around everything that burns. */
export class GlowView {
  private readonly scene: Phaser.Scene;
  private readonly place: Place;
  private readonly isNight: (x: number, y: number) => boolean;
  private readonly fixed: readonly FixedGlow[];
  private readonly moving = new Map<string, { readonly glow: Glow; fire: Fire }>();

  constructor(scene: Phaser.Scene, place: Place, map: PlaceMap) {
    this.scene = scene;
    this.place = place;
    const { tileSize } = place;
    this.isNight = nightOf(scene, map, tileSize);
    this.fixed = [
      ...map.props.flatMap(({ prop, column, row }) =>
        prop.light ? [this.fix({ x: column * tileSize, y: row * tileSize }, prop.light)] : [],
      ),
      ...place.switches.flatMap(({ kind, position }, switchIndex) => {
        if (kind !== 'torch' && kind !== 'hearth') return [];
        const prop = kind === 'torch' ? PROPS.brazier : PROPS.warmFireplace;
        return [{ ...this.fix(cornerOf(prop, position, tileSize), prop.light), switchIndex }];
      }),
    ];
  }

  /** `visible` are the scenes in the picture, `fires` is what burns and moves. */
  render(state: GameState, visible: ReadonlySet<number>, fires: readonly Fire[]): void {
    const beat = Math.floor((this.scene.time.now / 1000) * BREATHS_PER_SECOND) % 997;
    const breath = (index: number): number => Math.floor(scatter(beat, index) * BREATHS);
    this.fixed.forEach(({ glow, center, radius, scene, switchIndex }, index) => {
      const isBurning = switchIndex === undefined || isSwitchOn(this.place, state, switchIndex);
      if (isBurning && visible.has(scene)) glow.show(center, radius - breath(index));
      else glow.hide();
    });

    const burning = new Set(fires.map(({ id }) => id));
    for (const [id, { glow, fire }] of this.moving) {
      if (burning.has(id)) continue;
      const radius = fire.radius - this.scene.game.loop.delta * FADE_PER_MS;
      if (radius < SMALLEST) {
        glow.destroy();
        this.moving.delete(id);
      } else {
        this.moving.set(id, { glow, fire: { ...fire, radius } });
        glow.show(fire, Math.round(radius));
      }
    }
    fires.forEach((fire, index) => {
      const glow = this.moving.get(fire.id)?.glow ?? new Glow(this.scene, fire.id, fire.radius, this.isNight);
      this.moving.set(fire.id, { glow, fire });
      glow.show(fire, fire.radius - breath(index + 0.5));
    });
  }

  destroy(): void {
    [...this.fixed, ...this.moving.values()].forEach(({ glow }) => {
      glow.destroy();
    });
    this.moving.clear();
  }

  private fix(corner: Point, { x, y, radius }: Light): FixedGlow {
    const center = { x: corner.x + x, y: corner.y + y };
    const id = `${String(center.x)}-${String(center.y)}`;
    return { glow: new Glow(this.scene, id, radius, this.isNight), center, radius, scene: sceneAt(this.place, center) };
  }
}

/** Rings of light. They only fall on what is there, never on the darkness around a room. */
class Glow {
  private readonly scene: Phaser.Scene;
  private readonly key: string;
  private readonly reach: number;
  private readonly isNight: (x: number, y: number) => boolean;
  private texture?: Phaser.Textures.CanvasTexture;
  /** One on top of the other. */
  private images: readonly Phaser.GameObjects.Image[] = [];
  /** What the texture shows, drawing it again is not free. */
  private shown = '';

  constructor(scene: Phaser.Scene, id: string, reach: number, isNight: (x: number, y: number) => boolean) {
    this.scene = scene;
    this.key = `glow-${id}`;
    this.reach = reach;
    this.isNight = isNight;
  }

  show({ x, y }: Point, radius: number): void {
    this.texture ??= this.create();
    const shown = `${String(x)} ${String(y)} ${String(radius)}`;
    if (this.shown !== shown) this.draw(x - this.reach, y - this.reach, radius);
    this.shown = shown;
    this.images.forEach((image) => image.setPosition(x, y).setVisible(true));
  }

  hide(): void {
    this.images.forEach((image) => image.setVisible(false));
  }

  destroy(): void {
    this.images.forEach((image) => {
      image.destroy();
    });
    if (this.texture) this.scene.textures.remove(this.texture);
  }

  /** Only what is seen at least once takes up memory. */
  private create(): Phaser.Textures.CanvasTexture | undefined {
    const texture = this.scene.textures.createCanvas(this.key, 2 * this.reach, 2 * this.reach) ?? undefined;
    const add = (blend: Phaser.BlendModes, alpha: number): Phaser.GameObjects.Image =>
      this.scene.add.image(0, 0, this.key).setBlendMode(blend).setAlpha(alpha).setDepth(DEPTH);
    this.images = [add(Phaser.BlendModes.NORMAL, SHARES.warm), add(Phaser.BlendModes.ADD, SHARES.brighten)];
    return texture;
  }

  private draw(left: number, top: number, radius: number): void {
    if (!this.texture) return;
    const { context } = this.texture;
    const size = 2 * this.reach;
    const pixels = context.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const share = Math.hypot(x - this.reach + 0.5, y - this.reach + 0.5) / radius;
        const ring = RINGS.find(({ reach }) => share <= reach);
        if (!ring || this.isNight(left + x, top + y)) continue;
        const at = (y * size + x) * 4;
        pixels.data[at] = COLOR[0];
        pixels.data[at + 1] = COLOR[1];
        pixels.data[at + 2] = COLOR[2];
        pixels.data[at + 3] = Math.round(ring.alpha * 255);
      }
    }
    context.putImageData(pixels, 0, 0);
    this.texture.refresh();
  }
}

/** The position of a switch is the middle of its lowest row. */
function cornerOf({ frames }: Prop, { x, y }: Point, tileSize: number): Point {
  return { x: x - ((frames[0]?.length ?? 1) * tileSize) / 2, y: y + tileSize / 2 - frames.length * tileSize };
}
