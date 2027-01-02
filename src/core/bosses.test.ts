import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import { createInitialState, step, type GameState, type PlayerCommand, type SimulationConfig } from './simulation';
import type { BossPhase, Gear, MonsterTraits } from './state';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };
const strike = { ...idle, use: 'weapon' } as const;
const useItem = { ...idle, use: 'item' } as const;

const BASE: MonsterTraits = {
  size: 20, health: 4, speed: 0, chaseSpeed: 0, sight: 300,
  restSeconds: 0.5, windupSeconds: 0.5, walkSeconds: 1, movement: 'any', sleeps: false,
};

/** The player stands at 100, 50 and looks down at a boss that is 25 pixels away. */
function setup(phases: readonly [BossPhase, BossPhase], traits: Partial<MonsterTraits> = {}, item: Gear['item'] = 'bow', y = 75) {
  const field = createPlace({ monsters: [{ kind: 'treant', position: { x: 100, y }, deed: 'treant' }] });
  const base = createConfig({ field });
  const monsters = { ...base.combat.monsters, treant: { ...BASE, ...traits, phases } };
  const config: SimulationConfig = { ...base, combat: { ...base.combat, monsters } };
  const initial = createInitialState(config);
  const start: GameState = {
    ...initial,
    gear: { owned: ['sword', 'bow', 'bombs', 'hook', 'fire', 'ice'], weapon: 'sword', item },
    player: { ...initial.player, facing: 'down' },
  };
  const run = (state: GameState, command: PlayerCommand, seconds: number) => {
    let current = state;
    const events: string[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      const result = step(current, i === 0 ? command : idle, config, STEP);
      current = result.state;
      events.push(...result.events.map(({ type }) => type));
    }
    return { state: current, events };
  };
  return { start, run };
}

const ARROW: BossPhase = { opensBy: 'arrow', openSeconds: 2 };
const open = (state: GameState, remaining = 2): GameState => ({
  ...state,
  monsters: state.monsters.map((monster) => ({ ...monster, mood: 'open', remaining })),
});

