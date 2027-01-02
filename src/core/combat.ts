import { isArmored } from './armor';
import { ballsOf, joined } from './balls';
import { isBoss, isClosed, isProof, open, opensTo, traitsOf, wound } from './bosses';
import { countKill, isGenerous, isMastered } from './bestiary';
import { cutPlants, shatter, smashPots } from './breakables';
import {
  contains,
  DIRECTIONS,
  touches,
  type Area,
  type Direction,
  type ObstacleKind,
  type Place,
  type Point,
  type WeaponKind,
} from './place';
import { isShield, isWeapon, own } from './gear';
import { clearObstacles } from './obstacles';
import { teaseHens } from './hens';
import { currentSolid, pullLevers, spinVanes } from './puzzle';
import { nextRandom } from './random';
import { guessCup, leaveCup } from './cups';
import { fallApart, slidingHeaps } from './heaps';
import { partsOf } from './parts';
import { dropsShield, holdOff, isGuarded } from './shield';
import { isWithin } from './reach';
import { hurtfulParts } from './train';
import type {
  Arrow,
  Blade,
  GameEvent,
  GameState,
  Loot,
  MonsterState,
  SimulationConfig,
  StepResult,
} from './state';

/** An arrow does not have to hit a flying thing exactly. */
const CATCH_MARGIN = 6;
/** A boss that has just changed or woken up is no danger for so long, whoever stands beside it can step back. */
const RETREAT_SECONDS = 1;

/** What the weapons do to the ways that are blocked. */
const CLEARS: Readonly<Partial<Record<WeaponKind, readonly ObstacleKind[]>>> = {
  hammer: ['peg'],
  axe: ['notched-tree'],
};

/** Sums of steps are never exact. */
const TOLERANCE = 1e-6;

interface Blow {
  readonly damage: number;
  readonly by?: Blade;
  /** How many times further than usual it pushes. */
  readonly knock?: number;
}

/** Does a monster of this scene watch the player? */
export function isInCombat({ monsters, scene }: Pick<GameState, 'monsters' | 'scene'>): boolean {
  return monsters.some((monster) => monster.scene === scene && monster.chasing);
}

