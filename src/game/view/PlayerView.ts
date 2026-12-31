import Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { HERO_CARRY_FRAMES, HERO_SWORD_FRAMES, HERO_WALK_FRAMES } from '../../content/tilesets/armm1998';
import { isShieldResting, isStaff, isWeapon } from '../../core/gear';
import { DIRECTIONS, type Direction, type ShieldKind } from '../../core/place';
import type { CombatConfig, GameState, PlayerState } from '../../core/state';
import { GEAR_FRAMES, HELD_SHIELDS, MAGIC_FRAMES, swingFrames } from '../../content/tilesets/z4kids';
import { ANGLES } from './ItemsView';
import { addItem } from './sprites';

const GAITS = { walk: HERO_WALK_FRAMES, carry: HERO_CARRY_FRAMES } as const;
const WALK_FPS = 8;
/** The position in the core is at the feet, not in the center of the picture. */
const FEET_ORIGIN_Y = 0.625;
/** The same feet in the larger pictures of the other weapons. */
const SWING_ORIGIN_Y = 36 / 64;
const BOW_DISTANCE = 9;
const STAFF_DISTANCE = 8;
/** Where the shield sits on the arm. From behind only its edge looks out. */
const SHIELD_PLACES: Readonly<Record<Direction, { readonly x: number; readonly y: number }>> = {
  down: { x: 4, y: 1 },
  right: { x: 5, y: 1 },
  left: { x: -5, y: 1 },
  up: { x: -4, y: 0 },
};
/** The lantern hangs in the other hand. */
const LANTERN_PLACES: Readonly<Record<Direction, { readonly x: number; readonly y: number }>> = {
  down: { x: -6, y: 1 },
  right: { x: -4, y: 2 },
  left: { x: 4, y: 2 },
  up: { x: 6, y: 0 },
};
const HURT_ALPHA = 0.55;
/** While falling the hero turns around and sinks into the hole. */
const FALL_TURNS: readonly Direction[] = ['down', 'left', 'up', 'right', 'down', 'left', 'up', 'right'];

/** Draws the hero. Reads the state from the core and never changes it. */
export class PlayerView {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly bow: Phaser.GameObjects.Image;
  private readonly staff: Phaser.GameObjects.Image;
  private readonly shield: Phaser.GameObjects.Image;
  private readonly lantern: Phaser.GameObjects.Image;
  private readonly weapons: CombatConfig['weapons'];

  constructor(scene: Phaser.Scene, weapons: CombatConfig['weapons']) {
    this.weapons = weapons;
    this.bow = addItem(scene, { x: 0, y: 0 }, 'bow');
    this.staff = scene.add.image(0, 0, SHEETS.magic.key);
    this.lantern = scene.add.image(0, 0, SHEETS.gear.key, GEAR_FRAMES.heldLantern);
    this.shield = scene.add.image(0, 0, SHEETS.items.key);
    this.sprite = scene.add.sprite(0, 0, SHEETS.hero.key).setOrigin(0.5, FEET_ORIGIN_Y);

    for (const [name, directions] of Object.entries(GAITS)) {
      for (const [direction, frames] of Object.entries<readonly number[]>(directions)) {
        this.sprite.anims.create({
          key: `${name}-${direction}`,
          frames: frames.map((frame) => ({ key: SHEETS.hero.key, frame })),
          frameRate: WALK_FPS,
          repeat: -1,
        });
      }
    }
  }

