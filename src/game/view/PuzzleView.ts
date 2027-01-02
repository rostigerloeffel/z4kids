import type Phaser from 'phaser';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { PROPS } from '../../content/tilesets/armm1998/props';
import { CRYSTAL_FRAMES, ITEM_FRAMES, MAGIC_FRAMES, VANE_FRAMES, wareIcon } from '../../content/tilesets/z4kids';
import { chestTiles, type Place, type Point, type Treasure } from '../../core/place';
import { isGateOpen, isSwitchOn } from '../../core/puzzle';
import type { GameState } from '../../core/state';
import { addCrystal, addGate, addItem, addVane, outOfStep, play, snap } from './sprites';

const LAMP_SPACING = 12;
const LAMP_OFFSET = 14;
const BLOCK_SLIDE = 0.25;
const FLAME_FPS = 8;
/** A fire in a house is calmer, as everywhere on the map. */
const HEARTH_FPS = 6;
/** A hit sends the weathercock around until the picture is back from the gate, slower towards the end. */
const SPIN = { ms: 3800, turns: 9 };
const TREASURE_RISE = 18;
const TREASURE_MS = 900;

/** Levers, plates, gates, blocks and chests of a place. */
export class PuzzleView {
  private readonly scene: Phaser.Scene;
  private readonly place: Place;
  private readonly switches: Phaser.GameObjects.Image[];
  private readonly gates: Phaser.GameObjects.Image[][];
  /** One lamp per switch for every gate with several switches. They go out of sight with the gate. */
  private readonly lamps: { image: Phaser.GameObjects.Image; index: number; gate: number }[];
  private readonly blocks: Phaser.GameObjects.Image[];
  /** One image per tile. */
  private readonly chests: Phaser.GameObjects.Image[][];
  /** Far rim of a cold torch, one tile above the bowl, `undefined` for other switches. */
  private readonly rims: (Phaser.GameObjects.Image | undefined)[];
  /** What burns in a torch or hearth, `undefined` for other switches. */
  private readonly fires: (readonly Phaser.GameObjects.Sprite[] | undefined)[];

  /** When each weathercock was last hit. */
  private readonly spins = new Map<number, number>();

  constructor(scene: Phaser.Scene, place: Place) {
    this.scene = scene;
    this.place = place;
    const half = place.tileSize / 2;
    const object = ({ x, y }: Point): Phaser.GameObjects.Image =>
      scene.add.image(x, y, SHEETS.objects.key);

    this.switches = place.switches.map(({ kind, position }) =>
      (kind === 'crystal'
        ? addCrystal(scene, position, place.tileSize)
        : kind === 'vane'
          ? addVane(scene, position, place.tileSize)
          : object(position)
      ).setDepth(kind === 'plate' ? 0.1 : position.y + half),
    );
    this.rims = place.switches.map(({ kind, position: { x, y } }) =>
      kind === 'torch'
        ? scene.add.image(x, y - place.tileSize, SHEETS.magic.key, MAGIC_FRAMES.coldTorch.rim).setDepth(y + half)
        : undefined,
    );
    this.fires = place.switches.map(({ kind, position: { x, y } }) => {
      if (kind !== 'torch' && kind !== 'hearth') return undefined;
      const { sheet, frames, animation } = kind === 'torch' ? PROPS.brazier : PROPS.warmFireplace;
      const burn = (first: number, left: number, top: number): Phaser.GameObjects.Sprite => {
        const sprite = scene.add.sprite(left, top, SHEETS[sheet].key).setDepth(y + half + 0.1);
        play(sprite, sheet, outOfStep(animation, x, y).map((offset) => first + offset), kind === 'torch' ? FLAME_FPS : HEARTH_FPS);
        return sprite;
      };
      // Of a fireplace only the opening changes.
      return kind === 'torch'
        ? frames.map(([first = 0], row) => burn(first, x, y + (row - 1) * place.tileSize))
        : (frames.at(-1) ?? []).map((first, column) => burn(first, x + (2 * column - 1) * half, y));
    });
    this.gates = place.gates.map(({ tiles, opens }) =>
      opens.by === 'key'
        ? tiles.map((tile) => addItem(scene, tile, 'keyDoor').setDepth(tile.y + half))
        : addGate(scene, tiles, place.tileSize),
    );
    this.lamps = place.gates.flatMap(({ tiles, opens }, gate) => {
      if (opens.by !== 'switches' || opens.switches.length < 2) return [];
      const x = tiles.reduce((sum, tile) => sum + tile.x, 0) / tiles.length;
      const y = Math.min(...tiles.map((tile) => tile.y)) - LAMP_OFFSET;
      return opens.switches.map((index, order) => ({
        index,
        gate,
        image: addItem(
          scene,
          { x: x + (order - (opens.switches.length - 1) / 2) * LAMP_SPACING, y },
          'lampOff',
        ).setDepth(y + 2 * place.tileSize),
      }));
    });
    this.blocks = place.blocks.map((block) => addItem(scene, block, 'block'));
    this.chests = place.chests.map((chest) =>
      chestTiles(chest, place.tileSize).map((tile) => object(tile).setDepth(tile.y + half)),
    );
  }

