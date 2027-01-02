import { describe, expect, it } from 'vitest';
import { spotsOf, traitsOf } from '../../core/bosses';
import { contains, DIRECTIONS, sceneAt, type Direction, type GearKind, type Place, type Point } from '../../core/place';
import { currentSolid } from '../../core/puzzle';
import { isGuarded } from '../../core/shield';
import { createInitialState, step, type GameState, type PlayerCommand, type SimulationConfig } from '../../core/simulation';
import type { MonsterState } from '../../core/state';
import { BALANCING } from '../balancing';
import { flood, key, tileOf, TRICKS, trickOf, type Tile } from './solver';
import { PLACES } from './index';

const STEP = 1 / 60;
const SECONDS = 240;
const idle: PlayerCommand = { moveX: 0, moveY: 0 };

const fights = Object.entries(PLACES).flatMap(([id, place]) =>
  (place?.monsters ?? []).flatMap((monster, index) =>
    place && BALANCING.combat.monsters[monster.kind].phases ? [{ id, place, index, kind: monster.kind, deed: monster.deed }] : [],
  ),
);

/** Free spot beside the boss from where one looks right at it. */
function beside(place: Place, state: GameState, boss: Point, distance: number): { readonly at: Point; readonly facing: Direction } | undefined {
  const sides = [['up', 0, 1], ['down', 0, -1], ['left', 1, 0], ['right', -1, 0]] as const;
  for (const [facing, x, y] of sides) {
    const at = { x: boss.x + x * distance, y: boss.y + y * distance };
    const isFree = currentSolid(place, state)[Math.floor(at.y / place.tileSize)]?.[Math.floor(at.x / place.tileSize)] === false;
    if (isFree) return { at, facing };
  }
  return undefined;
}

/** Somebody who never misses and never gets hurt, but has to use the trick like everybody else. */
function act(state: GameState, boss: MonsterState, place: Place, config: SimulationConfig): { state: GameState; command: PlayerCommand } {
  const { opensBy, onlyBy, onlyWhile, eatsBombs, train } = traitsOf(boss, config);
  const isOpen = boss.mood === 'open';
  const item = trickOf(boss.kind).find((gear) => gear !== 'mirror');
  const isReady = opensBy !== undefined && opensBy !== 'crash' && (!eatsBombs || boss.mood === 'windup');
  const spot = beside(place, state, boss, isOpen ? 20 : 34);
  const safe = { ...state, player: { ...state.player, invulnerable: 9 } };
  // Away in a tunnel or still whistling there is nobody to fight, but the lane is known.
  if (train && !isOpen) {
    if (!boss.ride || state.bomb || state.player.action) return { state: safe, command: idle };
    const player = { ...safe.player, x: boss.home.x, y: boss.home.y - 12, facing: 'down' as const };
    return { state: { ...safe, player, gear: { ...safe.gear, item: 'bombs' } }, command: { ...idle, use: 'item' } };
  }
  if (boss.cups) {
    if (state.player.action) return { state: safe, command: idle };
    return { state: { ...safe, player: { ...safe.player, x: boss.x, y: boss.y + 20, facing: 'up' } }, command: { ...idle, use: 'weapon' } };
  }
  if (boss.ball) {
    const hit = beside(place, state, boss.ball, 20);
    if (!hit || state.player.action || state.hook) return { state: safe, command: idle };
    return { state: { ...safe, player: { ...safe.player, ...hit.at, facing: hit.facing } }, command: { ...idle, use: 'weapon' } };
  }
  const sand = boss.heaps?.find(({ burntFor }) => burntFor === undefined);
  if (boss.heaps) {
    const aim = sand && beside(place, state, sand, 34);
    if (!aim || state.player.action) return { state: safe, command: idle };
    return { state: { ...safe, player: { ...safe.player, ...aim.at, facing: aim.facing }, gear: { ...safe.gear, item: 'fire' } }, command: { ...idle, use: 'item' } };
  }
  if (onlyBy === 'arrow') {
    if (boss.mood !== onlyWhile || state.player.action) return { state: safe, command: idle };
    const player = { ...safe.player, x: boss.x, y: boss.y + 34, facing: 'up' as const };
    return { state: { ...safe, player, gear: { ...safe.gear, item: 'bow' } }, command: { ...idle, use: 'item' } };
  }
  if (!spot || state.player.action || state.thrown || !(isOpen || isReady || opensBy === undefined)) return { state: safe, command: idle };
  const player = { ...safe.player, ...spot.at, facing: spot.facing };
  if (isOpen) return { state: { ...safe, player }, command: { ...idle, use: 'weapon' } };
  if (opensBy === undefined) return { state: { ...safe, player: { ...player, invulnerable: 0, health: player.maxHealth } }, command: idle };
  if (opensBy === 'pot') {
    return { state: { ...safe, player, thrown: { pot: 0, ...spot.at, direction: spot.facing, range: 60 } }, command: idle };
  }
  return { state: { ...safe, player, gear: { ...safe.gear, ...(item && { item }) } as GameState['gear'] }, command: { ...idle, use: 'item' } };
}

