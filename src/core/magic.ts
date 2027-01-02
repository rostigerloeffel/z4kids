import { burnPlants } from './breakables';
import { isBoss, isUnder } from './bosses';
import { hitMonsters } from './combat';
import { glazeHeaps } from './glass';
import { partsOf } from './parts';
import { contains, DIRECTIONS, isSameTile, sceneAt, touches, type Area, type Place, type Point, type StaffKind } from './place';
import { currentSolid, isBlockedInAir, lightTorches } from './puzzle';
import type { BondKind, GameEvent, GameState, MonsterState, SimulationConfig, Spell, StepResult } from './state';
import { isFreeWay } from './reach';
import { villagerTiles } from './villager-tiles';
import { isDressedAs } from './wardrobe';

export const STAFFS: readonly StaffKind[] = ['fire', 'ice', 'earth'];

/** Ice and bushes keep this distance in tiles from the edge of the scene, so that every way into it stays open. */
export const MAGIC_MARGIN = 2;

/** Sends the spell of a staff on its way. */
export function castSpell(state: GameState, staff: StaffKind, config: SimulationConfig): StepResult {
  const { player, nextId } = state;
  const { x, y, facing } = player;
  const action = { tool: 'staff', remaining: config.magic.staffSeconds } as const;
  const spell: Spell = { id: nextId, staff, x, y, direction: facing, range: config.magic.spellRange, grown: 0 };
  return {
    state: {
      ...state,
      player: { ...player, moving: false, pushing: 0, action },
      spells: [...state.spells, spell],
      nextId: nextId + 1,
    },
    events: [{ type: 'spell-cast', staff }],
  };
}

export function flySpells(
  state: GameState,
  config: SimulationConfig,
  place: Place,
  stepSeconds: number,
): StepResult {
  if (state.spells.length === 0) return { state, events: [] };
  const events: GameEvent[] = [];
  let next: GameState = { ...state, spells: [] };
  for (const spell of state.spells) {
    const { x, y } = DIRECTIONS[spell.direction];
    const distance = config.magic.spellSpeed * stepSeconds;
    const moved = {
      ...spell,
      x: spell.x + x * distance,
      y: spell.y + y * distance,
      range: spell.range - distance,
    };
    const result = ACT[spell.staff](next, moved, config, place);
    next = result.state;
    events.push(...result.events);
  }
  return { state: next, events };
}

type Act = (state: GameState, spell: Spell, config: SimulationConfig, place: Place) => StepResult;

const ACT: Readonly<Record<StaffKind, Act>> = { fire: burn, ice: freeze, earth: grow };

/** The fireball bursts at the first thing it meets and scorches everything close by. */
function burn(state: GameState, spell: Spell, config: SimulationConfig, place: Place): StepResult {
  const { spellSize, blastRadius, fireDamage } = config.magic;
  const area = square(spell, spellSize);
  const torches = lightTorches(state, area, place);
  // Grass burns down on the way without stopping the fireball.
  const grass = burnPlants(torches.state, area, 'grass', config, place);
  const events = [...torches.events, ...grass.events];
  const isHit = touched(grass.state, spell, config).length > 0 || torches.events.length > 0;
  if (!isHit && isFlying(state, spell, place)) return fly(grass.state, spell, events);

  const beside = besideSpell(grass.state, spell, config, place);
  const struck = grass.state.monsters.filter(
    (monster) =>
      !monster.heaps &&
      (Math.hypot(monster.x - spell.x, monster.y - spell.y) <= blastRadius || beside.includes(monster)) &&
      !config.combat.monsters[monster.kind].isHot,
  );
  const glazed = glazeHeaps(grass.state, spell, blastRadius, config);
  const hit = hitMonsters(glazed.state, struck, DIRECTIONS[spell.direction], config, { damage: fireDamage, by: 'fire' });
  const plants = burnPlants(hit.state, square(spell, 2 * blastRadius), 'all', config, place);
  return {
    state: plants.state,
    events: [...events, { type: 'spell-ended', staff: 'fire', at: pointOf(spell) }, ...spread(state, spell), ...glazed.events, ...hit.events, ...plants.events],
  };
}

