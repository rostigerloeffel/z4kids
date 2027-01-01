import { isStone, isThere } from './deeds';
import { DIRECTIONS, isSameTile, sceneAt, type Direction, type Place, type Point } from './place';
import { monsterSolid } from './puzzle';
import { nextRandom } from './random';
import type { GameState, SimulationConfig, VillagerState } from './state';

const WAYS: readonly Direction[] = ['up', 'down', 'left', 'right'];

/** Villagers of a place at home, in the order of `Place.villagers`. */
export function spawnVillagers(place: Place, config: SimulationConfig): VillagerState[] {
  return place.villagers.map(({ position, facing = 'down' }, index) => ({
    ...position,
    facing,
    // Start staggered so that not everybody sets off at once.
    remaining: config.roaming.restSeconds * (0.3 + (index % 4) / 4),
  }));
}

/**
 * Villagers stroll from tile to tile around their home. Next to the player they stop and look at
 * them, so that children can talk to them without chasing them. Whoever stays at their place turns
 * back to what they were doing once the player has left.
 */
export function moveVillagers(
  state: GameState,
  config: SimulationConfig,
  place: Place,
  stepSeconds: number,
): GameState {
  const { speed, restSeconds } = config.roaming;
  let { seed } = state;
  const random = (): number => {
    const next = nextRandom(seed);
    seed = next.seed;
    return next.value;
  };
  let villagers = state.villagers;
  place.villagers.forEach((person, index) => {
    const { position: home, facing: usual = 'down', roams } = person;
    const villager = villagers[index];
    if (!villager || isStone(person, state) || !isThere(person, state) || sceneAt(place, home) !== state.scene) return;
    const replace = (next: VillagerState): void => {
      villagers = villagers.map((other, i) => (i === index ? next : other));
    };
    const { player } = state;
    const isNearPlayer = Math.hypot(player.x - villager.x, player.y - villager.y) < 2 * place.tileSize;
    if (!roams) {
      if (!isNearPlayer && villager.facing !== usual) replace({ ...villager, facing: usual });
      return;
    }
    const { target, remaining } = villager;
    if (target) {
      // A talk may have turned them away from where they are going.
      const facing = headingTo(villager, target);
      const rest = Math.abs(target.x - villager.x) + Math.abs(target.y - villager.y);
      const distance = speed * stepSeconds;
      if (rest <= distance) {
        // Sometimes straight on, sometimes a break.
        const pause = random() < 0.5 ? 0 : restSeconds * (0.5 + random());
        replace({ ...target, facing, remaining: pause });
      } else {
        const { x, y } = DIRECTIONS[facing];
        replace({ ...villager, facing, x: villager.x + x * distance, y: villager.y + y * distance });
      }
      return;
    }
    if (isNearPlayer) {
      replace({ ...villager, facing: headingTo(villager, player), remaining: restSeconds / 2 });
      return;
    }
    if (remaining > stepSeconds) {
      replace({ ...villager, remaining: remaining - stepSeconds });
      return;
    }
    const way = random() < 0.5 ? villager.facing : (WAYS[Math.floor(random() * WAYS.length)] ?? villager.facing);
    const { x, y } = DIRECTIONS[way];
    const next = { x: villager.x + x * place.tileSize, y: villager.y + y * place.tileSize };
    if (canStand(villager, next, home, { ...state, villagers }, config, place)) {
      replace({ x: villager.x, y: villager.y, facing: way, remaining: 0, target: next });
    } else {
      replace({ ...villager, facing: way, remaining: restSeconds * random() });
    }
  });
  return villagers === state.villagers ? state : { ...state, villagers, seed };
}

export function headingTo(from: Point, to: Point): Direction {
  const [x, y] = [to.x - from.x, to.y - from.y];
  if (Math.abs(x) > Math.abs(y)) return x > 0 ? 'right' : 'left';
  return y > 0 ? 'down' : 'up';
}

function canStand(
  from: Point,
  tile: Point,
  home: Point,
  state: GameState,
  config: SimulationConfig,
  place: Place,
): boolean {
  const { tileSize } = place;
  const reach = config.roaming.radius * tileSize + 1;
  if (Math.abs(tile.x - home.x) > reach || Math.abs(tile.y - home.y) > reach) return false;
  // Only in the open: whoever stops in a narrow passage would lock the player in.
  const solid = monsterSolid(place, state);
  const [column, row] = [Math.floor(tile.x / tileSize), Math.floor(tile.y / tileSize)];
  const isOwn = (c: number, r: number): boolean =>
    c === Math.floor(from.x / tileSize) && r === Math.floor(from.y / tileSize);
  const isOpen = [-1, 0, 1].every((dy) =>
    [-1, 0, 1].every((dx) => isOwn(column + dx, row + dy) || solid[row + dy]?.[column + dx] === false),
  );
  if (!isOpen) return false;
  // Nobody stands over a hole or on something the player wants to pick up.
  const taken = state.taken[state.place] ?? [];
  const lying = [
    ...place.shafts.map(({ position }) => position),
    ...(state.coins[state.place] ?? []),
    ...place.goods.filter((_, index) => !taken.includes(index)).map(({ position }) => position),
  ];
  if (lying.some((item) => isSameTile(item, tile, tileSize))) return false;
  // Nobody stands in a door or at the border of the scene, where the player appears.
  const isInScene = [-1, 1].every(
    (side) =>
      sceneAt(place, { x: tile.x + side * 2 * tileSize, y: tile.y }) === state.scene &&
      sceneAt(place, { x: tile.x, y: tile.y + side * 2 * tileSize }) === state.scene,
  );
  const isAtDoor = place.doors.some(({ trigger }) => {
    const middle = { x: trigger.x + trigger.width / 2, y: trigger.y + trigger.height / 2 };
    return Math.hypot(middle.x - tile.x, middle.y - tile.y) < 2.5 * tileSize;
  });
  const { player } = state;
  const isAtPlayer = Math.hypot(player.x - tile.x, player.y - tile.y) < 2 * tileSize;
  return isInScene && !isAtDoor && !isAtPlayer;
}