  render(previous: PlayerState, { player: current, gear }: Pick<GameState, 'player' | 'gear'>, alpha: number, fall: number): void {
    this.sprite.setPosition(
      Math.round(Phaser.Math.Linear(previous.x, current.x, alpha)),
      Math.round(Phaser.Math.Linear(previous.y, current.y, alpha)),
    );
    this.sprite.setDepth(current.y);
    this.sprite.setAlpha(current.invulnerable > 0 ? HURT_ALPHA : 1);

    const { action, facing } = current;
    const ahead = DIRECTIONS[facing];
    this.bow
      .setVisible(action?.tool === 'bow')
      .setPosition(this.sprite.x + ahead.x * BOW_DISTANCE, this.sprite.y + ahead.y * BOW_DISTANCE - 2)
      .setAngle(ANGLES[facing])
      .setDepth(current.y + (facing === 'up' ? -1 : 1));
    // The staff is held up straight, whatever the direction.
    const staff = isStaff(gear.item) ? gear.item : undefined;
    this.staff.setVisible(action?.tool === 'staff' && staff !== undefined);
    if (staff) {
      this.staff
        .setFrame(MAGIC_FRAMES.held[staff])
        .setPosition(this.sprite.x + ahead.x * STAFF_DISTANCE, this.sprite.y - 6 + (facing === 'down' ? 5 : 0))
        .setDepth(current.y + (facing === 'up' ? -1 : 1));
    }
    this.shield.setVisible(false);
    this.lantern.setVisible(false);
    this.sprite.setCrop();
    this.sprite.setOrigin(0.5, FEET_ORIGIN_Y);
    if (fall > 0) {
      const turn = FALL_TURNS[Math.floor(fall * FALL_TURNS.length)] ?? 'down';
      this.sprite.anims.stop();
      this.sprite.setTexture(SHEETS.hero.key, HERO_WALK_FRAMES[turn][0]);
      const { width, height } = this.sprite;
      const sunk = Math.round(height * FEET_ORIGIN_Y * fall);
      this.sprite.setCrop(0, 0, width, Math.max(0, Math.round(height * FEET_ORIGIN_Y) + 4 - sunk));
      this.sprite.y += sunk;
      return;
    }
    if (action && isWeapon(action.tool)) {
      const { tool, remaining } = action;
      const frames = tool === 'sword' ? HERO_SWORD_FRAMES[facing] : swingFrames(tool, facing);
      const progress = 1 - remaining / this.weapons[tool].seconds;
      const frame = frames[Math.min(frames.length - 1, Math.floor(progress * frames.length))];
      this.sprite.anims.stop();
      this.sprite.setTexture((tool === 'sword' ? SHEETS.heroSword : SHEETS.weapons).key, frame);
      if (tool !== 'sword') this.sprite.setOrigin(0.5, SWING_ORIGIN_Y);
      return;
    }
    const gait = current.carrying === undefined ? 'walk' : 'carry';
    if (current.moving) {
      this.sprite.anims.play(`${gait}-${facing}`, true);
    } else {
      this.sprite.anims.stop();
      this.sprite.setTexture(SHEETS.hero.key, GAITS[gait][facing][0]);
    }
    if (gear.item === 'lantern' && current.carrying === undefined) this.showLantern(current);
    if (gear.shield && !isShieldResting(gear) && !action && current.carrying === undefined) this.showShield(gear.shield, current);
  }

  /** Always in the hand while it is chosen. It goes up when it flares. */
  private showLantern({ facing, action, y }: PlayerState): void {
    const { x: offsetX, y: offsetY } = LANTERN_PLACES[facing];
    const isRaised = action?.tool === 'lantern';
    this.lantern
      .setVisible(true)
      .setPosition(this.sprite.x + (isRaised ? 0 : offsetX), this.sprite.y + (isRaised ? -20 : offsetY))
      .setAlpha(this.sprite.alpha)
      .setDepth(y + (facing === 'up' && !isRaised ? -1 : 1));
  }

  /** Visible exactly as long as it holds something off. */
  private showShield(kind: ShieldKind, { facing, moving, y }: PlayerState): void {
    const { x: offsetX, y: offsetY } = SHIELD_PLACES[facing];
    const { sheet, front, side } = HELD_SHIELDS[kind];
    // The body dips with every second picture of the walk.
    const dip = moving && (this.sprite.anims.currentFrame?.index ?? 1) % 2 === 0 ? 1 : 0;
    this.shield
      .setVisible(true)
      .setTexture(SHEETS[sheet].key, facing === 'down' || facing === 'up' ? front : side)
      .setFlipX(facing === 'left')
      .setPosition(this.sprite.x + offsetX, this.sprite.y + offsetY + dip)
      .setAlpha(this.sprite.alpha)
      .setDepth(y + (facing === 'up' ? -1 : 1));
  }
}
