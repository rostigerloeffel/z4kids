import type Phaser from 'phaser';
import { SCREEN } from '../../content/balancing';
import { SHEETS } from '../../content/tilesets';
import { DIGIT_FRAMES, OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import type { GameState, Weapon } from '../../core/state';
import { addItem } from './sprites';

/** Lies above everything in the world. */
const HUD_DEPTH = 100_000;
const MARGIN = 10;
const HEART_SPACING = 14;
const DIGIT_SPACING = 11;
const DIGITS = 3;
const ICON_SPACING = 15;

/**
 * Hearts on the left, coins and keys on the right. The weapons with their keys are at the bottom
 * until they have been used once, and the speaker while the sound is off.
 */
export class HudView {
  private readonly scene: Phaser.Scene;
  private readonly hearts: Phaser.GameObjects.Image[] = [];
  private readonly digits: Phaser.GameObjects.Image[];
  private readonly hints: Readonly<Record<Weapon, readonly Phaser.GameObjects.Image[]>>;
  private readonly used = new Set<Weapon>();
  private readonly keys: Phaser.GameObjects.Image[] = [];
  private readonly muted: Phaser.GameObjects.Image;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    const right = SCREEN.width - MARGIN;
    this.digits = Array.from({ length: DIGITS }, (_, index) =>
      this.object(right - (DIGITS - 1 - index) * DIGIT_SPACING, MARGIN, DIGIT_FRAMES[0]),
    );
    this.object(right - DIGITS * DIGIT_SPACING - 3, MARGIN, OBJECT_FRAMES.coin[0]);

    const bottom = SCREEN.height - MARGIN;
    this.muted = addItem(scene, { x: right, y: bottom }, 'muted')
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH);
    const hint = (x: number, items: readonly ('sword' | 'spaceKey' | 'bow' | 'xKey')[]) =>
      items.map((item, index) =>
        addItem(scene, { x: x + index * ICON_SPACING, y: bottom }, item)
          .setScrollFactor(0)
          .setDepth(HUD_DEPTH),
      );
    this.hints = {
      sword: hint(MARGIN, ['sword', 'spaceKey']),
      bow: hint(MARGIN + 2 * ICON_SPACING + 8, ['bow', 'xKey']),
    };
  }

  render({ player, score, keys, place }: GameState, isMuted: boolean, isTouch: boolean): void {
    // The touch buttons already show the weapons and the speaker.
    this.muted.setVisible(isMuted && !isTouch);
    if (player.action) this.used.add(player.action.weapon);
    for (const weapon of ['sword', 'bow'] as const) {
      const isVisible = !isTouch && !this.used.has(weapon);
      this.hints[weapon].forEach((image) => image.setVisible(isVisible));
    }
    const { hearts: frames } = OBJECT_FRAMES;
    for (let index = 0; index < player.maxHealth / 2; index++) {
      const heart = (this.hearts[index] ??= this.object(
        MARGIN + index * HEART_SPACING,
        MARGIN,
        frames[0],
      ));
      const halves = player.health - 2 * index;
      heart.setFrame(halves >= 2 ? frames[0] : halves === 1 ? frames[2] : frames[4]);
    }

    const text = String(Math.min(score, 10 ** DIGITS - 1)).padStart(DIGITS, '0');
    this.digits.forEach((digit, index) => {
      digit.setFrame(DIGIT_FRAMES[Number(text[index])] ?? DIGIT_FRAMES[0]);
    });

    const count = keys[place] ?? 0;
    while (this.keys.length < count) {
      const x = SCREEN.width - MARGIN - this.keys.length * ICON_SPACING;
      const key = addItem(this.scene, { x, y: MARGIN + 16 }, 'key');
      this.keys.push(key.setScrollFactor(0).setDepth(HUD_DEPTH));
    }
    this.keys.forEach((key, index) => {
      key.setVisible(index < count);
    });
  }

  private object(x: number, y: number, frame: number): Phaser.GameObjects.Image {
    return this.scene.add
      .image(x, y, SHEETS.objects.key, frame)
      .setScrollFactor(0)
      .setDepth(HUD_DEPTH);
  }
}
