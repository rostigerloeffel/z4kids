import { describe, expect, it } from 'vitest';
import { isMastered } from './bestiary';
import { hitMonsters } from './combat';
import { createConfig, createPlace } from './fixtures';
import { spawnMonsters } from './monsters';
import type { MonsterKind, Place } from './place';
import { hasProgressed, restoreGame, toSavedGame } from './save';
import { createInitialState, step, type GameEvent, type GameState } from './simulation';
import type { Kills } from './state';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };

function setup(monsters: Place['monsters'], kills: Kills = {}) {
  const base = createConfig({ field: createPlace({ monsters }) });
  // Longer than any swing, so each one counts once.
  const config = { ...base, combat: { ...base.combat, monsterHurtSeconds: 1 } };
  const strike = (state: GameState): { state: GameState; events: GameEvent[] } => {
    const events: GameEvent[] = [];
    // Nobody is pushed out of reach, and the next blow counts again.
    let current: GameState = { ...state, monsters: state.monsters.map(({ id, kind, scene, home, facing, health, mood, remaining, heading, chasing }) => ({
      ...home, id, kind, scene, home, facing, health, mood, remaining, heading, chasing,
    })) };
    for (let i = 0; i < 0.35 / STEP; i++) {
      const result = step(current, { ...idle, ...(i === 0 && { use: 'weapon' as const }) }, config, STEP);
      current = result.state;
      events.push(...result.events);
    }
    return { state: current, events };
  };
  /** How many blows the first monster takes. */
  const blows = (weapon: 'sword' | 'longsword'): number => {
    const start = createInitialState(config);
    let state: GameState = { ...start, kills, gear: { owned: [weapon], weapon }, player: { ...start.player, invulnerable: 99 } };
    let count = 0;
    while (state.monsters.length > 0 && count < 9) {
      state = strike(state).state;
      count++;
    }
    return count;
  };
  return { config, start: { ...createInitialState(config), kills }, strike, blows };
}

const at = (kind: MonsterKind, deed?: string) => ({ kind, position: { x: 100, y: 64 }, ...(deed !== undefined && { deed }) });

describe('Monster book', () => {
  it('counts every victory by kind, and the count outlasts a door', () => {
    const { config, start, strike } = setup([at('slime')], { slime: 1, bat: 4 });
    const { state, events } = strike(start);
    expect(state.kills).toEqual({ slime: 2, bat: 4 });
    expect(events).toContainEqual(expect.objectContaining({ type: 'monster-defeated', kind: 'slime', kills: 2 }));
    expect(hasProgressed(start, state)).toBe(true);
    expect(restoreGame(toSavedGame(state, config), config).kills).toEqual(state.kills);
  });

  it('announces once that a kind is mastered', () => {
    const mastered = (kills: number) =>
      setup([at('slime')], { slime: kills }).strike(setup([at('slime')], { slime: kills }).start).events.filter(({ type }) => type === 'monster-mastered');
    expect([mastered(1), mastered(2), mastered(3)].map(({ length }) => length)).toEqual([0, 1, 0]);
  });

  it.each([
    { kind: 'stoneling', weapon: 'sword', before: 3, after: 2 },
    { kind: 'stoneling', weapon: 'longsword', before: 2, after: 1 },
    { kind: 'log', weapon: 'sword', before: 2, after: 1 },
    { kind: 'slime', weapon: 'sword', before: 1, after: 1 },
  ] as const)('saves one blow with the $weapon against a mastered $kind', ({ kind, weapon, before, after }) => {
    expect(setup([at(kind)], { [kind]: 2 }).blows(weapon)).toBe(before);
    expect(setup([at(kind)], { [kind]: 3 }).blows(weapon)).toBe(after);
    // Only this kind is known so well.
    expect(setup([at(kind)], { bat: 3 }).blows(weapon)).toBe(before);
  });

  it.each([
    { kind: 'slime', kills: 1, isCertain: false },
    { kind: 'slime', kills: 2, isCertain: true },
    { kind: 'log', kills: 9, isCertain: false },
  ] as const)('a $kind after $kills victories leaves something for certain: $isCertain', ({ kind, kills, isCertain }) => {
    const { config } = setup([]);
    const combat = { ...config.combat, heartChance: 0.1, coinChance: 0.1 };
    const start = { ...createInitialState(config), kills: { [kind]: kills } };
    const target = spawnMonsters(createPlace({ monsters: [at(kind)] }), 0, [], config);
    const kinds = Array.from({ length: 200 }, (_, seed) =>
      hitMonsters({ ...start, seed, monsters: target }, target, { x: 0, y: 1 }, { ...config, combat }, { damage: 9 }).state.loot[0]?.kind,
    );
    expect(kinds.every((found) => found !== undefined)).toBe(isCertain);
    expect(new Set(kinds)).toEqual(new Set(isCertain ? ['heart', 'coin'] : ['heart', 'coin', undefined]));
  });

  it('never makes a boss easier', () => {
    const { config } = setup([]);
    const phases = [{}, {}] as const;
    const { combat } = config;
    const boss = { combat: { ...combat, monsters: { ...combat.monsters, golem: { ...combat.monsters.golem, phases } } } };
    expect(isMastered({ kills: { golem: 50 } }, 'golem', boss)).toBe(false);
  });

  it('knows the bosses of a game from before it existed', () => {
    const { config, start } = setup([at('golem', 'golem'), at('yeti', 'yeti')]);
    const { kills, ...old } = toSavedGame({ ...start, deeds: ['golem'] }, config);
    expect(kills).toEqual({});
    expect(restoreGame(old, config).kills).toEqual({ golem: 1 });
  });
});
