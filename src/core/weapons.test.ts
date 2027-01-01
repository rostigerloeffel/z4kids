import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import { equip } from './gear';
import type { Obstacle, Place, WeaponKind } from './place';
import { isGuarded } from './shield';
import { createInitialState, step, type GameState, type PlayerCommand } from './simulation';

const STEP = 1 / 60;
const idle: PlayerCommand = { moveX: 0, moveY: 0 };
const swing = { ...idle, use: 'weapon' } as const;
const ahead = { x: 115, y: 50 };

function setup(weapon: WeaponKind, place: Partial<Place>) {
  const config = createConfig({ field: createPlace(place) });
  const start = createInitialState(config);
  const state: GameState = {
    ...start,
    player: { ...start.player, facing: 'right' },
    gear: { owned: ['sword', weapon], weapon },
  };
  return {
    config,
    state,
    /** One press, then waiting. */
    run: (from: GameState, command: PlayerCommand, seconds: number) => {
      let current = from;
      const events: string[] = [];
      for (let index = 0; index < Math.round(seconds / STEP); index++) {
        const result = step(current, index === 0 ? command : idle, config, STEP);
        current = result.state;
        events.push(...result.events.map(({ type }) => type));
      }
      return { state: current, events };
    },
  };
}

const peg: Obstacle = { kind: 'peg', tiles: [ahead], opens: [ahead] };
const tree: Obstacle = { kind: 'notched-tree', tiles: [ahead], opens: [ahead, { x: 125, y: 50 }] };
const water = createPlace().solid.map((line, row) => line.map((_, column) => row === 5 && (column === 11 || column === 12)));

describe('Weapons', () => {
  it.each([
    ['hammer', peg, true],
    ['axe', peg, false],
    ['longsword', peg, false],
    ['axe', tree, true],
    ['hammer', tree, false],
    ['sword', tree, false],
  ] as const)('%s clears %o: %s', (weapon, obstacle, isCleared) => {
    const { state, run } = setup(weapon, { obstacles: [obstacle], solid: water });
    expect(run(state, swing, 0.5).events.includes('obstacle-cleared')).toBe(isCleared);
  });

  it('a felled tree carries the player across the water', () => {
    const { state, run, config } = setup('axe', { obstacles: [tree], solid: water });
    let current = run(state, swing, 0.5).state;
    for (let index = 0; index < 60; index++) current = step(current, { moveX: 1, moveY: 0 }, config, STEP).state;
    expect(current.player.x).toBeGreaterThan(135);
  });

  it('the hammer smashes pots and leaves plants alone, blades do it the other way round', () => {
    const of = (weapon: WeaponKind, kind: 'pot' | 'bush') => {
      const { state, run } = setup(weapon, { breakables: [{ kind, position: ahead }] });
      return run(state, swing, 0.1).events.filter((type) => type !== 'weapon-swung');
    };
    expect(of('hammer', 'pot')).toEqual(['object-broken']);
    expect(of('hammer', 'bush')).toEqual([]);
    expect(of('axe', 'pot')).toEqual(['pot-lifted']);
    expect(of('axe', 'bush')).toEqual(['object-broken']);
    expect(of('longsword', 'bush')).toEqual(['object-broken']);
  });

  it('a weapon that is drawn back hits nothing, then everything once', () => {
    const { state, config } = setup('hammer', { breakables: [{ kind: 'pot', position: ahead }] });
    const { hammer } = config.combat.weapons;
    const weapons = { ...config.combat.weapons, hammer: { ...hammer, windup: 0.1 } };
    const slow = { ...config, combat: { ...config.combat, weapons } };
    const hits: number[] = [];
    let current = state;
    for (let index = 0; index < 30; index++) {
      const result = step(current, index === 0 ? swing : idle, slow, STEP);
      current = result.state;
      if (result.events.some(({ type }) => type === 'object-broken')) hits.push(index);
    }
    expect(hits).toEqual([6]);
  });

  it('a swing hits a monster once, even if it cannot get out of reach', () => {
    const solid = createPlace().solid.map((line) => line.map((_, column) => column === 12));
    const { state, config } = setup('hammer', { solid, monsters: [{ kind: 'log', position: ahead }] });
    const { combat } = config;
    const slow = {
      ...config,
      combat: {
        ...combat,
        monsterHurtSeconds: 0.1,
        weapons: { ...combat.weapons, hammer: { ...combat.weapons.hammer, seconds: 0.5 } },
        monsters: { ...combat.monsters, log: { ...combat.monsters.log, health: 9 } },
      },
    };
    const monsters = state.monsters.map((monster) => ({ ...monster, health: 9 }));
    const swingOnce = (from: GameState) => {
      let current = from;
      let hits = 0;
      for (let index = 0; index < 32; index++) {
        const result = step(current, index === 0 ? swing : idle, slow, STEP);
        current = result.state;
        hits += result.events.filter(({ type }) => type === 'monster-hit').length;
      }
      return { current, hits };
    };
    const first = swingOnce({ ...state, monsters });
    expect(first.hits).toBe(1);
    // The next swing counts anew.
    const { x, y } = state.player;
    expect(swingOnce({ ...first.current, monsters, player: { ...first.current.player, x, y } }).hits).toBe(1);
  });

  it.each(['sword', 'longsword', 'hammer', 'axe'] as const)('the %s pulls levers', (weapon) => {
    const { state, run } = setup(weapon, { switches: [{ kind: 'lever', position: ahead }] });
    expect(run(state, swing, 0.1).events).toContain('lever-pulled');
  });

  it('the long sword leaves no hand for the shield, choosing the shield puts it away again', () => {
    const { state } = setup('hammer', {});
    const armed: GameState = { ...state, gear: { owned: ['sword', 'hammer', 'longsword', 'wood'], weapon: 'hammer', shield: 'wood' } };
    expect(isGuarded(armed, { x: 1, y: 0 })).toBe(true);
    const both = equip(armed, 'longsword').state;
    expect(both.gear.shield).toBe('wood');
    expect(isGuarded(both, { x: 1, y: 0 })).toBe(false);
    const { gear } = equip(both, 'wood').state;
    expect(gear.weapon).toBe('hammer');
  });
});

describe('Rattler', () => {
  const rattler = { monsters: [{ kind: 'rattler', position: ahead }] } as const;

  it('falls into a harmless heap, cannot be hit meanwhile and gets up again', () => {
    const { state, run } = setup('sword', rattler);
    const heap = run(state, swing, 0.4);
    expect(heap.events).toContain('monster-crumbled');
    expect(heap.state.monsters).toMatchObject([{ mood: 'heap', health: 2 }]);
    const again = run(heap.state, swing, 0.3);
    expect(again.events).toEqual(['weapon-swung']);
    expect(run(again.state, idle, 1).state.monsters[0]?.mood).not.toBe('heap');
  });

  it('the hammer defeats it at once, even as a heap', () => {
    const { state, run } = setup('hammer', rattler);
    expect(run(state, swing, 0.1).events).toContain('monster-defeated');
    const [monster] = state.monsters;
    if (!monster) throw new Error('No rattler.');
    const heap = { ...state, monsters: [{ ...monster, mood: 'heap' as const, remaining: 1 }] };
    expect(run(heap, swing, 0.1).events).toContain('monster-defeated');
  });

  it('is defeated by any weapon in the end', () => {
    const { state, run } = setup('sword', rattler);
    const [monster] = state.monsters;
    if (!monster) throw new Error('No rattler.');
    const weak = { ...state, monsters: [{ ...monster, health: 1 }] };
    expect(run(weak, swing, 0.1).events).toContain('monster-defeated');
  });
});
