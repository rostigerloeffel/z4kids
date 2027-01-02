import type Phaser from 'phaser';
import { ALBUMS } from '../../content/collections';
import { SHEETS } from '../../content/tilesets';
import { DIGIT_FRAMES, OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { GEAR_ICONS, ITEM_FRAMES } from '../../content/tilesets/z4kids';
import { isShieldResting, isWeapon } from '../../core/gear';
import type { GearKind } from '../../core/place';
import type { GameState, Tool } from '../../core/state';
import type { Device } from '../input/device';
import { DEFAULT_FRAME, type Frame, type Insets } from './frame';
import { showKey } from './keys';
import { addItem } from './sprites';

const MARGIN = 10;
const HEART_SPACING = 14;
/** Between two rows of hearts. */
const HEART_ROW = 13;
/** More in a row are hard to take in, even where there is room. */
const MAX_PER_ROW = 10;
const DIGIT_SPACING = 11;
const DIGITS = 3;
/** Distance of the gear below the hearts. */
const GEAR_OFFSET = 17;
const ICON_SPACING = 15;
const GROUP_SPACING = 6;
/** The shield stays visible while both hands hold the weapon. */
const RESTING_ALPHA = 0.4;

type Action = 'weapon' | 'shield' | 'item' | 'swap' | 'bag';
const ACTIONS: readonly Action[] = ['weapon', 'shield', 'item', 'swap', 'bag'];
/** The shield works without a key, so its one never shows. */
const ACTION_KEYS = { weapon: 'use', shield: 'use', item: 'item', swap: 'swap', bag: 'bag' } as const;

/**
 * Hearts on the left, coins and keys on the right. Weapon, shield and item are below the hearts. Every key is shown
 * until it has been used once, and the speaker while the sound is off.
 */
export class HudView {
  private readonly scene: Phaser.Scene;
  private readonly hearts: Phaser.GameObjects.Image[] = [];
  private readonly digits: Phaser.GameObjects.Image[];
  private readonly coin: Phaser.GameObjects.Image;
  /** Picture and key of every action. */
  private readonly actions: Readonly<Record<Action, readonly [Phaser.GameObjects.Image, Phaser.GameObjects.Image]>>;
  /** The shield works without a key. */
  private readonly learned = new Set<Action>(['shield']);
  private lastGear?: GameState['gear'];
  private readonly keys: Phaser.GameObjects.Image[] = [];
  private readonly muted: Phaser.GameObjects.Image;
  private edges = edgesOf(DEFAULT_FRAME);
  private heartsPerRow = Infinity;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    this.digits = Array.from({ length: DIGITS }, () => this.object(DIGIT_FRAMES[0]));
    this.coin = this.object(OBJECT_FRAMES.coin[0]);
    this.muted = addItem(scene, { x: 0, y: 0 }, 'muted');
    const pair = () => [addItem(scene, { x: 0, y: 0 }, 'bag'), addItem(scene, { x: 0, y: 0 }, 'bag')] as const;
    this.actions = { weapon: pair(), shield: pair(), item: pair(), swap: pair(), bag: pair() };
  }

  /** Moves everything to the edges of the picture. */
  setFrame(frame: Frame): void {
    this.edges = edgesOf(frame);
    const { right, top, bottom } = this.edges;
    this.digits.forEach((digit, index) => {
      digit.setPosition(right - (DIGITS - 1 - index) * DIGIT_SPACING, top);
    });
    this.coin.setPosition(right - DIGITS * DIGIT_SPACING - 3, top);
    this.muted.setPosition(right, bottom);
    // On a narrow phone many hearts would reach the coins.
    const free = this.coin.x - HEART_SPACING - this.edges.left;
    this.heartsPerRow = Math.min(MAX_PER_ROW, Math.max(1, Math.floor(free / HEART_SPACING) + 1));
  }

  render(state: GameState, isMuted: boolean, device: Device): void {
    const { player, score, keys, place } = state;
    this.renderGear(state, device);
    // The touch buttons already show the gear and the speaker.
    this.muted.setVisible(isMuted && device !== 'touch');
    const { hearts: frames } = OBJECT_FRAMES;
    for (let index = 0; index < player.maxHealth / 2; index++) {
      const heart = (this.hearts[index] ??= this.object(frames[0]));
      heart.setPosition(this.edges.left + (index % this.heartsPerRow) * HEART_SPACING, this.edges.top + Math.floor(index / this.heartsPerRow) * HEART_ROW);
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

  /** Whoever has opened the inventory once knows the key. */
  forgetBagHint(): void {
    this.learned.add('bag');
  }

  /** The touch buttons show the gear themselves, except for the shield. */
  private renderGear({ gear, player, talk }: GameState, device: Device): void {
    const { action } = player;
    if (action && isWeapon(action.tool)) this.learned.add('weapon');
    // The rod needs the key twice and the net somebody in front of it, so only a catch proves that the child knows it.
    const isCatch = action?.species !== undefined || talk?.part === 'catch';
    if (isCatch || (action && !isWeapon(action.tool) && !isForCatching(action.tool))) this.learned.add('item');
    // Something found is at hand at once, that was no swap.
    const before = this.lastGear;
    if (before && before.item !== gear.item && before.owned.length === gear.owned.length) this.learned.add('swap');
    this.lastGear = gear;

    const icons: Readonly<Record<Action, GearKind | undefined>> = {
      weapon: gear.weapon,
      shield: gear.shield,
      item: gear.item,
      swap: this.learned.has('swap') ? undefined : gear.previousItem,
      bag: undefined,
    };
    let x = this.edges.left;
    const rows = Math.ceil(player.maxHealth / 2 / this.heartsPerRow);
    const y = this.edges.top + GEAR_OFFSET + (rows - 1) * HEART_ROW;
    for (const action of ACTIONS) {
      const [picture, key] = this.actions[action];
      const kind = icons[action];
      const isBag = action === 'bag' && !this.learned.has('bag');
      const isVisible = (device !== 'touch' || action === 'shield') && (kind !== undefined || isBag);
      const hasKey = isVisible && !this.learned.has(action);
      picture.setVisible(isVisible).setPosition(x, y);
      showKey(key, device, ACTION_KEYS[action]).setVisible(hasKey).setPosition(x + ICON_SPACING, y);
      const { sheet, frame } = kind ? GEAR_ICONS[kind] : ({ sheet: 'items', frame: ITEM_FRAMES.bag } as const);
      picture.setTexture(SHEETS[sheet].key, frame).setAlpha(action === 'shield' && isShieldResting(gear) ? RESTING_ALPHA : 1);
      if (isVisible) x += (hasKey ? 2 : 1) * ICON_SPACING + GROUP_SPACING;
    }
  }

  private object(frame: number): Phaser.GameObjects.Image {
    return this.scene.add.image(0, 0, SHEETS.objects.key, frame);
  }
}

function isForCatching(tool: Tool): boolean {
  return Object.values(ALBUMS).some((album) => album.tool === tool);
}

/** Centers of the outermost symbols, in pixels of the overlay. */
function edgesOf({ width, height, zoom, insets }: Frame): Insets {
  return {
    left: Math.ceil(insets.left / zoom) + MARGIN,
    right: Math.floor((width - insets.right) / zoom) - MARGIN,
    top: Math.ceil(insets.top / zoom) + MARGIN,
    bottom: Math.floor((height - insets.bottom) / zoom) - MARGIN,
  };
}
