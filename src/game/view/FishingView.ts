import type Phaser from 'phaser';
import { speciesOf } from '../../content/species';
import { SHEETS } from '../../content/tilesets';
import { OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { catchFrames, FISHING_FRAMES, FLOAT_BODY, ITEM_FRAMES, HELD_RODS, SHADOW_FRAMES } from '../../content/tilesets/z4kids';
import { DIRECTIONS, type Direction, type Place, type Point, type Rarity } from '../../core/place';
import type { Fishing, GameState, SimulationConfig } from '../../core/state';
import { figureDepth } from './depth';
import { drawLine, showEffect } from './sprites';

/** Share of the cast in which the rod swings back before the float flies. */
const SWING_SHARE = 0.35;
const FLIGHT_HEIGHT = 18;
/** The line hangs slack until something pulls. */
const SLACK = 7;
/** The line is tied to the top of the float. */
const FLOAT_TOP = 5;
/** So long before the nibbling the shadow comes into sight. */
const APPROACH_SECONDS = 2;
const APPROACH_TILES = 2;
/** From the middle of a shadow to its nose. */
const NOSES: Readonly<Record<Rarity, number>> = { common: 5, uncommon: 8, rare: 12 };
const TAIL_BEATS = 5;
const NUDGES_PER_SECOND = 6;
/** In the water: above the ground, below the lilies. */
const SHADOW_DEPTH = -0.5;
/** Above everybody and also above the dark. */
const TOP_DEPTH = 100_002;
const MARK_OFFSET = 17;
/** From the exclamation mark to the key beside it. */
const KEY_DISTANCE = 14;
/** The catch above the raised hands. */
const CATCH_OFFSET = 24;
/** Further down than the tile ahead. */
const IN_FRONT = 20;
const GLINT_MS = 120;
const GLINT_RADIUS = 20;

/** Rod, line, float, whoever swims below, and the catch in the raised hands. */
export class FishingView {
  private readonly scene: Phaser.Scene;
  private readonly config: SimulationConfig;
  private readonly rod: Phaser.GameObjects.Image;
  private readonly line: Phaser.GameObjects.Graphics;
  private readonly float: Phaser.GameObjects.Image;
  private readonly shadow: Phaser.GameObjects.Image;
  private readonly mark: Phaser.GameObjects.Image;
  /** Shows what to press, until the first catch. */
  private readonly key: Phaser.GameObjects.Image;
  private readonly caught: Phaser.GameObjects.Image;
  private glints = 0;

  constructor(scene: Phaser.Scene, config: SimulationConfig) {
    this.scene = scene;
    this.config = config;
    this.rod = scene.add.image(0, 0, SHEETS.angling.key);
    this.line = scene.add.graphics();
    this.float = scene.add.image(0, 0, SHEETS.fishing.key);
    this.shadow = scene.add.image(0, 0, SHEETS.angling.key).setDepth(SHADOW_DEPTH);
    this.mark = scene.add.image(0, 0, SHEETS.objects.key, OBJECT_FRAMES.exclamation).setDepth(TOP_DEPTH);
    this.key = scene.add.image(0, 0, SHEETS.items.key).setDepth(TOP_DEPTH);
    this.caught = scene.add.image(0, 0, SHEETS.catches.key).setDepth(TOP_DEPTH);
  }

  /** `hero` is the drawn position of the player. */
  render(state: GameState, hero: Point, isTouch: boolean): void {
    const { fishing, player, talk, catches } = state;
    this.renderRod(state, hero);
    this.renderFloat(fishing, player.facing, hero);
    this.renderShadow(state);
    this.mark.setVisible(fishing?.phase === 'bite');
    if (fishing) this.mark.setPosition(fishing.x, fishing.y - MARK_OFFSET - (this.beat(4) % 2));
    this.key
      .setVisible(this.mark.visible && catches.length === 0)
      .setPosition(this.mark.x + KEY_DISTANCE, this.mark.y);
    if (isTouch) this.key.setTexture(SHEETS.fishing.key, FISHING_FRAMES.rodKey);
    else this.key.setTexture(SHEETS.items.key, ITEM_FRAMES.xKey);
    const discovery = talk?.part === 'catch' ? talk.species : undefined;
    this.renderCatch(discovery ?? player.action?.species, hero, discovery !== undefined);
  }

  private renderRod({ fishing, player }: GameState, hero: Point): void {
    const { action, facing } = player;
    const isGesture = action?.tool === 'rod' && action.species === undefined;
    this.rod.setVisible(fishing !== undefined || isGesture);
    if (!this.rod.visible) return;
    const isRaised = fishing
      ? this.castShare(fishing) < SWING_SHARE
      : action !== undefined && action.remaining > this.config.fishing.handSeconds / 2;
    const { frame, isFlipped = false, x, y } = HELD_RODS[isRaised ? 'raised' : facing];
    this.rod
      .setFrame(frame)
      .setFlipX(isFlipped)
      .setPosition(hero.x + x, hero.y + y)
      // Held out in front it is nearer than anybody who stands there.
      .setDepth(figureDepth(player.y) + { up: -1, left: 1, right: 1, down: IN_FRONT }[facing]);
  }

  private renderFloat(fishing: Fishing | undefined, facing: Direction, hero: Point): void {
    const flown = fishing ? (this.castShare(fishing) - SWING_SHARE) / (1 - SWING_SHARE) : -1;
    const isOut = fishing !== undefined && flown >= 0;
    this.float.setVisible(isOut);
    this.line.setVisible(isOut);
    if (!fishing || !isOut) return;
    const tip = { x: hero.x + HELD_RODS[facing].tip.x, y: hero.y + HELD_RODS[facing].tip.y };
    const isFlying = flown < 1;
    const at = {
      x: Math.round(tip.x + (fishing.x - tip.x) * flown),
      y: Math.round(tip.y + (fishing.y - tip.y) * flown - 4 * FLIGHT_HEIGHT * flown * (1 - flown)),
    };
    // Now and then it dips by a pixel, the water is never quite still.
    const dip = fishing.phase === 'wait' && this.beat(1.2) % 2 === 1 ? 1 : 0;
    this.float
      .setFrame(floatFrame(fishing, this.beat(NUDGES_PER_SECOND)))
      .setPosition(at.x, at.y + dip)
      .setDepth(at.y);
    if (isFlying) this.float.setCrop(FLOAT_BODY.x, FLOAT_BODY.y, FLOAT_BODY.width, FLOAT_BODY.height);
    else this.float.setCrop();
    const isPulled = fishing.phase === 'bite';
    const end = { x: at.x - 1, y: at.y + dip + (isPulled ? 0 : -FLOAT_TOP) };
    drawLine(this.line, tip, end, isPulled ? 0 : Math.round(SLACK * flown));
    this.line.setDepth(Math.max(figureDepth(hero.y), at.y) + 2);
  }

  /** Comes from open water, nudges the float, pulls it down, and swims back if nobody reacts. */
  private renderShadow(state: GameState): void {
    const { fishing } = state;
    const place = this.config.places[state.place];
    this.shadow.setVisible(fishing !== undefined && fishing.phase !== 'cast');
    if (!place || !fishing || fishing.phase === 'cast') return;
    const { phase, remaining, species } = fishing;
    const { away, tiles } = openWater(place, fishing, state.player.facing);
    const near = NOSES[species.rarity] + 2;
    const way = tiles * place.tileSize;
    // From 0 at the float to 1 where it comes into sight.
    const share =
      phase === 'wait' ? remaining / APPROACH_SECONDS
      : phase === 'escape' ? 1 - remaining / this.config.fishing.escapeSeconds
      : 0;
    const nudge = phase === 'nibble' ? (this.beat(NUDGES_PER_SECOND) % 2) * 3 : 0;
    const distance = phase === 'bite' ? near - 4 : near + nudge + way * share;
    const isSideways = DIRECTIONS[away].x !== 0;
    const { side, down } = SHADOW_FRAMES[species.rarity];
    const beat = this.beat(phase === 'escape' || phase === 'bite' ? 2 * TAIL_BEATS : TAIL_BEATS) % 2;
    const { x: ahead, y: below } = DIRECTIONS[away];
    // It looks at the float, unless it flees from there.
    const gaze = phase === 'escape' ? 1 : -1;
    this.shadow
      .setFrame((isSideways ? side : down)[beat === 0 ? 0 : 1])
      .setFlip(isSideways && ahead * gaze < 0, !isSideways && below * gaze < 0)
      .setPosition(Math.round(fishing.x + ahead * distance), Math.round(fishing.y + 3 + below * distance))
      .setAlpha(Math.min(1, Math.max(0, 1.6 * (1 - share))));
  }

  /** Something new glitters all around. */
  private renderCatch(id: string | undefined, hero: Point, isNew: boolean): void {
    const species = id === undefined ? undefined : speciesOf(id);
    this.caught.setVisible(species !== undefined);
    if (!species) return;
    const at = { x: hero.x, y: hero.y - CATCH_OFFSET };
    this.caught.setFrame(catchFrames(species.id).picture).setPosition(at.x, at.y);
    const glints = Math.floor(this.scene.time.now / GLINT_MS);
    if (!isNew || glints === this.glints) return;
    this.glints = glints;
    // Steps of 5 eighths, so that the glints do not run in a circle.
    const angle = (glints * 5 * Math.PI) / 4;
    const glint = { x: Math.round(at.x + Math.cos(angle) * GLINT_RADIUS), y: Math.round(at.y + Math.sin(angle) * GLINT_RADIUS * 0.7) };
    showEffect(this.scene, glint, 'objects', OBJECT_FRAMES.sparkle);
  }

  private castShare({ phase, remaining }: Fishing): number {
    return phase === 'cast' ? 1 - remaining / this.config.fishing.castSeconds : 1;
  }

  /** Counts up so many times per second. */
  private beat(perSecond: number): number {
    return Math.floor((this.scene.time.now / 1000) * perSecond);
  }
}

function floatFrame({ phase }: Fishing, beat: number): number {
  if (phase === 'bite') return FISHING_FRAMES.sunk;
  return phase === 'nibble' && beat % 2 === 1 ? FISHING_FRAMES.nudged : FISHING_FRAMES.float;
}

/** The direction with the most water beside the float, at first away from the player. */
function openWater(
  { water, tileSize }: Place,
  { x, y }: Point,
  facing: Direction,
): { readonly away: Direction; readonly tiles: number } {
  const [column, row] = [Math.floor(x / tileSize), Math.floor(y / tileSize)];
  const sides: readonly Direction[] = DIRECTIONS[facing].x === 0 ? ['right', 'left'] : ['down', 'up'];
  return [facing, ...sides]
    .map((away) => {
      let tiles = 0;
      const { x: dx, y: dy } = DIRECTIONS[away];
      while (tiles < APPROACH_TILES && water[row + dy * (tiles + 1)]?.[column + dx * (tiles + 1)]) tiles++;
      return { away, tiles };
    })
    .reduce((best, other) => (other.tiles > best.tiles ? other : best));
}
