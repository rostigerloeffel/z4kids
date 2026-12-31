import { cutPlants, shatter } from './breakables';
import {
  contains,
  DIRECTIONS,
  touches,
  type Area,
  type Direction,
  type Place,
  type Point,
} from './place';
import { currentSolid, pullLevers } from './puzzle';
import { nextRandom } from './random';
import type {
  Arrow,
  GameEvent,
  GameState,
  MonsterState,
  SimulationConfig,
  StepResult,
  Weapon,
} from './state';

/** Does a monster of this scene watch the player? */
export function isInCombat({ monsters, scene }: Pick<GameState, 'monsters' | 'scene'>): boolean {
  return monsters.some((monster) => monster.scene === scene && monster.chasing);
}

export function startAttack(
  state: GameState,
  weapon: Exclude<Weapon, 'staff'>,
  config: SimulationConfig,
): StepResult {
  const { player } = state;
  const { swordSeconds, bowSeconds, arrowRange } = config.combat;
  const remaining = weapon === 'sword' ? swordSeconds : bowSeconds;
  const acting = { ...player, moving: false, pushing: 0, action: { weapon, remaining } };
  if (weapon === 'sword') {
    return { state: { ...state, player: acting }, events: [{ type: 'sword-swung' }] };
  }

  const { x, y, facing } = player;
  const arrow: Arrow = { id: state.nextId, x, y, direction: facing, range: arrowRange };
  return {
    state: {
      ...state,
      player: acting,
      arrows: [...state.arrows, arrow],
      nextId: state.nextId + 1,
    },
    events: [{ type: 'arrow-shot' }],
  };
}

/** While the swing lasts, it hits everything in front of the player. */
export function swingSword(state: GameState, config: SimulationConfig, place: Place): StepResult {
  const { player } = state;
  if (player.action?.weapon !== 'sword') return { state, events: [] };
  const { swordReach, swordWidth, monsters } = config.combat;
  const area = inFront(player, player.facing, swordReach, swordWidth);
  const struck = state.monsters.filter((monster) =>
    overlapsSquare(area, monster, monsters[monster.kind].size),
  );
  const hit = hitMonsters(state, struck, DIRECTIONS[player.facing], config);
  const levers = pullLevers(hit.state, area, config, place);
  const plants = cutPlants(levers.state, area, config, place);
  return { state: plants.state, events: [...hit.events, ...levers.events, ...plants.events] };
}

export function flyArrows(
  state: GameState,
  config: SimulationConfig,
  place: Place,
  stepSeconds: number,
): StepResult {
  const { arrowSpeed, arrowSize, monsters: traits } = config.combat;
  const solid = currentSolid(place, state);
  const events: GameEvent[] = [];
  const flying: Arrow[] = [];
  let next = state;

  for (const arrow of state.arrows) {
    const direction = DIRECTIONS[arrow.direction];
    const distance = arrowSpeed * stepSeconds;
    const moved = {
      ...arrow,
      x: arrow.x + direction.x * distance,
      y: arrow.y + direction.y * distance,
      range: arrow.range - distance,
    };
    const target = next.monsters.find((monster) =>
      touches(monster, traits[monster.kind].size, moved, arrowSize),
    );
    if (target) {
      const hit = hitMonsters(next, [target], direction, config);
      next = hit.state;
      events.push(...hit.events);
      continue;
    }
    const levers = pullLevers(next, square(moved, arrowSize), config, place);
    next = levers.state;
    events.push(...levers.events);

    const row = Math.floor(moved.y / place.tileSize);
    const column = Math.floor(moved.x / place.tileSize);
    const area = place.scenes[state.scene];
    const isStopped =
      (solid[row]?.[column] ?? true) &&
      !(place.low[row]?.[column] ?? false);
    if (isStopped || moved.range <= 0) events.push({ type: 'arrow-stopped', at: moved });
    else if (area && contains(area, moved)) flying.push(moved);
  }
  return { state: { ...next, arrows: flying }, events };
}