/** The ice beam passes through monsters and turns water below it into floes. */
function freeze(state: GameState, spell: Spell, config: SimulationConfig, place: Place): StepResult {
  const { iceWidth, iceSeconds, floeSeconds } = config.magic;
  const hit = touched(state, spell, config);
  const beside = hit.length > 0 ? besideSpell(state, spell, config, place) : [];
  const caught = state.monsters.filter((monster) => (hit.includes(monster) || beside.includes(monster)) && !isBoss(monster, config));
  const bound = bind(state, caught, 'ice', iceSeconds);
  const below = waterBelow(state, spell, iceWidth, place);
  // A second spell makes melting ice firm again.
  const others = state.frozen.filter((floe) => !below.some((tile) => isSameTile(floe, tile, place.tileSize)));
  const isNew = below.length + others.length > state.frozen.length;
  const next = {
    ...bound.state,
    frozen: [...others, ...below.map((tile) => ({ ...tile, remaining: floeSeconds }))],
  };
  const events: GameEvent[] = [
    ...bound.events,
    ...(bound.events.length > 0 ? spread(state, spell) : []),
    ...(isNew ? below.slice(0, 1) : []).map((at) => ({ type: 'water-frozen', at }) as const),
  ];
  if (isFlying(state, spell, place)) return fly(next, spell, events);
  return { state: next, events: [...events, { type: 'spell-ended', staff: 'ice', at: pointOf(spell) }] };
}

/** The spell of the earth lets bushes sprout on soil and ties monsters down. */
function grow(state: GameState, spell: Spell, config: SimulationConfig, place: Place): StepResult {
  const { vineRadius, vineSeconds, maxBushes } = config.magic;
  if (touched(state, spell, config).length > 0) {
    const beside = besideSpell(state, spell, config, place);
    const near = state.monsters.filter(
      (monster) =>
        !isBoss(monster, config) &&
        (Math.hypot(monster.x - spell.x, monster.y - spell.y) <= vineRadius || beside.includes(monster)),
    );
    const bound = bind(state, near, 'earth', vineSeconds);
    return { state: bound.state, events: [...bound.events, { type: 'spell-ended', staff: 'earth', at: pointOf(spell) }, ...spread(state, spell)] };
  }
  const { tileSize } = place;
  const at = middleOf(spell, tileSize);
  const isSprouting = spell.grown < maxBushes && canGrow(state, at, config, place);
  const next = isSprouting ? { ...state, grown: [...state.grown, at] } : state;
  const events: GameEvent[] = isSprouting ? [{ type: 'bush-grown', at }] : [];
  const moved = isSprouting ? { ...spell, grown: spell.grown + 1 } : spell;
  // It runs below the bushes it has grown itself.
  if (isFlying({ ...state, grown: [] }, spell, place)) return fly(next, moved, events);
  return { state: next, events: [...events, { type: 'spell-ended', staff: 'earth', at: pointOf(spell) }] };
}

function canGrow(state: GameState, at: Point, config: SimulationConfig, place: Place): boolean {
  const { tileSize, soil } = place;
  const [column, row] = [Math.floor(at.x / tileSize), Math.floor(at.y / tileSize)];
  if (!soil[row]?.[column] || currentSolid(place, state)[row]?.[column] !== false) return false;
  if (isNearEdge(at, state.scene, place)) return false;
  const { monsters } = config.combat;
  return (
    !touches(state.player, config.playerSize, at, tileSize) &&
    !state.monsters.some((monster) => touches(monster, monsters[monster.kind].size, at, tileSize)) &&
    !villagerTiles(place, state).some((tile) => isSameTile(tile, at, tileSize))
  );
}

