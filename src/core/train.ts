import { isBoss, traitsOf, wound } from './bosses';
import type { Point } from './place';
import type { Bomb, GameState, MonsterState, SimulationConfig, StepResult } from './state';

/** A bomb this close to the last cart falls into it, one this close to an open mouth is swallowed. */
const CATCH_REACH = 16;
const MOUTH_REACH = 22;
const GULP_SECONDS = 0.7;

/** The carts stand in line behind a boss that looks down. */
export function lineUp({ x, y }: Point, { kind }: Pick<MonsterState, 'kind'>, config: SimulationConfig): readonly Point[] | undefined {
  const { train } = traitsOf({ kind }, config);
  return train && Array.from({ length: train.carts }, (_, index) => ({ x, y: y - (index + 1) * train.gap }));
}

/** Every cart is pulled by the one before it, like beads on a string. */
export function pullCarts(monster: MonsterState, config: SimulationConfig): MonsterState {
  const { train } = traitsOf(monster, config);
  if (!train || !monster.carts) return monster;
  let front: Point = monster;
  const carts = monster.carts.map((cart) => {
    const [x, y] = [cart.x - front.x, cart.y - front.y];
    const length = Math.hypot(x, y);
    const share = length > train.gap ? train.gap / length : 1;
    front = { x: front.x + x * share, y: front.y + y * share };
    return front;
  });
  return { ...monster, carts };
}

/** Straight towards the player if possible, but never back into its own carts and never into a wall. */
export function steerTrain(monster: MonsterState, player: Point, isFree: (way: Point) => boolean): Point {
  const cart = monster.carts?.[0] ?? { x: monster.x - monster.heading.x, y: monster.y - monster.heading.y };
  const behind = { x: cart.x - monster.x, y: cart.y - monster.y };
  const length = Math.hypot(behind.x, behind.y) || 1;
  const towardsPlayer = ({ x, y }: Point): number => x * (player.x - monster.x) + y * (player.y - monster.y);
  const isBack = ({ x, y }: Point): boolean => (x * behind.x + y * behind.y) / length > 0.8;
  const ways = [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: -1 }].filter(isFree);
  const ahead = ways.filter((way) => !isBack(way));
  return [...(ahead.length > 0 ? ahead : ways)].sort((a, b) => towardsPlayer(b) - towardsPlayer(a))[0] ?? { x: 0, y: 0 };
}

/** The coal burns while the train is moving. The empty cart at the end does no harm. */
export function burningCarts({ mood, carts = [] }: MonsterState): readonly Point[] {
  return mood === 'walk' ? carts.slice(0, -1) : [];
}

/** A bomb falls into the last cart and rides along, or a hungry boss takes it for coal. */
export function catchBomb(state: GameState, bomb: Bomb, config: SimulationConfig): { readonly state: GameState; readonly bomb: Bomb; readonly isNew: boolean } {
  for (const monster of state.monsters) {
    if (monster.scene !== state.scene || !isBoss(monster, config)) continue;
    const last = monster.carts?.at(-1);
    if (last && distance(last, bomb) <= CATCH_REACH) return { state, bomb: { ...bomb, ...last, inside: 'cart' }, isNew: false };
    const isHungry = traitsOf(monster, config).eatsBombs === true && (monster.mood === 'walk' || monster.mood === 'windup');
    if (bomb.inside || !isHungry || distance(monster, bomb) > MOUTH_REACH) continue;
    const full: MonsterState = { ...monster, mood: 'rest', chasing: false, remaining: 2 * GULP_SECONDS };
    return {
      state: { ...state, monsters: state.monsters.map((one) => (one === monster ? full : one)) },
      bomb: { x: monster.x, y: monster.y, remaining: GULP_SECONDS, inside: 'boss' },
      isNew: true,
    };
  }
  return { state, bomb, isNew: false };
}

/** The last cart is blown off. Without any cart left the boss changes. */
export function tearOff(state: GameState, { id }: MonsterState, config: SimulationConfig): StepResult {
  const monster = state.monsters.find((one) => one.id === id);
  const last = monster?.carts?.at(-1);
  const { train } = monster ? traitsOf(monster, config) : {};
  if (!monster?.carts || !last || !train) return { state, events: [] };
  const { combat } = config;
  const wounded = wound(monster, combat.monsters[monster.kind].health / 2 / train.carts, config);
  const carts = monster.carts.slice(0, -1);
  const hasChanged = wounded.phase !== monster.phase;
  // Frightened it drives on at once. Whoever wants the next cart has to run after it.
  const { restSeconds, windupSeconds } = traitsOf(wounded, config);
  const mood = hasChanged ? ({ mood: 'rest', chasing: false, remaining: restSeconds } as const) : ({ mood: 'windup', chasing: true, remaining: windupSeconds } as const);
  const hurt = { direction: { x: 0, y: 0 }, remaining: combat.monsterHurtSeconds };
  const next: MonsterState = { ...wounded, carts, ...mood, hurt };
  const at = { x: monster.x, y: monster.y };
  return {
    state: { ...state, monsters: state.monsters.map((one) => (one === monster ? next : one)) },
    events: [
      { type: 'cart-lost', at: last },
      hasChanged ? { type: 'boss-changed', at, kind: monster.kind } : { type: 'monster-hit', at },
    ],
  };
}

function distance(a: Point, b: Point): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