describe('Bosses', () => {
  it('wait at the end of six dungeons', () => {
    expect(fights.map(({ kind }) => kind).sort()).toEqual(['engine', 'golem', 'hermit', 'treant', 'witch', 'yeti']);
  });

  it.each(fights)('$kind can be beaten in its room, in two phases', ({ id, place, index, deed }) => {
    const { position } = place.monsters[index] ?? {};
    if (!position) throw new Error('There is no boss.');
    const config = { ...BALANCING, places: PLACES, start: { place: id, position: { x: position.x, y: position.y - 34 }, facing: 'down' as const } };
    const owned: GearKind[] = ['sword', 'bow', 'bombs', 'fire', 'hook', 'mirror'];
    let state: GameState = { ...createInitialState(config), gear: { owned, weapon: 'sword', shield: 'mirror' } };
    const seen = new Set<string>();
    for (let i = 0; i < SECONDS / STEP; i++) {
      const boss = state.monsters.find((monster) => monster.id === index);
      if (!boss) break;
      const acted = act(state, boss, place, config);
      const result = step(acted.state, acted.command, config, STEP);
      state = result.state;
      result.events.forEach(({ type }) => seen.add(type));
    }
    expect(seen).toContain('boss-changed');
    expect(state.deeds).toContain(deed);
  });

  it.each(fights)('$kind is bigger than any other monster', ({ kind }) => {
    const others = Object.values(BALANCING.combat.monsters).filter(({ phases }) => !phases);
    expect(BALANCING.combat.monsters[kind].size).toBeGreaterThan(Math.max(...others.map(({ size }) => size)));
  });

  it.each(fights)('$kind has tips for both phases that show what its trick takes', ({ kind }) => {
    const { onlyBy, phases } = BALANCING.combat.monsters[kind];
    for (const { onlyBy: blow = onlyBy, opensBy = blow, getsDizzy, tips } of phases ?? []) {
      expect(new Set(tips).size).toBe(2);
      // For a crash nothing is needed but a wall, and whoever gets dizzy only has to be dodged.
      if (opensBy === 'crash' || getsDizzy) continue;
      expect(tips?.[1]).toContain(opensBy === 'pot' ? '{pot}' : `{${String(TRICKS[opensBy ?? 'crash'])}}`);
    }
  });

  it.each(fights)('$kind has a room of its own with nothing in the way', ({ place, index }) => {
    const { tileSize, monsters, breakables, chests, goods } = place;
    const scene = sceneAt(place, monsters[index]?.position ?? { x: 0, y: 0 });
    const isHere = (point: Point): boolean => sceneAt(place, point) === scene;
    const { x = 0, y = 0, width = 0, height = 0 } = place.scenes[scene] ?? {};
    const tiles = Array.from({ length: (width / tileSize) * (height / tileSize) }, (_, i): Tile => [
      x / tileSize + (i % (width / tileSize)),
      y / tileSize + Math.floor(i / (width / tileSize)),
    ]);
    // No second task, no other monster, and nothing its shots fly over while the player has to stop.
    expect(monsters.filter(({ position }) => isHere(position))).toHaveLength(1);
    const { switches, blocks, posts, obstacles, pits, cracks, beams } = place;
    const tasks = [...switches.map(({ position }) => position), ...beams.map(({ position }) => position), ...obstacles.flatMap(({ tiles: standing }) => standing), ...blocks, ...posts, ...pits, ...cracks];
    expect(tasks.filter(isHere)).toEqual([]);
    expect(tiles.filter(([column, row]) => place.low[row]?.[column])).toEqual([]);
    // Whatever stands there leans against the wall, so that nobody gets caught on it.
    const things = new Set([...breakables, ...chests, ...goods].map(({ position }) => key(tileOf(place, position))));
    const solid = tiles.filter((tile) => place.solid[tile[1]]?.[tile[0]] !== false || things.has(key(tile)));
    const names = new Set(solid.map(key));
    const border = solid.filter(([column, row]) => column === x / tileSize || row === y / tileSize || column === (x + width) / tileSize - 1 || row === (y + height) / tileSize - 1);
    const wall = flood(border, (tile) => names.has(key(tile)));
    expect(solid.filter((tile) => !wall.has(key(tile)))).toEqual([]);
  });

  it.each(fights)('$kind leaves a heart and a portal to the entrance on free ground', ({ id, place, index, deed }) => {
    const { spoils, position } = place.monsters[index] ?? {};
    if (!spoils || !position || deed === undefined) throw new Error('There is nothing left behind.');
    // Whoever turns up after the victory must not stand on it.
    const state = { ...createInitialState({ ...BALANCING, places: PLACES, start: { place: id, position, facing: 'down' } }), deeds: [deed] };
    const solid = currentSolid(place, state);
    for (const { x, y } of [spoils.heart, spoils.portal]) {
      expect(sceneAt(place, { x, y })).toBe(sceneAt(place, position));
      const corners = [[-6, -6], [6, -6], [-6, 6], [6, 6]] as const;
      expect(corners.map(([dx, dy]) => solid[Math.floor((y + dy) / place.tileSize)]?.[Math.floor((x + dx) / place.tileSize)])).toEqual([false, false, false, false]);
    }
    // Nobody is carried off by accident while reaching for the heart.
    expect(Math.hypot(spoils.heart.x - spoils.portal.x, spoils.heart.y - spoils.portal.y)).toBeGreaterThan(2 * place.tileSize);
    const { place: outside, position: arrival } = spoils.exit;
    expect(PLACES[outside]?.doors.some(({ target, trigger }) => target.place === id && Math.hypot(trigger.x + trigger.width / 2 - arrival.x, trigger.y - arrival.y) <= 2 * place.tileSize)).toBe(true);
  });

  it('leave no place where the mirror shield covers every spot of the witch', () => {
    const fight = fights.find(({ kind }) => kind === 'witch');
    const home = fight?.place.monsters[fight.index]?.position;
    if (!fight || !home) throw new Error('There is no witch.');
    const { place, id, index } = fight;
    const config = { ...BALANCING, places: PLACES, start: { place: id, position: { x: home.x, y: home.y + 40 }, facing: 'up' as const } };
    const initial = createInitialState(config);
    const witch = initial.monsters.find((monster) => monster.id === index);
    const scene = place.scenes[initial.scene];
    if (!witch || !scene) throw new Error('The witch is not in the room.');
    const spots = spotsOf({ ...witch, phase: 1 }, config);
    const safe: string[] = [];
    for (let y = scene.y + 8; y < scene.y + scene.height; y += 8) {
      for (let x = scene.x + 8; x < scene.x + scene.width; x += 8) {
        if (place.solid[Math.floor(y / place.tileSize)]?.[Math.floor(x / place.tileSize)] !== false) continue;
        // Nobody stands in a stairwell, it leads away at once.
        if (place.doors.some(({ trigger }) => contains(trigger, { x, y }))) continue;
        for (const facing of ['up', 'down', 'left', 'right'] as const) {
          const state: GameState = { ...initial, player: { ...initial.player, x, y, facing }, gear: { owned: ['mirror'], weapon: 'sword', shield: 'mirror' } };
          if (spots.every((spot) => isGuarded(state, { x: spot.x - x, y: spot.y - y }))) safe.push(`${String(x - scene.x)} ${String(y - scene.y)} ${facing}`);
        }
      }
    }
    expect(safe).toEqual([]);
  });

  it('only jump to free ground', () => {
    const blocked = fights.flatMap(({ place, index, kind }) => {
      const home = place.monsters[index]?.position ?? { x: 0, y: 0 };
      const boss: MonsterState = { ...home, home, id: index, kind, scene: 0, facing: 'down', health: 1, mood: 'rest', remaining: 0, heading: DIRECTIONS.down, chasing: false, phase: 1 };
      return spotsOf(boss, { combat: BALANCING.combat }).filter(
        ({ x, y }) => place.solid[Math.floor(y / place.tileSize)]?.[Math.floor(x / place.tileSize)] !== false,
      );
    });
    expect(blocked).toEqual([]);
  });
});
