import type { Point } from '../../core/place';
import type { GameState } from '../../core/state';

/** Beside the head, where the companion usually stays. */
export const PERCH: Point = { x: 13, y: -16 };
/** It makes room for a catch in the raised hands. */
const ASIDE: Point = { x: 24, y: -12 };
/** In this order, if an insect is in the way. Further aside for one right above the head. */
const PERCHES: readonly Point[] = [PERCH, { x: -PERCH.x, y: PERCH.y }, { x: 0, y: -36 }, ASIDE, { x: -ASIDE.x, y: ASIDE.y }];
/** An insect this close to a perch is in the way, also a bit earlier, because the companion takes a moment to move. */
const ROOM = { x: 28, y: 18 };
/** Insects are drawn between 3 and 11 pixels above their position. */
const INSECT_HEIGHT = 7;
/** Insects this close to the hero are being watched. A bit further than the shyest ones notice somebody. */
const WATCH_DISTANCE = 64;

type Seen = Pick<GameState, 'player' | 'gear' | 'scene' | 'swarm' | 'talk' | 'transition' | 'fishing'>;

/** Insects the child may be after, as seen from the hero. */
function preyOf({ gear, swarm, scene, player }: Seen): Point[] {
  if (gear.item !== 'net') return [];
  return (swarm?.insects ?? [])
    .filter((insect) => insect.scene === scene)
    .map(({ x, y }) => ({ x: x - player.x, y: y - player.y }));
}

/** Where the companion stays, as seen from the hero. It never covers the insect the child wants to catch. */
export function perchOf(state: Seen): Point {
  if (state.talk?.part === 'catch' || state.player.action?.species !== undefined) return ASIDE;
  const prey = preyOf(state).map(({ x, y }) => ({ x, y: y - INSECT_HEIGHT }));
  const isFree = (perch: Point): boolean => prey.every(({ x, y }) => Math.abs(x - perch.x) >= ROOM.x || Math.abs(y - perch.y) >= ROOM.y);
  const roomOf = (perch: Point): number => Math.min(...prey.map(({ x, y }) => Math.hypot(x - perch.x, y - perch.y)));
  return PERCHES.find(isFree) ?? [...PERCHES].sort((a, b) => roomOf(b) - roomOf(a))[0] ?? PERCH;
}

/** Standing still asks for help, but not while waiting for a bite or for an insect to calm down. */
export function isAskingForHelp(state: Seen): boolean {
  const { player, talk, transition, fishing } = state;
  const isIdle = !player.moving && !player.action && !fishing && !talk && !transition;
  return isIdle && preyOf(state).every(({ x, y }) => Math.hypot(x, y) > WATCH_DISTANCE);
}
