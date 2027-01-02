import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import { burnFlags } from './flags';
import { fallApart } from './heaps';
import { createInitialState, step, type GameState, type SimulationConfig } from './simulation';
import type { BossPhase, Heap, HeapTraits, MonsterTraits } from './state';

const STEP = 1 / 60;
const HEAPS: HeapTraits = { count: 3, reach: { x: 70, y: 60 }, size: 16, speed: 60, slideSeconds: 1, restSeconds: 1 };
const SAND: BossPhase = { opensBy: 'fire', openSeconds: 2 };
const APART: BossPhase = { opensBy: 'fire', heaps: HEAPS, rounds: 3, outburst: { kind: 'whirl', warnSeconds: 0.5, beats: 1, beatSeconds: 1 } };
const TRAITS: MonsterTraits = {
  size: 16, health: 6, speed: 0, chaseSpeed: 0, sight: 300,
  restSeconds: 0.5, windupSeconds: 0.5, walkSeconds: 1, movement: 'any', sleeps: false, phases: [SAND, APART],
};

function setup() {
  const field = createPlace({ monsters: [{ kind: 'golem', position: { x: 80, y: 80 }, deed: 'golem' }] });
  const base = createConfig({ field });
  const config: SimulationConfig = { ...base, combat: { ...base.combat, monsters: { ...base.combat.monsters, golem: TRAITS } } };
  const initial = createInitialState(config);
  const state: GameState = { ...initial, player: { ...initial.player, x: 20, y: 130 } };
  return { config, state };
}

const still = (x: number, changes: Partial<Heap> = {}): Heap => ({ x, y: 80, heading: { x: 0, y: 1 }, sliding: 0, resting: 9, ...changes });
const withHeaps = (state: GameState, heaps: readonly Heap[], health = 3): GameState => ({
  ...state, monsters: state.monsters.map((monster) => ({ ...monster, phase: 1, health, heaps })),
});

describe('Heaps of sand', () => {
  it('come out of the castle to all sides and keep apart', () => {
    const heaps = fallApart({ x: 80, y: 80 }, HEAPS);
    expect(heaps).toHaveLength(3);
    const sum = heaps.reduce((total, { heading }) => ({ x: total.x + heading.x, y: total.y + heading.y }), { x: 0, y: 0 });
    expect(Math.hypot(sum.x, sum.y)).toBeLessThan(0.01);
    expect(new Set(heaps.map(({ resting }) => resting)).size).toBe(3);
  });

  it('slide towards the player and rest in between', () => {
    const { config, state } = setup();
    let current = withHeaps(state, [still(80, { resting: 0 })]);
    const before = Math.hypot(80 - 20, 80 - 130);
    for (let i = 0; i < 1.3 / STEP; i++) current = step(current, { moveX: 0, moveY: 0 }, config, STEP).state;
    const [heap] = current.monsters[0]?.heaps ?? [];
    expect(heap && Math.hypot(heap.x - 20, heap.y - 130)).toBeLessThan(before - 30);
    expect(heap?.resting).toBeGreaterThan(0);
  });

  it('only hurt while they slide', () => {
    const { config, state } = setup();
    const touch = (heap: Heap) => {
      const ready = withHeaps(state, [heap]);
      return step({ ...ready, player: { ...ready.player, x: heap.x, y: heap.y } }, { moveX: 0, moveY: 0 }, config, STEP).events.map(({ type }) => type);
    };
    expect(touch(still(80, { sliding: 0.5 }))).toContain('player-hurt');
    expect(touch(still(80))).not.toContain('player-hurt');
    expect(touch(still(80, { sliding: 0.5, burntFor: 0 }))).not.toContain('player-hurt');
  });

  it('lose their flag in a fire, one at a time, and keep still then', () => {
    const { config, state } = setup();
    const burnt = burnFlags(withHeaps(state, [still(40), still(80, { sliding: 1 }), still(120)]), { x: 80, y: 80 }, 6, config);
    expect(burnt.events.map(({ type }) => type)).toEqual(['flag-burnt']);
    expect(burnt.state.monsters[0]?.health).toBe(3);
    let current = burnt.state;
    for (let i = 0; i < 1 / STEP; i++) current = step(current, { moveX: 0, moveY: 0 }, config, STEP).state;
    expect(current.monsters[0]?.heaps?.map((heap) => heap.burntFor !== undefined)).toEqual([false, true, false]);
    expect(current.monsters[0]?.heaps?.[1]).toMatchObject({ x: 80, y: 80 });
  });

  it('end the round with the last flag, whirl around and raise new ones', () => {
    const { config, state } = setup();
    const ready = withHeaps(state, [still(40, { burntFor: 9 }), still(80), still(120, { burntFor: 9 })]);
    const { state: after } = burnFlags(ready, { x: 80, y: 80 }, 6, config);
    expect(after.monsters[0]?.health).toBe(2);
    expect(burnFlags(after, { x: 80, y: 80 }, 6, config).state.monsters[0]?.health).toBe(2);
    let current = after;
    for (let i = 0; i < 3.5 / STEP; i++) current = step(current, { moveX: 0, moveY: 0 }, config, STEP).state;
    expect(current.monsters[0]?.heaps?.every(({ burntFor }) => burntFor === undefined)).toBe(true);
    expect(burnFlags(withHeaps(state, ready.monsters[0]?.heaps ?? [], 1), { x: 80, y: 80 }, 6, config).state.monsters).toEqual([]);
  });
});
