import type Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { ITEM_FRAMES } from '../../content/tilesets/z4kids';
import type { Place, Point, Treasure } from '../../core/place';
import { isGateOpen, isSwitchOn } from '../../core/puzzle';
import type { GameState } from '../../core/state';
import { addItem } from './sprites';

const LAMP_SPACING = 12;
const LAMP_OFFSET = 14;
const BLOCK_SLIDE = 0.25;
const TREASURE_RISE = 18;
const TREASURE_MS = 900;

/** Levers, plates, gates, blocks and chests of a place. */
export class PuzzleView {
  private readonly scene: Phaser.Scene;
  private readonly place: Place;
  private readonly switches: Phaser.GameObjects.Image[];
  private readonly gates: Phaser.GameObjects.Image[][];
  /** One lamp per switch for every gate with several switches. */
  private readonly lamps: { image: Phaser.GameObjects.Image; index: number }[];
  private readonly blocks: Phaser.GameObjects.Image[];
  private readonly chests: Phaser.GameObjects.Image[];

  constructor(scene: Phaser.Scene, place: Place) {
    this.scene = scene;
    this.place = place;
    const half = place.tileSize / 2;
    const object = ({ x, y }: Point): Phaser.GameObjects.Image =>
      scene.add.image(x, y, SHEETS.objects.key);

    this.switches = place.switches.map(({ kind, position }) =>
      object(position).setDepth(kind === 'plate' ? 0 : position.y + half),
    );
    this.gates = place.gates.map(({ tiles, opens }) =>
      tiles.map((tile) =>
        addItem(scene, tile, opens.by === 'key' ? 'keyDoor' : 'gate').setDepth(tile.y + half),
      ),
    );
    this.lamps = place.gates.flatMap(({ tiles, opens }) => {
      if (opens.by !== 'switches' || opens.switches.length < 2) return [];
      const x = tiles.reduce((sum, tile) => sum + tile.x, 0) / tiles.length;
      const y = Math.min(...tiles.map((tile) => tile.y)) - LAMP_OFFSET;
      return opens.switches.map((index, order) => ({
        index,
        image: addItem(
          scene,
          { x: x + (order - (opens.switches.length - 1) / 2) * LAMP_SPACING, y },
          'lampOff',
        ).setDepth(y + 2 * place.tileSize),
      }));
    });
    this.blocks = place.blocks.map((block) => addItem(scene, block, 'block'));
    this.chests = place.chests.map(({ position }) =>
      object(position).setDepth(position.y + half),
    );
  }

  render(state: GameState): void {
    const { place } = this;
    this.switches.forEach((image, index) => {
      const isOn = isSwitchOn(place, state, index);
      const frames =
        place.switches[index]?.kind === 'plate' ? OBJECT_FRAMES.plate : OBJECT_FRAMES.lever;
      image.setFrame(frames[isOn ? 1 : 0]);
    });
    this.gates.forEach((images, index) => {
      const isOpen = isGateOpen(place, state, index);
      images.forEach((image) => image.setVisible(!isOpen));
    });
    this.lamps.forEach(({ image, index }) => {
      image.setFrame(ITEM_FRAMES[isSwitchOn(place, state, index) ? 'lampOn' : 'lampOff']);
    });
    this.blocks.forEach((image, index) => {
      const target = state.blocks[index];
      if (!target) return;
      // In the core the block jumps by one tile, in the picture it slides.
      const slide = (from: number, to: number): number =>
        Math.abs(to - from) < 1 ? to : from + (to - from) * BLOCK_SLIDE;
      image.setPosition(slide(image.x, target.x), slide(image.y, target.y));
      image.setDepth(image.y + place.tileSize / 2);
    });
    const opened = state.opened[state.place] ?? [];
    this.chests.forEach((image, index) => {
      image.setFrame(OBJECT_FRAMES.chest[opened.includes(index) ? 1 : 0]);
    });
  }

  /** The content visibly rises from the chest. */
  showTreasure({ x, y }: Point, { kind }: Treasure): void {
    const image =
      kind === 'key'
        ? addItem(this.scene, { x, y }, 'key')
        : this.scene.add.image(
            x,
            y,
            SHEETS.objects.key,
            kind === 'coins' ? OBJECT_FRAMES.coin[0] : OBJECT_FRAMES.heart[0],
          );
    image.setDepth(y + 2 * this.place.tileSize);
    this.scene.tweens.add({
      targets: image,
      y: y - TREASURE_RISE,
      duration: TREASURE_MS,
      ease: 'Cubic.easeOut',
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
      ...this.chests,
    ].forEach((image) => {
      image.destroy();
    });
  }
}
