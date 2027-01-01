import type Phaser from 'phaser';
import { HERO_CARRY_FRAMES, HERO_FRIGHT_FRAME } from '../../content/tilesets/armm1998';
import { isHole } from '../../core/falling';
import type { Place, Point } from '../../core/place';
import type { GameState } from '../../core/state';

/** Where a hole opens around the hero, in pixels of the world. */
export interface Hole {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  /** What sinks below this edge disappears behind the floor in front of the hole. */
  readonly bottom: number;
}

export interface FallPose {
  /** How far the picture is away from where the hero stands. Camera and light stay there. */
  readonly offset: Point;
  readonly frame: number | string;
  readonly tint: number;
  readonly bottom: number;
}

/** For so long the hero hangs in the air and notices. */
const FRIGHT_SHARE = 0.35;
/** By then all of the hero is over the hole, even if only the middle was at first. */
const SLIDE_SHARE = 0.25;
const HOP = 2;
const FALL_HEIGHT = 30;
/** Arms up, kicking. */
const KICKS = [HERO_CARRY_FRAMES.down[1], HERO_CARRY_FRAMES.down[3]] as const;
const KICKS_PER_FALL = 10;
/** The deeper, the darker, up to the color of the abyss. In steps, like everything drawn in pixels. */
const DEPTH_TINTS = [0xffffff, 0xd2cdd4, 0xa6a0a9, 0x79717f, 0x4c4354, 0x201729] as const;
/** From the feet to the edges of the hole. */
const ROOM = { side: 8, above: 10, below: 5 } as const;
/** The floor in front of a hole begins a little above the edge of the tile. */
const EDGE = 2;
/** A railing covers only the lower part of its tile, above it one looks into the abyss. */
const ABOVE_RAILING = 10;
/** The water reaches up to here, counted from the feet. */
const WATERLINE = 4;
const SINK_HEIGHT = 24;

export function holeAround(state: GameState, place: Place): Hole {
  const { tileSize, low } = place;
  const column = Math.floor(state.player.x / tileSize);
  const row = Math.floor(state.player.y / tileSize);
  const isOpen = (x: number, y: number): boolean =>
    isHole(state, place, { x: (x + 0.5) * tileSize, y: (y + 0.5) * tileSize });
  let [left, right, top, bottom] = [column, column + 1, row, row + 1];
  while (isOpen(left - 1, row)) left--;
  while (isOpen(right, row)) right++;
  while (isOpen(column, top - 1)) top--;
  while (isOpen(column, bottom)) bottom++;
  const isRailed = low[bottom]?.[column] === true;
  return {
    left: left * tileSize,
    right: right * tileSize,
    top: top * tileSize,
    bottom: bottom * tileSize + (isRailed ? ABOVE_RAILING : -EDGE),
  };
}

const between = (value: number, low: number, high: number): number => Math.max(low, Math.min(high, value));
const kick = (progress: number): number => KICKS[Math.floor(progress * KICKS_PER_FALL) % 2 === 0 ? 0 : 1];

/** First a fright in the air, then straight down, faster and faster. `progress` goes from 0 to 1. */
export function fallPose(progress: number, { x, y }: Point, { left, right, top, bottom }: Hole): FallPose {
  const slide = Math.min(1, progress / SLIDE_SHARE);
  const over = {
    x: between(x, left + ROOM.side, right - ROOM.side) - x,
    y: between(y, top + ROOM.above, bottom - ROOM.below) - y,
  };
  const depth = Math.max(0, (progress - FRIGHT_SHARE) / (1 - FRIGHT_SHARE));
  return {
    offset: {
      x: Math.round(over.x * slide),
      y: Math.round(over.y * slide - HOP + FALL_HEIGHT * depth ** 2),
    },
    frame: depth > 0 ? kick(progress) : HERO_FRIGHT_FRAME,
    tint: DEPTH_TINTS[Math.min(DEPTH_TINTS.length - 1, Math.floor(depth * DEPTH_TINTS.length))] ?? DEPTH_TINTS[0],
    bottom,
  };
}

/** Melted ice: the hero goes down on the spot, with the arms up. */
export function sinkPose(progress: number, { y }: Point): FallPose {
  return {
    offset: { x: 0, y: Math.round(SINK_HEIGHT * progress) },
    frame: kick(progress),
    tint: DEPTH_TINTS[0],
    bottom: y + WATERLINE,
  };
}

/** Darkens a picture and cuts off what the edge of the hole hides. `top` is where the picture begins. */
export function sinkInto(image: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite, { tint, bottom }: FallPose, top: number): void {
  image.setTint(tint).setCrop(0, 0, image.width, between(Math.round(bottom - top), 0, image.height));
}