export function hitMonsters(
  state: GameState,
  struck: readonly MonsterState[],
  direction: Point,
  config: SimulationConfig,
  damage = 1,
): StepResult {
  // Whoever was just hit is invulnerable for a moment. So a swing only counts once.
  const hit = struck.filter(({ hurt }) => !hurt);
  if (hit.length === 0) return { state, events: [] };
  const { monsterHurtSeconds, heartChance, heartSeconds } = config.combat;
  let { seed, nextId } = state;
  const events: GameEvent[] = [];
  const loot = [...state.loot];
  const defeated = [...state.defeated];

  const monsters = state.monsters.flatMap((monster) => {
    if (!hit.includes(monster)) return [monster];
    const at = { x: monster.x, y: monster.y };
    // Frozen monsters are brittle.
    const loss = damage * (monster.bound?.by === 'ice' ? config.magic.brittle : 1);
    if (monster.health > loss) {
      events.push({ type: 'monster-hit', at });
      return [
        {
          ...monster,
          health: monster.health - loss,
          mood: 'rest' as const,
          remaining: 0,
          hurt: { direction, remaining: monsterHurtSeconds },
        },
      ];
    }
    events.push({ type: 'monster-defeated', at });
    defeated.push(monster.id);
    const random = nextRandom(seed);
    seed = random.seed;
    if (random.value < heartChance) {
      loot.push({ ...at, id: nextId++, kind: 'heart', remaining: heartSeconds });
    }
    return [];
  });
  return { state: { ...state, monsters, loot, defeated, seed, nextId }, events };
}

/** If an awake monster touches the player, it costs half a heart and pushes the player back. */
export function hurtPlayer(state: GameState, config: SimulationConfig): StepResult {
  const { player } = state;
  const { playerHitSize, invulnerableSeconds, knockSeconds, monsters } = config.combat;
  if (player.invulnerable > 0) return { state, events: [] };
  const attacker = state.monsters.find(
    (monster) =>
      monster.mood !== 'sleep' &&
      !monster.hurt &&
      !monster.bound &&
      touches(monster, monsters[monster.kind].size, player, playerHitSize),
  );
  if (!attacker) return { state, events: [] };

  const away = { x: player.x - attacker.x, y: player.y - attacker.y };
  const length = Math.hypot(away.x, away.y);
  const back = DIRECTIONS[player.facing];
  const direction =
    length > 0 ? { x: away.x / length, y: away.y / length } : { x: -back.x, y: -back.y };
  const { x, y, facing, maxHealth, carrying } = player;
  // The pot slips out of the hands.
  const dropped: StepResult =
    carrying === undefined ? { state, events: [] } : shatter(state, 'pot', player, config);
  return {
    state: {
      ...dropped.state,
      player: {
        x,
        y,
        facing,
        maxHealth,
        moving: false,
        pushing: 0,
        health: Math.max(0, player.health - 1),
        invulnerable: invulnerableSeconds,
        knock: { direction, remaining: knockSeconds },
      },
    },
    events: [{ type: 'player-hurt' }, ...dropped.events],
  };
}

export function collectLoot(
  state: GameState,
  config: SimulationConfig,
  stepSeconds: number,
): StepResult {
  if (state.loot.length === 0) return { state, events: [] };
  const { player } = state;
  const isTaken = (item: Point): boolean =>
    Math.hypot(item.x - player.x, item.y - player.y) <= config.coinReach;
  const taken = state.loot.filter(isTaken);
  const hearts = taken.filter(({ kind }) => kind === 'heart').length;
  return {
    state: {
      ...state,
      score: state.score + taken.length - hearts,
      player: { ...player, health: Math.min(player.maxHealth, player.health + 2 * hearts) },
      loot: state.loot
        .filter((item) => !isTaken(item) && item.remaining > stepSeconds)
        .map((item) => ({ ...item, remaining: item.remaining - stepSeconds })),
    },
    events: taken.map(({ kind, x, y }) => ({ type: `${kind}-collected`, at: { x, y } }) as const),
  };
}

function inFront({ x, y }: Point, facing: Direction, reach: number, width: number): Area {
  const { x: dx, y: dy } = DIRECTIONS[facing];
  const size = dx === 0 ? { width, height: reach } : { width: reach, height: width };
  return {
    x: x + (dx * reach) / 2 - size.width / 2,
    y: y + (dy * reach) / 2 - size.height / 2,
    ...size,
  };
}

function square({ x, y }: Point, size: number): Area {
  return { x: x - size / 2, y: y - size / 2, width: size, height: size };
}

function overlapsSquare(area: Area, point: Point, size: number): boolean {
  const half = size / 2;
  return (
    area.x < point.x + half &&
    area.x + area.width > point.x - half &&
    area.y < point.y + half &&
    area.y + area.height > point.y - half
  );
}
