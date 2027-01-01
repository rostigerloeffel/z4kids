import Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { HERO_CARRY_FRAMES, HERO_SWORD_FRAMES, HERO_WALK_FRAMES } from '../../content/tilesets/armm1998';
import { isShieldResting, isStaff, isWeapon } from '../../core/gear';
import { DIRECTIONS, type Direction, type ShieldKind } from '../../core/place';
import type { CombatConfig, GameState, PlayerState, SimulationConfig, Wardrobe } from '../../core/state';
import { GEAR_FRAMES, HELD_SHIELDS, swingFrames } from '../../content/tilesets/z4kids';
import { ANGLES } from './ItemsView';
import { dress, dressedKey } from './outfit';
import { figureDepth } from './depth';
import { addItem } from './sprites';

const GAITS = { walk: HERO_WALK_FRAMES, carry: HERO_CARRY_FRAMES } as const;
const WALK_FPS = 8;
/** The position in the core is at the feet, not in the center of the picture. */
const FEET_ORIGIN_Y = 0.625;
/** The same feet in the larger pictures of the other weapons. */
const SWING_ORIGIN_Y = 36 / 64;
const BOW_DISTANCE = 9;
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

/** From here the hero drops into a room from above. */
const DROP_HEIGHT = 72;

/** Draws the hero. Reads the state from the core and never changes it. */
export class PlayerView {
  readonly sprite: Phaser.GameObjects.Sprite;
  private readonly scene: Phaser.Scene;
  private worn?: Wardrobe['worn'];
  private readonly bow: Phaser.GameObjects.Image;
  private readonly shield: Phaser.GameObjects.Image;
  private readonly lantern: Phaser.GameObjects.Image;
  private readonly weapons: CombatConfig['weapons'];
  private readonly staffSeconds: number;

  constructor(scene: Phaser.Scene, { combat, magic }: Pick<SimulationConfig, 'combat' | 'magic'>) {
    this.scene = scene;
    this.weapons = combat.weapons;
    this.staffSeconds = magic.staffSeconds;
    this.bow = addItem(scene, { x: 0, y: 0 }, 'bow');
    this.lantern = scene.add.image(0, 0, SHEETS.gear.key, GEAR_FRAMES.heldLantern);
    this.shield = scene.add.image(0, 0, SHEETS.items.key);
    this.sprite = scene.add.sprite(0, 0, dressedKey('hero')).setOrigin(0.5, FEET_ORIGIN_Y);

    for (const [name, directions] of Object.entries(GAITS)) {
      for (const [direction, frames] of Object.entries<readonly number[]>(directions)) {
        this.sprite.anims.create({
          key: `${name}-${direction}`,
          frames: frames.map((frame) => ({ key: dressedKey('hero'), frame })),
          frameRate: WALK_FPS,
          repeat: -1,
        });
      }
    }
  }

