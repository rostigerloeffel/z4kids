import { burnPlants } from './breakables';
import { hitMonsters } from './combat';
import { contains, DIRECTIONS, isSameTile, sceneAt, touches, type Area, type Place, type Point, type StaffKind } from './place';
import { currentSolid, lightTorches } from './puzzle';
import type { GameEvent, GameState, MonsterState, SimulationConfig, Spell, StepResult } from './state';
import { villagerTiles } from './villager-tiles';

/** The order in which the staffs take turns. */
export const STAFFS: readonly StaffKind[] = ['fire', 'ice', 'earth'];

/** Ice and bushes keep this distance in tiles from the edge of the scene, so that every way into it stays open. */
export const MAGIC_MARGIN = 2;

/** The staff that comes next, or none if there is nothing to swap. */
export function nextStaff({ staff, staffs }: Pick<GameState, 'staff' | 'staffs'>): StaffKind | undefined {
  const owned = STAFFS.filter((kind) => staffs.includes(kind));
  const next = staff && owned[(owned.indexOf(staff) + 1) % owned.length];
  return next === staff ? undefined : next;
}

export function swapStaff(state: GameState): StepResult {
  const staff = nextStaff(state);
  if (!staff) return { state, events: [] };
  return { state: { ...state, staff }, events: [{ type: 'staff-swapped', staff }] };
}

/** Sends the spell of the equipped staff on its way. */
export function castSpell(state: GameState, config: SimulationConfig): StepResult {
  const { player, staff, nextId } = state;
  if (!staff) return { state, events: [] };
  const { x, y, facing } = player;
  const action = { weapon: 'staff', remaining: config.magic.staffSeconds } as const;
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
  const torches = lightTorches(state, area, config, place);
  // Grass burns down on the way without stopping the fireball.
  const grass = burnPlants(torches.state, area, 'grass', config, place);
  const events = [...torches.events, ...grass.events];
  const isHit = touched(grass.state, spell, config).length > 0 || torches.events.length > 0;
  if (!isHit && isFlying(state, spell, place)) return fly(grass.state, spell, events);

  const struck = grass.state.monsters.filter(
    (monster) => Math.hypot(monster.x - spell.x, monster.y - spell.y) <= blastRadius,
  );
  const hit = hitMonsters(grass.state, struck, DIRECTIONS[spell.direction], config, fireDamage);
  const plants = burnPlants(hit.state, square(spell, 2 * blastRadius), 'all', config, place);
  return {
    state: plants.state,
    events: [...events, { type: 'spell-ended', staff: 'fire', at: pointOf(spell) }, ...hit.events, ...plants.events],
  };
}

/** The ice beam passes through monsters and turns water below it into floes. */
function freeze(state: GameState, spell: Spell, config: SimulationConfig, place: Place): StepResult {
  const { iceWidth, iceSeconds } = config.magic;
  const bound = bind(state, touched(state, spell, config), 'ice', iceSeconds);
  const floes = waterBelow(state, spell, iceWidth, place);
  const next = { ...bound.state, frozen: [...bound.state.frozen, ...floes] };
  const events: GameEvent[] = [
    ...bound.events,
    ...floes.slice(0, 1).map((at) => ({ type: 'water-frozen', at }) as const),
  ];
  if (isFlying(state, spell, place)) return fly(next, spell, events);
  return { state: next, events: [...events, { type: 'spell-ended', staff: 'ice', at: pointOf(spell) }] };
}

/** The spell of the earth lets bushes sprout on soil and ties monsters down. */
function grow(state: GameState, spell: Spell, config: SimulationConfig, place: Place): StepResult {
  const { vineRadius, vineSeconds, maxBushes } = config.magic;
  if (touched(state, spell, config).length > 0) {
    const near = state.monsters.filter(({ x, y }) => Math.hypot(x - spell.x, y - spell.y) <= vineRadius);
    const bound = bind(state, near, 'earth', vineSeconds);
    return { state: bound.state, events: [...bound.events, { type: 'spell-ended', staff: 'earth', at: pointOf(spell) }] };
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
      !state.frozen.some((floe) => isSameTile(floe, tile, tileSize)) &&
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

function touched(state: GameState, spell: Spell, config: SimulationConfig): MonsterState[] {
  const { monsters } = config.combat;
  return state.monsters.filter((monster) =>
    touches(monster, monsters[monster.kind].size, spell, config.magic.spellSize),
  );
}

function bind(state: GameState, caught: readonly MonsterState[], by: 'ice' | 'earth', seconds: number): StepResult {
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
  const [column, row] = [Math.floor(spell.x / place.tileSize), Math.floor(spell.y / place.tileSize)];
  const area = place.scenes[state.scene];
  const isBlocked = (currentSolid(place, state)[row]?.[column] ?? true) && !(place.low[row]?.[column] ?? false);
  return spell.range > 0 && !isBlocked && area !== undefined && contains(area, spell);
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
