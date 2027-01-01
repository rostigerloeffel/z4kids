import type Phaser from 'phaser';
import { SHEETS, SOFT_GROUNDS, type SheetName, type SoftGround } from '../../content/tilesets';
import { sheetAt, TILE_SIZE, type PlaceMap } from '../../content/world/assemble';
import { DIRECTIONS, type Point } from '../../core/place';
import type { GameState } from '../../core/state';
import { Footprints, strengthOf } from './footprints';

/** From the position of the hero down to the soles. */
const SOLE_OFFSET = 4;
/** On the ground, but below everything that lies on it. */
const DEPTH = -0.4;
/** Sole and heel, in pixels ahead of the middle of the print. Between them the ground stays as it is. */
const PARTS = [{ from: 0, to: 1 }, { from: -2, to: -2 }] as const;
/** So much around its middle has to be soft, otherwise the print would stick out over the edge. */
const CORNERS = [[-1, -1], [1, -1], [-1, 1], [1, 1]] as const;
/** The hollow and the light on its lower rim. */
const COLORS: Readonly<Record<SoftGround, { readonly hollow: number; readonly rim: number }>> = {
  snow: { hollow: 0x9db4d4, rim: 0xffffff },
  sand: { hollow: 0xb98a50, rim: 0xfff0c4 },
};

/** Footprints of the hero in snow and sand. They fade after some seconds. */
export class FootprintsView {
  private readonly scene: Phaser.Scene;
  private readonly maps: Readonly<Partial<Record<string, PlaceMap>>>;
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly footprints = new Footprints();
  /** Pixels per tile picture, four numbers each. */
  private readonly pictures = new Map<string, Uint8ClampedArray>();
  private readonly softColors = new Map<SheetName, ReadonlySet<string>>();
  private place?: string;

  constructor(scene: Phaser.Scene, maps: Readonly<Partial<Record<string, PlaceMap>>>) {
    this.scene = scene;
    this.maps = maps;
    this.graphics = scene.add.graphics().setDepth(DEPTH);
  }

  /** `hero` is the drawn position of the player. */
  render({ place, player, transition }: GameState, hero: Point, seconds: number): void {
    if (this.place !== place) this.footprints.clear();
    this.place = place;
    this.footprints.age(seconds);
    const isInAir = transition?.kind === 'fall' || transition?.kind === 'drop';
    const map = this.maps[place];
    this.footprints.follow({ x: hero.x, y: hero.y + SOLE_OFFSET }, player.facing, player.moving && !isInAir, (foot) =>
      map && this.groundBelow(map, foot),
    );
    this.draw();
  }

  private draw(): void {
    this.graphics.clear();
    for (const print of this.footprints.prints) {
      const { hollow, rim } = COLORS[print.ground];
      const ahead = DIRECTIONS[print.facing];
      const strength = strengthOf(print);
      for (const { from, to } of PARTS) {
        const ends = [from, to].map((along) => ({ x: print.x + ahead.x * along, y: print.y + ahead.y * along }));
        // Across the way every part is as wide as the boot.
        const left = Math.min(...ends.map(({ x }) => x)) - Math.abs(ahead.y);
        const top = Math.min(...ends.map(({ y }) => y)) - Math.abs(ahead.x);
        const width = 1 + Math.abs(ahead.x) * (to - from) + Math.abs(ahead.y) * 2;
        const height = 1 + Math.abs(ahead.y) * (to - from) + Math.abs(ahead.x) * 2;
        this.graphics.fillStyle(rim, strength).fillRect(left, top + height, width, 1);
        this.graphics.fillStyle(hollow, strength).fillRect(left, top, width, height);
      }
    }
  }

  private groundBelow(map: PlaceMap, { x, y }: Point): SoftGround | undefined {
    const [ground, ...others] = CORNERS.map(([dx, dy]) => this.groundAt(map, { x: x + dx, y: y + dy }));
    return others.every((other) => other === ground) ? ground : undefined;
  }

  /** What one sees there counts, not the tile: paths and shores have ragged edges. */
  private groundAt(map: PlaceMap, { x, y }: Point): SoftGround | undefined {
    const tile = [Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE)] as const;
    const sheet = sheetAt(map, tile);
    const pixel = (x - tile[0] * TILE_SIZE) + (y - tile[1] * TILE_SIZE) * TILE_SIZE;
    for (const layer of [...map.layers].reverse()) {
      const frame = layer[tile[1]]?.[tile[0]] ?? -1;
      const color = frame < 0 ? undefined : colorAt(this.pictureOf(sheet, frame), pixel);
      if (color) return this.softColorsOf(sheet).has(color) ? SOFT_GROUNDS[sheet]?.ground : undefined;
    }
    return undefined;
  }

  private softColorsOf(sheet: SheetName): ReadonlySet<string> {
    const known = this.softColors.get(sheet);
    if (known) return known;
    const colors = new Set(
      (SOFT_GROUNDS[sheet]?.frames ?? []).flatMap((frame) => {
        const picture = this.pictureOf(sheet, frame);
        return Array.from({ length: TILE_SIZE * TILE_SIZE }, (_, pixel) => colorAt(picture, pixel) ?? '');
      }),
    );
    this.softColors.set(sheet, colors);
    return colors;
  }

  private pictureOf(sheet: SheetName, frame: number): Uint8ClampedArray {
    const name = `${sheet} ${String(frame)}`;
    const known = this.pictures.get(name);
    if (known) return known;
    const source = this.scene.textures.get(SHEETS[sheet].key).getSourceImage() as HTMLImageElement;
    const columns = Math.floor(source.width / TILE_SIZE);
    const canvas = document.createElement('canvas');
    [canvas.width, canvas.height] = [TILE_SIZE, TILE_SIZE];
    const context = canvas.getContext('2d');
    context?.drawImage(source, -(frame % columns) * TILE_SIZE, -Math.floor(frame / columns) * TILE_SIZE);
    const picture = context?.getImageData(0, 0, TILE_SIZE, TILE_SIZE).data ?? new Uint8ClampedArray();
    this.pictures.set(name, picture);
    return picture;
  }
}

/** Nothing for shadows and gaps, there the ground below shows through. */
function colorAt(picture: Uint8ClampedArray, pixel: number): string | undefined {
  const [red = 0, green = 0, blue = 0, alpha = 0] = picture.subarray(pixel * 4, pixel * 4 + 4);
  return alpha === 255 ? `${String(red)},${String(green)},${String(blue)}` : undefined;
}
