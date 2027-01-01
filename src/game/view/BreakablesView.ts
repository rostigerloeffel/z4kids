import type Phaser from 'phaser';
import { SHEETS, sheetOf } from '../../content/tilesets';
import { breakableFrames, MAGIC_FRAMES, SHAFT_FRAME } from '../../content/tilesets/z4kids';
import type { PlaceMap } from '../../content/world/assemble';
import { scatter } from '../../content/world/terrain';
import { potAhead } from '../../core/breakables';
import { isSameTile, sceneAt, type BreakableKind, type Place, type Point } from '../../core/place';
import type { GameState, SimulationConfig } from '../../core/state';
import type { Device } from '../input/device';
import { figureDepth } from './depth';
import { sinkInto, type FallPose } from './fall';
import { showKey } from './keys';
import { showEffect } from './sprites';
import { sway } from './wind';

/** Everything else vanishes completely. */
const LEAVES_STUBBLE: readonly BreakableKind[] = ['bush', 'grass'];
/** From the feet of the hero to the middle of the blades. */
const FEET_OFFSET = 1;
/** The key is above the pot, or below it when the hero stands above and would be covered. */
const HINT_OFFSET = 17;
/** Distance of the carried pot to the feet of the hero. */
const CARRY_HEIGHT = 21;

/** Every other tile, irregularly, so that no pattern repeats across a meadow. */
function isMirrored(x: number, y: number): boolean {
  return scatter(x / 16, y / 16) < 0.5;
}

/** Bushes, grass, crates and pots of the visible scenes, and the pot in the hands or in the air. */
export class BreakablesView {
  private readonly scene: Phaser.Scene;
  private readonly place: Place;
  private readonly map: PlaceMap;
  private readonly homes: readonly number[];
  /** What hides a shaft. */
  private readonly shafts: ReadonlySet<number>;
  private readonly images = new Map<number, Phaser.GameObjects.Image>();
  /** Blades in front of whoever wades through the grass. */
  private readonly feet: Phaser.GameObjects.Image;
  private readonly pot: Phaser.GameObjects.Image;
  private readonly hint: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene, place: Place, map: PlaceMap) {
    this.scene = scene;
    this.place = place;
    this.map = map;
    this.homes = place.breakables.map(({ position }) => sceneAt(place, position));
    this.shafts = new Set(
      place.breakables.flatMap(({ position }, index) =>
        place.shafts.some((shaft) => isSameTile(shaft.position, position, place.tileSize)) ? [index] : [],
      ),
    );
    this.feet = scene.add
      .image(0, 0, SHEETS.breakables.key, breakableFrames(map.sheet).feet)
      .setVisible(false);
    this.pot = scene.add.image(0, 0, SHEETS.objects.key).setVisible(false);
    this.hint = scene.add.image(0, 0, SHEETS.items.key).setVisible(false);
  }

  render(state: GameState, config: SimulationConfig, visible: ReadonlySet<number>, device: Device): void {
    const broken = new Set(state.broken);
    // What remains of a hedge gets a clean end instead of a cut edge.
    const cut = new Set(state.broken.map((index) => this.map.breakables[index]?.part?.of));
    this.place.breakables.forEach(({ kind, position: { x, y } }, index) => {
      const image = this.images.get(index);
      const isGone = broken.has(index);
      const isShaft = this.shafts.has(index);
      if (!visible.has(this.homes[index] ?? -1) || (isGone && !isShaft && !LEAVES_STUBBLE.includes(kind))) {
        image?.destroy();
        this.images.delete(index);
        return;
      }
      const shown = image ?? this.scene.add.image(x, y, SHEETS.objects.key).setFlipX(kind === 'grass' && isMirrored(x, y));
      this.images.set(index, shown);
      if (isGone && isShaft) {
        shown.setTexture(SHEETS.village.key, SHAFT_FRAME).setDepth(0);
      } else if (isGone) {
        // The stubble shows where something has been cut.
        const { stubble } = breakableFrames(this.map.sheet);
        shown.setTexture(SHEETS.breakables.key, stubble).setDepth(0);
      } else {
        const { tuft } = breakableFrames(this.map.sheet);
        if (kind === 'grass') sway(shown, SHEETS.breakables.key, tuft, this.scene.time.now / 1000);
        else this.dress(shown, index, cut);
        // Grass lies flat on the ground, one walks over it. Everything else stands in the way.
        shown.setDepth(kind === 'grass' ? 0 : y + this.place.tileSize / 2);
      }
    });
    this.renderHint(state, config, device);
  }

  /** After the hero, whose drawn position it follows. */
  renderFeet({ player, broken, transition }: GameState, hero: Point): void {
    const isWading =
      transition?.kind !== 'fall' &&
      this.place.breakables.some(
        ({ kind, position }, index) =>
          kind === 'grass' && isSameTile(position, hero, this.place.tileSize) && !broken.includes(index),
      );
    this.feet.setVisible(isWading);
    if (isWading) this.feet.setPosition(hero.x, hero.y - FEET_OFFSET).setDepth(figureDepth(player.y) + 0.5);
  }

  /** After the hero, whose drawn position it follows. */
  renderPot({ player, thrown }: GameState, config: SimulationConfig, hero: Point, fall: FallPose | undefined): void {
    const index = player.carrying ?? thrown?.pot;
    this.pot.setVisible(index !== undefined);
    if (index === undefined) return;
    this.dress(this.pot, index);
    this.pot.setCrop().clearTint();
    if (thrown && player.carrying === undefined) {
      const height = Math.round(CARRY_HEIGHT * Math.sqrt(Math.max(0, thrown.range / config.breaking.throwRange)));
      this.pot.setPosition(Math.round(thrown.x), Math.round(thrown.y) - height).setDepth(figureDepth(thrown.y) + 1);
    } else {
      const { x, y } = fall?.offset ?? { x: 0, y: 0 };
      this.pot.setPosition(hero.x + x, hero.y + y - CARRY_HEIGHT).setDepth(figureDepth(player.y) + 1);
      if (fall) sinkInto(this.pot, fall, this.pot.y - this.pot.height / 2);
    }
  }

  /** Leaves or shards fly apart. */
  showPieces(at: Point, kind: BreakableKind): void {
    if (kind === 'withered' || kind === 'icicle') {
      showEffect(this.scene, at, 'magic', MAGIC_FRAMES.burst[kind === 'icicle' ? 'ice' : 'fire']);
      return;
    }
    const row = kind === 'pot' || kind === 'crate' ? kind : this.map.sheet;
    showEffect(this.scene, at, 'breakables', breakableFrames(row).pieces);
  }

  destroy(): void {
    this.images.forEach((image) => {
      image.destroy();
    });
    this.feet.destroy();
    this.pot.destroy();
    this.hint.destroy();
  }

  private renderHint(state: GameState, config: SimulationConfig, device: Device): void {
    const target = this.place.breakables[potAhead(state, config, this.place)];
    this.hint.setVisible(target !== undefined && !state.talk && !state.transition);
    if (!target) return;
    const { x, y } = target.position;
    showKey(this.hint, device, 'use')
      .setPosition(x, state.player.facing === 'down' ? y + HINT_OFFSET : y - HINT_OFFSET)
      .setDepth(y + 2 * this.place.tileSize);
  }

  private dress(image: Phaser.GameObjects.Image, index: number, cut?: ReadonlySet<number | undefined>): void {
    const item = this.map.breakables[index];
    if (!item) return;
    const frame = item.part && cut?.has(item.part.of) ? item.part.rest : item.frame;
    image.setTexture(SHEETS[sheetOf(item.sheet, this.map.sheet)].key, frame);
  }
}
