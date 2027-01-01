import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import type { BreakableKind, Place } from './place';
import { createInitialState, step, type GameState, type PlayerCommand } from './simulation';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };
const down = { moveX: 0, moveY: 1 };
const sword = { ...idle, use: 'weapon' } as const;

/** The player stands at 100, 50 and faces down. */
function setup(place: Partial<Place>, lootChance = 0) {
  const base = createConfig({ field: createPlace(place) }, { x: 105, y: 45 });
  const config = {
    ...base,
    breaking: {
      ...base.breaking,
      lootChance: { bush: lootChance, grass: lootChance, pot: lootChance, crate: lootChance, withered: 0, icicle: 0 },
    },
  };
  const run = (state: GameState, command: PlayerCommand, seconds: number) => {
    let current = state;
    const events: string[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      const input = i === 0 ? command : { moveX: command.moveX, moveY: command.moveY };
      const result = step(current, input, config, STEP);
      current = result.state;
      events.push(...result.events.map(({ type }) => type));
    }
    return { state: current, events };
  };
  return { start: createInitialState(config), run };
}

const thing = (kind: BreakableKind, x: number, y: number) => ({ kind, position: { x, y } });

describe('Bushes and grass', () => {
  it('a bush blocks the way until it is cut', () => {
    const { start, run } = setup({ breakables: [thing('bush', 105, 65)] });
    expect(run(start, down, 1).state.player.y).toBeLessThanOrEqual(55);
    const cut = run(start, sword, 0.4);
    expect(cut.events.filter((type) => type === 'object-broken')).toHaveLength(1);
    expect(run(cut.state, down, 0.6).state.player.y).toBeGreaterThan(65);
  });

  it('grass can be walked through and cut', () => {
    const { start, run } = setup({ breakables: [thing('grass', 105, 65)] });
    expect(run(start, down, 0.6).state.player.y).toBeGreaterThan(65);
    expect(run(start, sword, 0.1).state.broken).toEqual([0]);
  });

  it('gives a coin to the healthy and a heart only to the hurt', () => {
    const { start, run } = setup({ breakables: [thing('bush', 105, 65)] }, 1);
    expect(run(start, sword, 0.05).state.loot).toMatchObject([{ kind: 'coin' }]);
    const hurt = { ...start, player: { ...start.player, health: 1 } };
    const kinds = Array.from({ length: 20 }, (_, seed) =>
      run({ ...hurt, seed: seed * 7919 + 1 }, sword, 0.05).state.loot[0]?.kind,
    );
    expect(new Set(kinds)).toEqual(new Set(['coin', 'heart']));
  });

  it('a coin from a bush counts like any other', () => {
    const { start, run } = setup({ breakables: [thing('bush', 105, 65)] }, 1);
    const cut = run(start, sword, 0.4).state;
    const { state, events } = run(cut, down, 0.4);
    expect(events).toContain('coin-collected');
    expect(state).toMatchObject({ score: 1, loot: [] });
  });
});

describe('Crates', () => {
  it.each(['sword', 'longsword', 'hammer', 'axe'] as const)('block the way until the %s smashes them', (weapon) => {
    const { start, run } = setup({ breakables: [thing('crate', 105, 65)] });
    const armed = { ...start, gear: { owned: [weapon], weapon } };
    expect(run(armed, down, 1).state.player.y).toBeLessThanOrEqual(55);
    const { state, events } = run(armed, sword, 0.5);
    expect(events).toContain('object-broken');
    expect(state.broken).toEqual([0]);
  });
});

describe('Pots', () => {
  const pot = thing('pot', 105, 55);

  it('is lifted instead of struck and no longer blocks the way', () => {
    const { start, run } = setup({ breakables: [pot] });
    const { state, events } = run(start, sword, 0.1);
    expect(events).toEqual(['pot-lifted']);
    expect(state.player.carrying).toBe(0);
    expect(run(state, down, 0.5).state.player.y).toBeGreaterThan(60);
  });

  it('flies, breaks on the ground and leaves the hands free', () => {
    const { start, run } = setup({ breakables: [pot] });
    const { state, events } = run(run(start, sword, 0.1).state, sword, 1);
    expect(events).toEqual(['pot-thrown', 'object-broken']);
    expect(state.thrown).toBeUndefined();
    expect(state.player.carrying).toBeUndefined();
  });

  it('stays in the hands as long as another one is flying', () => {
    const { start, run } = setup({ breakables: [pot, thing('pot', 105, 75)] });
    const flying = run(run(start, sword, 0.1).state, sword, STEP).state;
    const both = { ...flying, player: { ...flying.player, carrying: 1 } };
    const { state, events } = run(both, sword, STEP);
    expect(events).toEqual([]);
    expect(state).toMatchObject({ player: { carrying: 1 }, thrown: { pot: 0 } });
    const landed = run(state, { moveX: 0, moveY: 0 }, 1);
    expect(landed.events).toEqual(['object-broken']);
    expect(run(landed.state, sword, 1).events).toEqual(['pot-thrown', 'object-broken']);
  });

  it('hits a monster', () => {
    const { start, run } = setup({
      breakables: [pot],
      monsters: [{ kind: 'log', position: { x: 105, y: 80 } }],
    });
    const asleep = run(start, sword, STEP).state;
    expect(run(asleep, sword, 0.3).events).toContain('monster-hit');
  });

  it('pulls a lever', () => {
    const { start, run } = setup({
      breakables: [pot],
      switches: [{ kind: 'lever', position: { x: 105, y: 75 } }],
    });
    const { events } = run(run(start, sword, 0.1).state, sword, 0.5);
    expect(events).toEqual(['pot-thrown', 'lever-pulled', 'object-broken']);
  });

  it('breaks when the player gets hurt', () => {
    const { start, run } = setup({
      breakables: [pot],
      monsters: [{ kind: 'slime', position: { x: 105, y: 30 } }],
    });
    const { state, events } = run(run(start, sword, STEP).state, { moveX: 0, moveY: -1 }, 0.5);
    expect(events).toContain('player-hurt');
    expect(events).toContain('object-broken');
    expect(state.player.carrying).toBeUndefined();
  });

  it('everything is back after a door, empty-handed', () => {
    const { start, run } = setup({
      breakables: [pot, thing('bush', 45, 45)],
      doors: [
        {
          trigger: { x: 90, y: 60, width: 30, height: 10 },
          direction: 'down',
          target: { place: 'field', position: { x: 105, y: 25 }, facing: 'down' },
        },
      ],
    });
    const { state, events } = run(run(start, sword, 0.1).state, down, 0.6);
    expect(events).toContain('door-used');
    expect(state.broken).toEqual([]);
    expect(state.player.carrying).toBeUndefined();
  });
});