  render(
    previous: PlayerState,
    { player: current, gear, talk, fishing }: Pick<GameState, 'player' | 'gear' | 'talk' | 'fishing'>,
    alpha: number,
    fall: number,
    drop: number,
  ): void {
    this.sprite.setPosition(
      Math.round(Phaser.Math.Linear(previous.x, current.x, alpha)),
      Math.round(Phaser.Math.Linear(previous.y, current.y, alpha)),
    );
    this.sprite.setDepth(figureDepth(current.y));
    this.sprite.setAlpha(current.invulnerable > 0 ? HURT_ALPHA : 1);

    const { action, facing } = current;
    const ahead = DIRECTIONS[facing];
    this.bow
      .setVisible(action?.tool === 'bow')
      .setPosition(this.sprite.x + ahead.x * BOW_DISTANCE, this.sprite.y + ahead.y * BOW_DISTANCE - 2)
      .setAngle(ANGLES[facing])
      .setDepth(figureDepth(current.y) + (facing === 'up' ? -1 : 1));
    this.shield.setVisible(false);
    this.lantern.setVisible(false);
    this.sprite.setCrop();
    this.sprite.setOrigin(0.5, FEET_ORIGIN_Y);
    if (fall > 0) {
      const turn = FALL_TURNS[Math.floor(fall * FALL_TURNS.length)] ?? 'down';
      this.sprite.anims.stop();
      this.sprite.setTexture(dressedKey('hero'), HERO_WALK_FRAMES[turn][0]);
      const { width, height } = this.sprite;
      const sunk = Math.round(height * FEET_ORIGIN_Y * fall);
      this.sprite.setCrop(0, 0, width, Math.max(0, Math.round(height * FEET_ORIGIN_Y) + 4 - sunk));
      this.sprite.y += sunk;
      return;
    }
    if (drop > 0) {
      this.sprite.anims.stop();
      this.sprite.setTexture(dressedKey('hero'), HERO_WALK_FRAMES[facing][0]);
      // Faster and faster, like everything that falls. Only the picture is up there, camera and light stay below.
      const height = Math.round(DROP_HEIGHT * (1 - (1 - drop) ** 2));
      this.sprite.setOrigin(0.5, FEET_ORIGIN_Y + height / this.sprite.height);
      return;
    }
    if (action && isWeapon(action.tool)) {
      const { tool, remaining } = action;
      const progress = 1 - remaining / this.weapons[tool].seconds;
      if (tool === 'sword') this.showAction('heroSword', HERO_SWORD_FRAMES[facing], progress);
      else this.showAction('weapons', swingFrames(tool, facing), progress);
      return;
    }
    if (action?.tool === 'staff' && isStaff(gear.item)) {
      this.showAction('weapons', swingFrames(gear.item, facing), 1 - action.remaining / this.staffSeconds);
      return;
    }
    if (talk?.part === 'catch' || action?.species !== undefined) {
      // Both hands hold up the catch, FishingView draws it.
      this.sprite.anims.stop();
      this.sprite.setTexture(dressedKey('hero'), HERO_CARRY_FRAMES.down[0]);
      return;
    }
    const gait = current.carrying === undefined ? 'walk' : 'carry';
    if (current.moving) {
      this.sprite.anims.play(`${gait}-${facing}`, true);
    } else {
      this.sprite.anims.stop();
      this.sprite.setTexture(dressedKey('hero'), GAITS[gait][facing][0]);
    }
    if (gear.item === 'lantern' && current.carrying === undefined) this.showLantern(current);
    if (gear.shield && !isShieldResting(gear) && !action && !fishing && current.carrying === undefined) this.showShield(gear.shield, current);
  }

  /** Changes clothes as soon as others are worn. */
  dress({ worn }: Wardrobe): void {
    if (worn === this.worn) return;
    this.worn = worn;
    dress(this.scene, worn);
  }

  /** What the hero swings is part of the picture. */
  private showAction(sheet: 'heroSword' | 'weapons', frames: readonly number[], progress: number): void {
    this.sprite.anims.stop();
    this.sprite.setTexture(dressedKey(sheet), frames[Math.min(frames.length - 1, Math.floor(progress * frames.length))]);
    if (sheet === 'weapons') this.sprite.setOrigin(0.5, SWING_ORIGIN_Y);
  }

  /** Always in the hand while it is chosen. It goes up when it flares. */
  private showLantern({ facing, action, y }: PlayerState): void {
    const { x: offsetX, y: offsetY } = LANTERN_PLACES[facing];
    const isRaised = action?.tool === 'lantern';
    this.lantern
      .setVisible(true)
      .setPosition(this.sprite.x + (isRaised ? 0 : offsetX), this.sprite.y + (isRaised ? -20 : offsetY))
      .setAlpha(this.sprite.alpha)
      .setDepth(figureDepth(y) + (facing === 'up' && !isRaised ? -1 : 1));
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
      .setDepth(figureDepth(y) + (facing === 'up' ? -1 : 1));
  }
}
