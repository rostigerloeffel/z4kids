import type Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { DIGIT_FRAMES, OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { MAGIC_FRAMES } from '../../content/tilesets/z4kids';
import { nextStaff } from '../../core/magic';
import type { GameState, Weapon } from '../../core/state';
import { DEFAULT_FRAME, type Frame, type Insets } from './frame';
import { addItem } from './sprites';

const MARGIN = 10;
const HEART_SPACING = 14;
const DIGIT_SPACING = 11;
const DIGITS = 3;
/** Distance of the staff below the hearts. */
const STAFF_OFFSET = 17;
const ICON_SPACING = 15;

type Hint = 'sword' | 'bow';

/**
 * Hearts on the left, coins and keys on the right. The weapons with their keys are at the bottom
 * until they have been used once, and the speaker while the sound is off. The equipped staff is below the hearts.
 */
export class HudView {
  private readonly scene: Phaser.Scene;
  private readonly hearts: Phaser.GameObjects.Image[] = [];
  private readonly digits: Phaser.GameObjects.Image[];
  private readonly coin: Phaser.GameObjects.Image;
  private readonly hints: Readonly<Record<Hint, readonly Phaser.GameObjects.Image[]>>;
  private readonly used = new Set<Weapon>();
  /** The equipped staff with its key, then the next one with the key for swapping. */
  private readonly staff: Phaser.GameObjects.Image;
  private readonly castKey: Phaser.GameObjects.Image;
  private readonly nextStaff: Phaser.GameObjects.Image;
  private readonly swapKey: Phaser.GameObjects.Image;
  private hasSwapped = false;
  private staffCount = 0;
  private lastStaff?: GameState['staff'];
  private readonly keys: Phaser.GameObjects.Image[] = [];
  private readonly muted: Phaser.GameObjects.Image;
  private edges = edgesOf(DEFAULT_FRAME);

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.digits = Array.from({ length: DIGITS }, () => this.object(DIGIT_FRAMES[0]));
    this.coin = this.object(OBJECT_FRAMES.coin[0]);
    this.muted = addItem(scene, { x: 0, y: 0 }, 'muted');
    const magic = (frame: number) => scene.add.image(0, 0, SHEETS.magic.key, frame).setVisible(false);
    this.staff = magic(MAGIC_FRAMES.staff.fire);
    this.castKey = magic(MAGIC_FRAMES.castKey);
    this.nextStaff = magic(MAGIC_FRAMES.staff.fire);
    this.swapKey = magic(MAGIC_FRAMES.swapKey);
    const hint = (items: readonly ('sword' | 'spaceKey' | 'bow' | 'xKey')[]) =>
      items.map((item) => addItem(scene, { x: 0, y: 0 }, item));
    this.hints = { sword: hint(['sword', 'spaceKey']), bow: hint(['bow', 'xKey']) };
  }

  /** Moves everything to the edges of the picture. */
  setFrame(frame: Frame): void {
    this.edges = edgesOf(frame);
    const { left, right, top, bottom } = this.edges;
    this.digits.forEach((digit, index) => {
      digit.setPosition(right - (DIGITS - 1 - index) * DIGIT_SPACING, top);
    });
    this.coin.setPosition(right - DIGITS * DIGIT_SPACING - 3, top);
    this.muted.setPosition(right, bottom);
    const place = (images: readonly Phaser.GameObjects.Image[], x: number) => {
      images.forEach((image, index) => image.setPosition(x + index * ICON_SPACING, bottom));
    };
    place(this.hints.sword, left);
    place(this.hints.bow, left + 2 * ICON_SPACING + 8);
    [this.staff, this.castKey, this.nextStaff, this.swapKey].forEach((image, index) => {
      image.setPosition(left + index * ICON_SPACING + (index > 1 ? 8 : 0), top + STAFF_OFFSET);
    });
  }

  render(state: GameState, isMuted: boolean, isTouch: boolean): void {
    const { player, score, keys, place } = state;
    this.renderStaff(state, isTouch);
    // The touch buttons already show the weapons and the speaker.
    this.muted.setVisible(isMuted && !isTouch);
    if (player.action) this.used.add(player.action.weapon);
    for (const weapon of ['sword', 'bow'] as const) {
      const isVisible = !isTouch && !this.used.has(weapon);
      this.hints[weapon].forEach((image) => image.setVisible(isVisible));
    }
    const { hearts: frames } = OBJECT_FRAMES;
    for (let index = 0; index < player.maxHealth / 2; index++) {
      const heart = (this.hearts[index] ??= this.object(frames[0]));
      heart.setPosition(this.edges.left + index * HEART_SPACING, this.edges.top);
      const halves = player.health - 2 * index;
      heart.setFrame(halves >= 2 ? frames[0] : halves === 1 ? frames[2] : frames[4]);
    }

    const text = String(Math.min(score, 10 ** DIGITS - 1)).padStart(DIGITS, '0');
    this.digits.forEach((digit, index) => {
      digit.setFrame(DIGIT_FRAMES[Number(text[index])] ?? DIGIT_FRAMES[0]);
    });

    const count = keys[place] ?? 0;
    while (this.keys.length < count) {
      this.keys.push(addItem(this.scene, { x: 0, y: 0 }, 'key'));
    }
    this.keys.forEach((key, index) => {
      key.setPosition(this.edges.right - index * ICON_SPACING, this.edges.top + 16);
      key.setVisible(index < count);
    });
  }

  /** The touch buttons show the staffs themselves. The keys vanish once they have been used. */
  private renderStaff(state: GameState, isTouch: boolean): void {
    const { staff, staffs } = state;
    const next = nextStaff(state);
    if (staff !== this.lastStaff) {
      // A found staff is in the hand at once, that was no swap.
      this.hasSwapped ||= staffs.length === this.staffCount && this.lastStaff !== undefined;
      this.lastStaff = staff;
      this.staffCount = staffs.length;
    }
    this.staff.setVisible(staff !== undefined && !isTouch);
    this.castKey.setVisible(staff !== undefined && !isTouch && !this.used.has('staff'));
    const isHinting = next !== undefined && !isTouch && !this.hasSwapped;
    this.nextStaff.setVisible(isHinting);
    this.swapKey.setVisible(isHinting);
    if (staff) this.staff.setFrame(MAGIC_FRAMES.staff[staff]);
    if (next) this.nextStaff.setFrame(MAGIC_FRAMES.staff[next]);
  }

  private object(frame: number): Phaser.GameObjects.Image {
    return this.scene.add.image(0, 0, SHEETS.objects.key, frame);
  }
}

/** Centers of the outermost symbols, in pixels of the overlay. */
function edgesOf({ width, height, overlayZoom, insets }: Frame): Insets {
  return {
    left: insets.left / overlayZoom + MARGIN,
    right: (width - insets.right) / overlayZoom - MARGIN,
    top: insets.top / overlayZoom + MARGIN,
    bottom: (height - insets.bottom) / overlayZoom - MARGIN,
  };
}