  render(state: GameState): void {
    const { place } = this;
    this.switches.forEach((image, index) => {
      const isOn = isSwitchOn(place, state, index);
      const kind = place.switches[index]?.kind;
      if (kind === 'torch') {
        image.setTexture(SHEETS.magic.key, MAGIC_FRAMES.coldTorch.bowl);
        // The flames cover the far rim, it would only show through their gaps.
        this.rims[index]?.setVisible(!isOn);
        this.fires[index]?.forEach((fire) => fire.setVisible(isOn));
        return;
      }
      if (kind === 'hearth') {
        // The cold fireplace is part of the map.
        image.setVisible(false);
        this.fires[index]?.forEach((fire) => fire.setVisible(isOn));
        return;
      }
      if (kind === 'crystal') {
        image.setFrame(CRYSTAL_FRAMES[isOn ? 1 : 0]);
        return;
      }
      if (kind === 'vane') {
        image.setFrame(this.vaneFrame(index, isOn));
        return;
      }
      const frames =
        kind === 'plate' ? OBJECT_FRAMES.plate : OBJECT_FRAMES.lever;
      image.setFrame(frames[isOn ? 1 : 0]);
    });
    this.gates.forEach((images, index) => {
      const isOpen = isGateOpen(place, state, index);
      images.forEach((image) => image.setVisible(!isOpen));
    });
    this.lamps.forEach(({ image, index, gate }) => {
      image.setVisible(!isGateOpen(place, state, gate));
      image.setFrame(ITEM_FRAMES[isSwitchOn(place, state, index) ? 'lampOn' : 'lampOff']);
    });
    this.blocks.forEach((image, index) => {
      const target = state.blocks[index];
      if (!target) return;
      // In the core the block jumps by one tile, in the picture it slides.
      const slide = (from: number, to: number): number =>
        to - Math.trunc((to - from) * (1 - BLOCK_SLIDE));
      image.setPosition(slide(image.x, target.x), slide(image.y, target.y));
      image.setDepth(image.y + place.tileSize / 2);
    });
    const opened = state.opened[state.place] ?? [];
    this.chests.forEach((images, index) => {
      const lid = opened.includes(index) ? 1 : 0;
      images.forEach((image, part) => {
        const frame = images.length > 1 ? OBJECT_FRAMES.bigChest[lid][part] : OBJECT_FRAMES.chest[lid];
        image.setFrame(frame ?? OBJECT_FRAMES.chest[lid]);
      });
    });
  }

  spinVane(at: Point): void {
    this.place.switches.forEach(({ kind, position }, index) => {
      if (kind === 'vane' && position.x === at.x && position.y === at.y) this.spins.set(index, this.scene.time.now);
    });
  }

  /** At first it is stuck and looks to the left. Turned, it shines and looks to where its gate is. */
  private vaneFrame(index: number, isOn: boolean): number {
    if (!isOn) return VANE_FRAMES.tarnished[2];
    const share = Math.min(1, (this.scene.time.now - (this.spins.get(index) ?? -Infinity)) / SPIN.ms);
    const quarters = Math.round(4 * SPIN.turns * (1 - (1 - share) ** 2));
    return VANE_FRAMES.polished[quarters % 4] ?? VANE_FRAMES.polished[0];
  }

  /** The content visibly rises from the chest. */
  showTreasure({ x, y }: Point, content: Treasure): void {
    const { kind } = content;
    const isGreat = kind === 'gear' || kind === 'costume' || kind === 'container';
    if (isGreat) {
      const { sheet, frame } = wareIcon(content);
      this.showSign({ x, y }, sheet, frame);
      return;
    }
    const image =
      kind === 'key'
        ? addItem(this.scene, { x, y }, 'key')
        : this.scene.add.image(
            x,
            y,
            SHEETS.objects.key,
            kind === 'coins' ? OBJECT_FRAMES.coin[0] : OBJECT_FRAMES.heart[0],
          );
    this.raise(image, TREASURE_MS);
  }

  /** An item, another heart or a star is a great moment. */
  showSign({ x, y }: Point, sheet: SheetName, frame: number): void {
    this.raise(this.scene.add.image(x, y, SHEETS[sheet].key, frame), 2 * TREASURE_MS);
  }

  private raise(image: Phaser.GameObjects.Image, duration: number): void {
    const y = Math.round(image.y);
    image.setPosition(Math.round(image.x), y).setDepth(y + 2 * this.place.tileSize);
    this.scene.tweens.add({
      targets: image,
      y: y - TREASURE_RISE,
      duration,
      ease: 'Cubic.easeOut',
      onUpdate: snap(image),
      onComplete: () => {
        image.destroy();
      },
    });
  }

  destroy(): void {
    [
      ...this.switches,
      ...this.gates.flat(),
      ...this.lamps.map(({ image }) => image),
      ...this.blocks,
      ...this.chests.flat(),
      ...this.rims.flatMap((rim) => rim ?? []),
      ...this.fires.flatMap((fire) => fire ?? []),
    ].forEach((image) => {
      image.destroy();
    });
  }
}