export function startAttack(
  state: GameState,
  tool: WeaponKind | 'bow',
  config: SimulationConfig,
): StepResult {
  const { player } = state;
  const { weapons, bowSeconds, arrowRange } = config.combat;
  const remaining = tool === 'bow' ? bowSeconds : weapons[tool].seconds;
  const acting = { ...player, moving: false, pushing: 0, action: { tool, remaining } };
  if (tool !== 'bow') {
    return { state: { ...state, player: acting }, events: [{ type: 'weapon-swung', weapon: tool }] };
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

/** From the moment the weapon comes down until the end of the swing, it hits everything in front of the player once. */
export function swingWeapon(state: GameState, config: SimulationConfig, place: Place, stepSeconds: number): StepResult {
  const { player } = state;
  const { action } = player;
  const weapon = action?.tool;
  if (!action || !isWeapon(weapon)) return { state, events: [] };
  const { weapons, monsters } = config.combat;
  const { seconds, windup = 0, reach, width, damage, knock } = weapons[weapon];
  const striking = seconds - action.remaining - windup;
  if (striking < -TOLERANCE) return { state, events: [] };
  const area = inFront(player, player.facing, reach, width);
  const { struck = [] } = action;
  const targets = state.monsters.filter(
    (monster) =>
      !struck.includes(monster.id) &&
      partsOf(monster, config).some((part) => overlapsSquare(area, part, monsters[monster.kind].size)),
  );
  const hit = hitMonsters(state, targets, DIRECTIONS[player.facing], config, { damage, knock, by: weapon });
  // A slow swing lasts longer than a monster is invulnerable, and not every monster is pushed out of reach.
  const fresh = targets.filter((monster) => !hit.state.monsters.includes(monster)).map(({ id }) => id);
  const marked =
    fresh.length === 0
      ? hit.state
      : { ...hit.state, player: { ...player, action: { ...action, struck: [...struck, ...fresh] } } };
  // A swing that bounces off only says so once.
  const isFirst = striking < stepSeconds - TOLERANCE;
  const spun = isFirst ? spinVanes(marked, area, place) : [];
  const hens = teaseHens(marked, area, config);
  const levers = pullLevers(hens.state, area, place);
  const felt = hit.events.filter(({ type }) => isFirst || type !== 'blow-blocked');
  const cut = weapon === 'hammer' ? smashPots : cutPlants;
  const plants = cut(levers.state, area, config, place);
  const ways = clearObstacles(CLEARS[weapon] ?? [], plants.state, area, place);
  return { state: ways.state, events: [...felt, ...spun, ...hens.events, ...levers.events, ...plants.events, ...ways.events] };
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
    const target = next.monsters.find(
      (monster) =>
        monster.mood !== 'heap' &&
        partsOf(monster, config).some((part) => touches(part, traits[monster.kind].size, moved, arrowSize)),
    );
    if (target) {
      const hit = hitMonsters(next, [target], direction, config, { damage: 1, by: 'arrow' });
      next = hit.state;
      events.push(...hit.events);
      continue;
    }
    // Whatever somebody has thrown can be shot out of the air, except for fire and spells.
    const thrown = next.shots.find((shot) => !shot.isHot && traits[shot.from].onlyBy !== 'shot' && touches(shot, config.combat.shotSize, moved, arrowSize + CATCH_MARGIN));
    if (thrown) {
      next = { ...next, shots: next.shots.filter((shot) => shot !== thrown) };
      events.push({ type: 'shot-downed', at: { x: thrown.x, y: thrown.y }, from: thrown.from });
      continue;
    }
    const levers = pullLevers(next, square(moved, arrowSize), place);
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
  before: GameState,
  targets: readonly MonsterState[],
  direction: Point,
  config: SimulationConfig,
  { damage, by, knock = 1 }: Blow = { damage: 1 },
): StepResult {
  const { state, struck, events: tricks } = tryTricks(before, targets, by, config);
  const { monsters: traits } = config.combat;
  const isFeared = ({ kind }: MonsterState): boolean => by !== undefined && traits[kind].weakness?.to === by;
  // Whoever was just hit is invulnerable for a moment.
  const hit = struck.filter(
    (monster) => !isProof(monster, by, direction, config) && (!monster.hurt || monster.hurt.isUnharmed) && (monster.mood !== 'heap' || isFeared(monster)),
  );
  if (hit.length === 0) {
    return { state, events: [...tricks, ...struck.filter((monster) => isProof(monster, by, direction, config)).map(({ x, y }): GameEvent => ({ type: 'blow-blocked', at: { x, y } }))] };
  }
  const { monsterHurtSeconds, heartChance, coinChance, heartSeconds } = config.combat;
  let { seed, nextId, shieldDue } = state;
  const luck = (): number => {
    const random = nextRandom(seed);
    seed = random.seed;
    return random.value;
  };
  const events: GameEvent[] = [...tricks];
  const loot = [...state.loot];
  const defeated = [...state.defeated];
  let { kills } = state;

  const monsters = state.monsters.flatMap((monster) => {
    if (!hit.includes(monster)) return [monster];
    const at = { x: monster.x, y: monster.y };
    // Frozen monsters are brittle.
    const { weakness, crumbleSeconds } = traits[monster.kind];
    const loss = (weakness && isFeared(monster) ? weakness.damage : damage) * (monster.bound?.by === 'ice' ? config.magic.brittle : 1);
    if (isBoss(monster, config) && (monster.health > loss || monster.phase !== 1)) {
      const wounded = wound(monster, loss, config);
      const hasChanged = wounded.phase !== monster.phase;
      events.push(hasChanged ? { type: 'boss-changed', at, kind: monster.kind } : { type: 'monster-hit', at: monster.ball ?? at });
      const { heaps, balls, restSeconds } = traitsOf(wounded, config);
      const full = traits[monster.kind].health;
      const isBurst = monster.ball !== undefined && (hasChanged || (balls !== undefined && ballsOf(wounded, full, balls) < ballsOf(monster, full, balls)));
      if (monster.ball && isBurst) events.push({ type: 'ball-burst', at: monster.ball });
      const left = isBurst && !hasChanged ? joined(wounded, restSeconds) : wounded;
      return [{ ...left, hurt: { direction: { x: 0, y: 0 }, remaining: hasChanged || left.remaining <= 0 ? RETREAT_SECONDS : monsterHurtSeconds }, ...(hasChanged && heaps && { heaps: fallApart(at, heaps) }) }];
    }
    // Whoever knows this kind well has done it with the blow before the last one.
    const reach = isMastered(state, monster.kind, config) ? 2 * loss : loss;
    if (monster.health > reach) {
      events.push({ type: crumbleSeconds ? 'monster-crumbled' : 'monster-hit', at });
      return [
        {
          ...monster,
          health: monster.health - loss,
          mood: crumbleSeconds ? ('heap' as const) : ('rest' as const),
          remaining: crumbleSeconds ?? 0,
          hurt: { direction: { x: direction.x * knock, y: direction.y * knock }, remaining: monsterHurtSeconds },
        },
      ];
    }
    kills = countKill(kills, monster.kind);
    events.push({ type: 'monster-defeated', at, kind: monster.kind, kills: kills[monster.kind] ?? 0 });
    if (!isMastered(state, monster.kind, config) && isMastered({ kills }, monster.kind, config)) {
      events.push({ type: 'monster-mastered', at, kind: monster.kind });
    }
    defeated.push(monster.id);
    if (!config.combat.monsters[monster.kind].isHot) {
      const drop = dropsShield({ gear: state.gear, shieldDue }, luck, config);
      shieldDue = drop.shieldDue;
      if (drop.isDropped) {
        // One is enough, even if several monsters fall at once.
        if (!loot.some(({ kind }) => kind === 'shield')) loot.push({ ...at, id: nextId++, kind: 'shield' });
        return [];
      }
    }
    // Hearts and coins keep their proportion, only the empty hands are gone.
    const value = luck() * (isGenerous({ kills }, monster.kind, config) ? heartChance + coinChance : 1);
    if (value < heartChance + coinChance) {
      loot.push({ ...at, id: nextId++, kind: value < heartChance ? 'heart' : 'coin', remaining: heartSeconds });
    }
    return [];
  });
  return { state: { ...state, monsters, loot, defeated, kills, seed, nextId, shieldDue }, events };
}

/** A boss in its armor: the right thing opens it, everything else bounces off. */
function tryTricks(
  state: GameState,
  targets: readonly MonsterState[],
  by: Blade | undefined,
  config: SimulationConfig,
): { readonly state: GameState; readonly struck: readonly MonsterState[]; readonly events: readonly GameEvent[] } {
  const struck = targets.filter((monster) => !isClosed(monster, config));
  const events: GameEvent[] = [];
  const answers = new Map<MonsterState, MonsterState>();
  for (const monster of targets.filter((one) => isClosed(one, config) && !one.hurt)) {
    const guess = by === 'bomb' ? undefined : guessCup(state, monster, config);
    if (guess) {
      answers.set(monster, guess.isRight ? open({ ...monster, cups: undefined }, config) : leaveCup(monster, traitsOf(monster, config).windupSeconds));
      events.push({ type: 'cup-opened', ...guess });
      if (guess.isRight) events.push({ type: 'boss-opened', at: { x: monster.x, y: monster.y } });
      continue;
    }
    const isOpened = !monster.cups && opensTo(monster, by, config);
    if (isOpened) answers.set(monster, open(monster, config));
    events.push({ type: isOpened ? 'boss-opened' : 'blow-blocked', at: { x: monster.x, y: monster.y } });
  }
  return { state: { ...state, monsters: state.monsters.map((monster) => answers.get(monster) ?? monster) }, struck, events };
}

/** If an awake monster touches the player, it costs half a heart, unless it runs into the shield. */
export function hurtPlayer(state: GameState, config: SimulationConfig): StepResult {
  const { player } = state;
  const { playerHitSize, monsters } = config.combat;
  if (player.invulnerable > 0) return { state, events: [] };
  const touching = (monster: MonsterState): Point | undefined =>
    (monster.heaps ? slidingHeaps(monster) : hurtfulParts(monster, partsOf(monster, config))).find((part) => touches(part, monsters[monster.kind].size, player, playerHitSize));
  const attacker = state.monsters.find(
    (monster) =>
      monster.mood !== 'sleep' &&
      monster.mood !== 'heap' &&
      monster.mood !== 'open' &&
      !monster.hurt &&
      !monster.bound &&
      touching(monster) !== undefined,
  );
  if (!attacker) return { state, events: [] };

  const from = touching(attacker) ?? attacker;
  const away = { x: player.x - from.x, y: player.y - from.y };
  if (isGuarded(state, { x: -away.x, y: -away.y })) return bounceOff(state, attacker, config);
  const harmed = harmPlayer(state, away, config);
  if (!isArmored(state)) return harmed;
  return { ...harmed, state: pushBack(harmed.state, attacker, { x: -away.x, y: -away.y }, config.combat.dazeSeconds.metal, config) };
}

/** The monster is pushed back and needs a moment, a good chance to strike. */
function bounceOff(state: GameState, attacker: MonsterState, config: SimulationConfig): StepResult {
  const { player, gear } = state;
  const { dazeSeconds, monsters: traits } = config.combat;
  const at = { x: (player.x + attacker.x) / 2, y: (player.y + attacker.y) / 2 };
  const pushed = pushBack(state, attacker, DIRECTIONS[player.facing], gear.shield ? dazeSeconds[gear.shield] : 0, config);
  return holdOff(pushed, at, traits[attacker.kind].isHot ?? false, config);
}

/** Unharmed, but dazed for a while. */
function pushBack(state: GameState, attacker: MonsterState, way: Point, seconds: number, config: SimulationConfig): GameState {
  const length = Math.hypot(way.x, way.y) || 1;
  const direction = { x: way.x / length, y: way.y / length };
  const pushed: MonsterState = {
    ...attacker,
    mood: 'rest',
    chasing: false,
    remaining: seconds,
    hurt: { direction, remaining: config.combat.monsterHurtSeconds, isUnharmed: true },
  };
  return { ...state, monsters: state.monsters.map((monster) => (monster === attacker ? pushed : monster)) };
}

/** Costs half a heart and pushes the player along `away`, unless the armor holds it off. */
export function harmPlayer(state: GameState, away: Point, config: SimulationConfig): StepResult {
  const { player } = state;
  const { invulnerableSeconds, knockSeconds } = config.combat;
  if (player.invulnerable > 0) return { state, events: [] };
  if (isArmored(state)) {
    const held = { ...state, armorRest: config.costumes.armorSeconds, player: { ...player, invulnerable: invulnerableSeconds } };
    return { state: held, events: [{ type: 'armor-held', at: { x: player.x, y: player.y } }] };
  }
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
  const { player, gear } = state;
  const isTaken = (item: Loot): boolean =>
    isWithin(config.coinReach, state, item) &&
    // Whoever has found a better one meanwhile keeps that.
    !(item.kind === 'shield' && gear.owned.some(isShield));
  const taken = state.loot.filter(isTaken);
  const count = (wanted: Loot['kind']): number => taken.filter(({ kind }) => kind === wanted).length;
  const homes = taken.flatMap(({ home }) => home ?? []);
  const coins = (state.coins[state.place] ?? []).filter((coin) => !homes.includes(coin));
  return {
    state: {
      ...state,
      ...(homes.length > 0 && { coins: { ...state.coins, [state.place]: coins } }),
      score: state.score + count('coin'),
      gear: count('shield') > 0 ? own(gear, 'wood') : gear,
      player: { ...player, health: Math.min(player.maxHealth, player.health + 2 * count('heart')) },
      loot: state.loot
        .filter((item) => !isTaken(item) && (item.remaining ?? Infinity) > stepSeconds)
        .map((item) =>
          item.remaining === undefined ? item : { ...item, remaining: item.remaining - stepSeconds },
        ),
    },
    events: taken.map(({ kind, x, y }): GameEvent =>
      kind === 'shield'
        ? { type: 'gear-found', at: { x, y }, kind: 'wood' }
        : { type: `${kind}-collected`, at: { x, y } },
    ),
  };
}

export function inFront({ x, y }: Point, facing: Direction, reach: number, width: number): Area {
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

export function overlapsSquare(area: Area, point: Point, size: number): boolean {
  const half = size / 2;
  return (
    area.x < point.x + half &&
    area.x + area.width > point.x - half &&
    area.y < point.y + half &&
    area.y + area.height > point.y - half
  );
}
