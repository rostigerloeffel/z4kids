import type { Point } from './place';
import type { BallTraits, MonsterState } from './state';

/** As close as this it joins the others again. */
const HOME_REACH = 8;

/** Torn out by the hook, which takes it along. Without it the boss is helpless. */
export function tearOut(monster: MonsterState, at: Point, { waitSeconds }: BallTraits): MonsterState {
  return { ...monster, mood: 'open', chasing: true, ball: { x: at.x, y: at.y, waiting: waitSeconds } };
}

/** A loose ball lies where the hook has dropped it for a while. Then it rolls back to the others. */
export function rollBall(monster: MonsterState, { rollSpeed }: BallTraits, restSeconds: number, stepSeconds: number): MonsterState {
  const { ball } = monster;
  if (!ball) return monster;
  if (ball.waiting > 0) return { ...monster, ball: { ...ball, waiting: ball.waiting - stepSeconds } };
  const way = { x: monster.x - ball.x, y: monster.y - ball.y };
  const length = Math.hypot(way.x, way.y);
  if (length <= HOME_REACH) return { ...monster, ball: undefined, mood: 'rest', chasing: false, remaining: restSeconds };
  const share = Math.min(1, (rollSpeed * stepSeconds) / length);
  return { ...monster, ball: { ...ball, x: ball.x + way.x * share, y: ball.y + way.y * share } };
}