describe('Boss', () => {
  it('feels nothing until its trick is used, and says so once per swing', () => {
    const { start, run } = setup([ARROW, ARROW]);
    const { state, events } = run(start, strike, 0.3);
    expect(events.filter((type) => type === 'blow-blocked')).toHaveLength(1);
    expect(state.monsters[0]?.health).toBe(4);
  });

  it('is helpless after the trick, until the time is up', () => {
    const { start, run } = setup([ARROW, ARROW]);
    const shot = run(start, useItem, 0.3);
    expect(shot.events).toContain('boss-opened');
    expect(shot.state.monsters[0]).toMatchObject({ mood: 'open', health: 4 });
    expect(run(shot.state, strike, 0.3).state.monsters[0]?.health).toBe(3);
    expect(run(shot.state, idle, 2.1).state.monsters[0]?.mood).not.toBe('open');
  });

  it('may only feel a blow at the right moment from the right side', () => {
    const mouth: BossPhase = { onlyBy: 'arrow', onlyWhile: 'windup', onlyTowards: 'down' };
    const { start, run } = setup([mouth, ARROW]);
    expect(run(start, useItem, 0.2).events).toContain('blow-blocked');
    const winding = { ...start, monsters: start.monsters.map((monster) => ({ ...monster, mood: 'windup' as const, remaining: 1 })) };
    expect(run(winding, useItem, 0.2).events).toContain('monster-hit');
    expect(run(winding, strike, 0.2).events).toContain('blow-blocked');
    const behind = setup([{ ...mouth, onlyTowards: 'up' }, ARROW]);
    expect(behind.run(winding, useItem, 0.2).events).toContain('blow-blocked');
  });

  it('loses what it has thrown to an arrow, but no fire', () => {
    const { start, run } = setup([ARROW, ARROW]);
        const shot = { id: 90, from: 'treant' as const, x: start.player.x, y: start.player.y + 30, heading: { x: 0, y: -1 }, isHot: false, range: 90 };
    const shoot = (isHot: boolean) => run({ ...start, monsters: [], shots: [{ ...shot, isHot }] }, useItem, 0.15);
    expect(shoot(false).events).toContain('shot-downed');
    expect(shoot(false).state.shots).toEqual([]);
    expect(shoot(true).events).not.toContain('shot-downed');
  });

  it('changes at half of its health, even when a blow is worth more', () => {
    const { start, run } = setup([ARROW, ARROW]);
    const almost = open({ ...start, monsters: start.monsters.map((monster) => ({ ...monster, health: 3 })) });
    const heavy = { ...almost, gear: { ...almost.gear, owned: ['longsword'], weapon: 'longsword' } as const };
    const { state, events } = run(heavy, strike, 0.1);
    expect(events).toContain('boss-changed');
    expect(state.monsters[0]).toMatchObject({ health: 2, phase: 1 });
    expect(state.monsters[0]?.mood).not.toBe('open');
  });

  it('is beaten for good in the second phase', () => {
    const { start, run } = setup([ARROW, ARROW]);
    const last = open({ ...start, monsters: start.monsters.map((monster) => ({ ...monster, health: 1, phase: 1 as const })) });
    const { state, events } = run(last, strike, 0.1);
    expect(events).toContain('monster-defeated');
    expect(state.deeds).toEqual(['treant']);
  });

  it('runs into a wall and is dazed', () => {
    const charge: BossPhase = { movement: 'straight', chaseSpeed: 120, walkSeconds: 9, opensBy: 'crash', openSeconds: 2 };
    const { start, run } = setup([charge, charge]);
    const aside = { ...start, player: { ...start.player, x: 30, y: 75 } };
    const { state, events } = run({ ...aside, player: { ...aside.player, invulnerable: 99 } }, idle, 3.2);
    expect(events).toContain('boss-opened');
    expect(state.monsters[0]?.mood).toBe('open');
  });

  it('bounces off the walls when it rolls and gets dizzy from it', () => {
    const roll: BossPhase = { movement: 'roll', chaseSpeed: 120, walkSeconds: 2, getsDizzy: true, opensBy: 'hook', openSeconds: 2 };
    const { start, run } = setup([roll, roll]);
    const safe = { ...start, player: { ...start.player, invulnerable: 99 } };
    const ways = new Set<string>();
    let state = safe;
    for (let i = 0; i < 3.3 / STEP; i++) {
      state = run(state, idle, STEP).state;
      const heading = state.monsters[0]?.heading;
      if (heading) ways.add(`${String(Math.sign(heading.x))} ${String(Math.sign(heading.y))}`);
    }
    expect(ways.size).toBeGreaterThan(2);
    expect(state.monsters[0]?.mood).toBe('open');
  });

  it('is out of reach below the ground', () => {
    const dive: BossPhase = { dives: true, opensBy: 'arrow', openSeconds: 2 };
    const { start, run } = setup([dive, dive], { walkSeconds: 5 });
    const under = { ...start, monsters: start.monsters.map((monster) => ({ ...monster, y: 57, mood: 'walk' as const, chasing: true, remaining: 3 })) };
    const { state, events } = run(under, strike, 0.3);
    expect(events).toEqual(['weapon-swung']);
    expect(state.player.health).toBe(start.player.health);
  });

  it('is neither frozen nor pulled along', () => {
    const { start, run } = setup([ARROW, ARROW], {}, 'ice');
    expect(run(start, useItem, 0.5).state.monsters[0]?.bound).toBeUndefined();
  });

  it('opens when the hook tears at it or a bomb goes off beside it', () => {
    for (const [item, by] of [['hook', 'hook'], ['bombs', 'bomb'], ['fire', 'fire']] as const) {
      const phase: BossPhase = { opensBy: by, openSeconds: 2 };
      const { start, run } = setup([phase, phase], {}, item);
      expect(run(start, useItem, 2.5).events, item).toContain('boss-opened');
    }
  });

  it('throws several shots at once, apart from each other', () => {
    const fan: BossPhase = { throws: true, shots: 3, opensBy: 'arrow', openSeconds: 2 };
    const { start, run } = setup([fan, fan]);
    const { state } = run({ ...start, player: { ...start.player, invulnerable: 99 } }, idle, 1.15);
    expect(new Set(state.shots.map(({ heading }) => heading.x.toFixed(1))).size).toBe(3);
  });

  it('jumps to another spot before every attack', () => {
    const blinks = [{ x: 0, y: 0 }, { x: -40, y: 0 }, { x: 40, y: 0 }];
    const { start, run } = setup([{}, { blinks, throws: true }], { onlyBy: 'shot' });
    const late = { ...start, monsters: start.monsters.map((monster) => ({ ...monster, phase: 1 as const })) };
    const { state } = run({ ...late, player: { ...late.player, invulnerable: 99 } }, idle, 0.8);
    expect([60, 140]).toContain(state.monsters[0]?.x);
  });

  it('jumps where the player does not look', () => {
    const blinks = [{ x: 0, y: 0 }, { x: 0, y: -60 }, { x: 0, y: 10 }];
    const { start, run } = setup([{}, { blinks, throws: true }], { onlyBy: 'shot' });
    const late = { ...start, player: { ...start.player, invulnerable: 99 }, monsters: start.monsters.map((monster) => ({ ...monster, phase: 1 as const })) };
    for (const seed of [1, 2, 3, 4, 5]) expect(run({ ...late, seed }, idle, 0.8).state.monsters[0]?.y).toBe(15);
  });
});