/** Open water across the direction of flight, wide enough to walk on comfortably. */
function waterBelow(state: GameState, spell: Spell, width: number, place: Place): Point[] {
  const { tileSize, water } = place;
  const { x, y } = DIRECTIONS[spell.direction];
  const across = [-width / 2, 0, width / 2 - 1].map((side) =>
    middleOf({ x: spell.x + y * side, y: spell.y + x * side }, tileSize),
  );
  return across.filter((tile, index) => {
    const isWater = water[Math.floor(tile.y / tileSize)]?.[Math.floor(tile.x / tileSize)] ?? false;
    return (
      isWater &&
      across.findIndex((other) => isSameTile(other, tile, tileSize)) === index &&
      !isNearEdge(tile, state.scene, place)
    );
  });
}

function isNearEdge(at: Point, scene: number, place: Place): boolean {
  const area = place.scenes[scene];
  const margin = MAGIC_MARGIN * place.tileSize;
  return (
    !area ||
    sceneAt(place, at) !== scene ||
    at.x < area.x + margin ||
    at.y < area.y + margin ||
    at.x > area.x + area.width - margin ||
    at.y > area.y + area.height - margin
  );
}

/**
 * Whoever else the spell of a complete wizard gets. It only reaches monsters, everything in the world still
 * needs to be hit itself. Walls hold it off.
 */
function besideSpell(state: GameState, spell: Spell, config: SimulationConfig, place: Place): MonsterState[] {
  if (!isDressedAs(state, 'wizard')) return [];
  const { tileSize, low } = place;
  const solid = currentSolid(place, state);
  const isBlocked = ({ x, y }: Point): boolean => {
    const [column, row] = [Math.floor(x / tileSize), Math.floor(y / tileSize)];
    return (solid[row]?.[column] ?? true) && !(low[row]?.[column] ?? false);
  };
  // At a wall it bursts inside of it, so the way begins just in front.
  const { x, y } = DIRECTIONS[spell.direction];
  const from = { x: spell.x - (x * tileSize) / 2, y: spell.y - (y * tileSize) / 2 };
  return state.monsters.filter(
    (monster) =>
      monster.scene === state.scene &&
      !isUnder(monster, config) &&
      Math.hypot(monster.x - spell.x, monster.y - spell.y) <= config.costumes.spellRadius &&
      isFreeWay(from, monster, isBlocked),
  );
}

function spread(state: GameState, spell: Spell): readonly GameEvent[] {
  return isDressedAs(state, 'wizard') ? [{ type: 'spell-spread', staff: spell.staff, at: pointOf(spell) }] : [];
}

function touched(state: GameState, spell: Spell, config: SimulationConfig): MonsterState[] {
  const { monsters } = config.combat;
  return state.monsters.filter((monster) =>
    !isUnder(monster, config) && partsOf(monster, config).some((part) => touches(part, monsters[monster.kind].size, spell, config.magic.spellSize)),
  );
}

export function bind(state: GameState, caught: readonly MonsterState[], by: BondKind, seconds: number): StepResult {
  const fresh = caught.filter(({ bound }) => bound?.by !== by);
  if (fresh.length === 0) return { state, events: [] };
  return {
    state: {
      ...state,
      monsters: state.monsters.map((monster) =>
        fresh.includes(monster) ? { ...monster, bound: { by, remaining: seconds } } : monster,
      ),
    },
    events: fresh.map(({ x, y }) => ({ type: 'monster-bound', at: { x, y }, by })),
  };
}

function isFlying(state: GameState, spell: Spell, place: Place): boolean {
  const area = place.scenes[state.scene];
  return spell.range > 0 && !isBlockedInAir(state, place, spell) && area !== undefined && contains(area, spell);
}

function fly(state: GameState, spell: Spell, events: readonly GameEvent[]): StepResult {
  return { state: { ...state, spells: [...state.spells, spell] }, events };
}

function pointOf({ x, y }: Point): Point {
  return { x, y };
}

function middleOf({ x, y }: Point, tileSize: number): Point {
  return { x: (Math.floor(x / tileSize) + 0.5) * tileSize, y: (Math.floor(y / tileSize) + 0.5) * tileSize };
}

function square({ x, y }: Point, size: number): Area {
  return { x: x - size / 2, y: y - size / 2, width: size, height: size };
}
