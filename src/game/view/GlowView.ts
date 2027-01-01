import Phaser from 'phaser';
import { PROPS, type Light, type Prop } from '../../content/tilesets/armm1998/props';
import { isCave, SHEETS } from '../../content/tilesets';
import { sheetAt, type PlaceMap } from '../../content/world/assemble';
import { scatter } from '../../content/world/terrain';
import { sceneAt, type Place, type Point } from '../../core/place';
import { isSwitchOn } from '../../core/puzzle';
import type { GameState } from '../../core/state';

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
const BREATHS = [0, 1, 2] as const;
const BREATHS_PER_SECOND = 5;
/** Above everybody who stands in the light, below the dark. */
const DEPTH = 99_999;

/** Picture of nothing but the darkness around the rooms, the same in all sheets of rooms. */
const NIGHT_FRAME = 42;

interface Glow {
  /** Names its textures. */
  readonly id: string;
  readonly center: Point;
  /** One on top of the other. */
  readonly images: readonly Phaser.GameObjects.Image[];
  readonly radius: number;
  readonly scene: number;
  /** The torch or hearth that has to burn first. */
  readonly switchIndex?: number;
}

/** Flickering light around everything that burns. */
export class GlowView {
  private readonly scene: Phaser.Scene;
  private readonly place: Place;
  private readonly map: PlaceMap;
  private readonly glows: readonly Glow[];

  constructor(scene: Phaser.Scene, place: Place, map: PlaceMap) {
    this.scene = scene;
    this.place = place;
    this.map = map;
    const { tileSize } = place;
    this.glows = [
      ...map.props.flatMap(({ prop, column, row }) =>
        prop.light ? [this.addGlow({ x: column * tileSize, y: row * tileSize }, prop.light)] : [],
      ),
      ...place.switches.flatMap(({ kind, position }, switchIndex) => {
        if (kind !== 'torch' && kind !== 'hearth') return [];
        const prop = kind === 'torch' ? PROPS.brazier : PROPS.warmFireplace;
        return [{ ...this.addGlow(cornerOf(prop, position, tileSize), prop.light), switchIndex }];
      }),
    ];
  }

  /** `visible` are the scenes in the picture. */
  render(state: GameState, visible: ReadonlySet<number>): void {
    const beat = Math.floor((this.scene.time.now / 1000) * BREATHS_PER_SECOND);
    this.glows.forEach((glow, index) => {
      const { images, scene, switchIndex } = glow;
      const isBurning = switchIndex === undefined || isSwitchOn(this.place, state, switchIndex);
      const isShown = isBurning && visible.has(scene);
      images.forEach((image) => image.setVisible(isShown));
      if (!isShown) return;
      const breath = BREATHS[Math.floor(scatter(beat % 997, index) * BREATHS.length)] ?? 0;
      const key = this.textureOf(glow, breath);
      images.forEach((image) => image.setTexture(key));
    });
  }

  destroy(): void {
    this.glows.forEach(({ id, images }) => {
      images.forEach((image) => {
        image.destroy();
      });
      BREATHS.forEach((breath) => {
        const key = `${id}-${String(breath)}`;
        if (this.scene.textures.exists(key)) this.scene.textures.remove(key);
      });
    });
  }

  private addGlow(corner: Point, { x, y, radius }: Light): Glow {
    const center = { x: corner.x + x, y: corner.y + y };
    const add = (blend: Phaser.BlendModes, alpha: number): Phaser.GameObjects.Image =>
      this.scene.add.image(center.x, center.y, SHEETS.flames.key).setBlendMode(blend).setAlpha(alpha).setDepth(DEPTH);
    return {
      id: `glow-${String(center.x)}-${String(center.y)}`,
      center,
      images: [add(Phaser.BlendModes.NORMAL, SHARES.warm), add(Phaser.BlendModes.ADD, SHARES.brighten)],
      radius,
      scene: sceneAt(this.place, center),
    };
  }

  /** Rings of light, drawn as soon as they are needed. They only fall on what is there, never on the darkness around a room. */
  private textureOf({ id, center, radius }: Glow, breath: number): string {
    const key = `${id}-${String(breath)}`;
    const { textures } = this.scene;
    if (textures.exists(key)) return key;
    const size = 2 * radius;
    const texture = textures.createCanvas(key, size, size);
    if (!texture) return key;
    const { context } = texture;
    const isNight = this.drawGround(context, { x: center.x - radius, y: center.y - radius }, size);
    const pixels = context.createImageData(size, size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const share = Math.hypot(x - radius + 0.5, y - radius + 0.5) / (radius - breath);
        const ring = RINGS.find(({ reach }) => share <= reach);
        if (ring && !isNight(x, y)) pixels.data.set([...COLOR, Math.round(ring.alpha * 255)], (y * size + x) * 4);
      }
    }
    context.putImageData(pixels, 0, 0);
    texture.refresh();
    return key;
  }

  /** Draws the ground below the light to find out where there is only darkness. */
  private drawGround(context: CanvasRenderingContext2D, corner: Point, size: number): (x: number, y: number) => boolean {
    const { tileSize } = this.place;
    const middle = { x: corner.x + size / 2, y: corner.y + size / 2 };
    const sheet = sheetAt(this.map, [Math.floor(middle.x / tileSize), Math.floor(middle.y / tileSize)]);
    if (!isCave(sheet) && sheet !== 'interior') return () => false;
    const draw = (frame: number, x: number, y: number): void => {
      const { cutX, cutY, source } = this.scene.textures.getFrame(SHEETS[sheet].key, frame);
      context.drawImage(source.image as HTMLImageElement, cutX, cutY, tileSize, tileSize, x, y, tileSize, tileSize);
    };
    draw(NIGHT_FRAME, 0, 0);
    const night = context.getImageData(0, 0, 1, 1).data;
    context.clearRect(0, 0, size, size);
    for (const layer of this.map.layers) {
      for (let row = Math.floor(corner.y / tileSize); row * tileSize < corner.y + size; row++) {
        for (let column = Math.floor(corner.x / tileSize); column * tileSize < corner.x + size; column++) {
          const frame = layer[row]?.[column] ?? -1;
          if (frame >= 0) draw(frame, column * tileSize - corner.x, row * tileSize - corner.y);
        }
      }
    }
    const { data } = context.getImageData(0, 0, size, size);
    return (x, y) => night.every((value, channel) => channel === 3 || data[(y * size + x) * 4 + channel] === value);
  }
}

/** The position of a switch is the middle of its lowest row. */
function cornerOf({ frames }: Prop, { x, y }: Point, tileSize: number): Point {
  return { x: x - ((frames[0]?.length ?? 1) * tileSize) / 2, y: y + tileSize / 2 - frames.length * tileSize };
}
