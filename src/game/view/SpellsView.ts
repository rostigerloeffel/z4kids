import Phaser from 'phaser';
import { SHEETS, sheetOf } from '../../content/tilesets';
import { PROPS } from '../../content/tilesets/armm1998/props';
import { MAGIC_FRAMES } from '../../content/tilesets/z4kids';
import type { PlaceMap } from '../../content/world/assemble';
import type { Point } from '../../core/place';
import type { GameState, Spell } from '../../core/state';
import { figureDepth } from './depth';
import type { Fire } from './GlowView';
import { syncSprites } from './sprites';
import { pointTo } from './upright';

const FLICKER_MS = 70;
const FIREBALL_RADIUS = 36;
/** Shortly before it melts, ice blinks slowly, less than three times a second. */
const MELTING_SECONDS = 2.5;
const MELTING_MS = 220;
const MELTING_ALPHA = 0.45;
/** Between the ground and everything that stands on it. */
const FLOE_DEPTH = -0.5;

/** Flying spells, floes on the water and grown bushes. */
export class SpellsView {
  private readonly scene: Phaser.Scene;
  private readonly bush: { readonly key: string; readonly frame: number };
  private readonly spells = new Map<number, Phaser.GameObjects.Image>();
  private readonly floes = new Map<number, Phaser.GameObjects.Image>();
  private readonly bushes = new Map<number, Phaser.GameObjects.Image>();

  constructor(scene: Phaser.Scene, map: PlaceMap) {
    this.scene = scene;
    const { sheet, frames } = PROPS.bush;
    this.bush = { key: SHEETS[sheetOf(sheet, map.sheet)].key, frame: frames[0]?.[0] ?? 0 };
  }

  render(previous: Pick<GameState, 'spells'>, current: Pick<GameState, 'spells' | 'frozen' | 'grown'>, alpha: number): void {
    const before = new Map(previous.spells.map((spell) => [spell.id, spell]));
    const { key } = SHEETS.magic;
    syncSprites(
      this.spells,
      current.spells,
      () => this.scene.add.image(0, 0, key),
      (image, spell) => {
        const from = before.get(spell.id) ?? spell;
        // Fire and earth look the same from all sides.
        if (spell.staff === 'ice') pointTo(image, 'magic', this.frameOf(spell), spell.direction);
        else image.setFrame(this.frameOf(spell));
        image
          .setPosition(
            Math.round(Phaser.Math.Linear(from.x, spell.x, alpha)),
            Math.round(Phaser.Math.Linear(from.y, spell.y, alpha)),
          )
          .setDepth(figureDepth(spell.y) + 1);
      },
    );
    syncSprites(
      this.floes,
      current.frozen.map((floe) => ({ ...floe, ...withId(floe) })),
      ({ x, y, id }) => {
        const { floes } = MAGIC_FRAMES;
        return this.scene.add.image(x, y, key, floes[id % floes.length]).setDepth(FLOE_DEPTH);
      },
      (image, { remaining }) => {
        const isPale = remaining < MELTING_SECONDS && Math.floor(this.scene.time.now / MELTING_MS) % 2 === 0;
        image.setAlpha(isPale ? MELTING_ALPHA : 1);
      },
    );
    syncSprites(
      this.bushes,
      current.grown.map(withId),
      ({ x, y }) => this.scene.add.image(x, y, this.bush.key, this.bush.frame).setDepth(y + 8),
      () => undefined,
    );
  }

  /** Of the spells only fire gives light. */
  fires(spells: GameState['spells']): Fire[] {
    return spells.flatMap(({ id, staff }) => {
      const image = this.spells.get(id);
      return image && staff === 'fire' ? [{ id: `spell-${String(id)}`, x: image.x, y: image.y, radius: FIREBALL_RADIUS }] : [];
    });
  }

  destroy(): void {
    this.render({ spells: [] }, { spells: [], frozen: [], grown: [] }, 1);
  }

  private frameOf({ staff }: Spell): number {
    const [first, second] = MAGIC_FRAMES.spell[staff];
    return Math.floor(this.scene.time.now / FLICKER_MS) % 2 === 0 ? first : second;
  }
}

/** Tiles have no number of their own, their position is unique. */
function withId({ x, y }: Point): Point & { readonly id: number } {
  return { x, y, id: Math.floor(x / 16) + 4096 * Math.floor(y / 16) };
}
