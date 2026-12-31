import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import type { Place, Villager } from './place';
import { createInitialState, step, type GameState, type PlayerCommand } from './simulation';

const idle = { moveX: 0, moveY: 0 };
const press = { ...idle, attack: 'sword' } as const;
const STEP = 1 / 60;

const jonas: Villager = {
  id: 'jonas',
  position: { x: 100, y: 63 },
  quest: { kind: 'ball', amount: 1, reward: { kind: 'coins', amount: 5 } },
};

function setup(place: Partial<Place>) {
  const config = createConfig({ field: createPlace(place) });
  const run = (state: GameState, command: PlayerCommand, seconds = STEP) => {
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

describe('Bewohner', () => {
  it('reden, statt vom Schwert getroffen zu werden', () => {
    const { start, run } = setup({ villagers: [{ id: 'ben', position: { x: 100, y: 63 } }] });
    const { state, events } = run(start, press);
    expect(events).toEqual(['talk-started']);
    expect(state.talk).toMatchObject({ villager: 0, part: 'greet' });
    expect(state.player.action).toBeUndefined();
  });

  it('hören nur, wer vor ihnen steht und sie ansieht', () => {
    const { start, run } = setup({ villagers: [{ id: 'ben', position: { x: 100, y: 37 } }] });
    expect(run(start, press).events).toEqual(['sword-swung']);
    expect(run(start, { ...press, moveY: -1 }).events).toEqual(['talk-started']);
  });

  it('lassen die Welt warten, bis weitergedrückt wird, aber nicht zu früh', () => {
    const { start, run } = setup({
      villagers: [{ id: 'ben', position: { x: 100, y: 63 } }],
      monsters: [{ kind: 'slime', position: { x: 60, y: 50 } }],
    });
    const talking = run(start, press).state;
    const early = run(talking, press, 0.1).state;
    expect(early.talk).toBeDefined();
    const waited = run(early, { moveX: 1, moveY: 0 }, 5).state;
    expect(waited.monsters).toEqual(talking.monsters);
    expect(waited.player).toEqual(talking.player);
    expect(run(waited, press).state.talk).toBeUndefined();
  });

  it('bitten, solange etwas fehlt, und geben dann genau einmal eine Belohnung', () => {
    const { start, run } = setup({ villagers: [jonas] });
    const asked = run(start, press, 0.5).state;
    expect(asked.talk?.part).toBe('ask');
    const without = run(asked, press, 0.1).state;
    expect(without).toMatchObject({ score: 0, helped: [] });
    expect(without.talk).toBeUndefined();

    const again = run({ ...without, bag: { ball: 1 } }, press, 0.5).state;
    const given = run(again, press, 0.5);
    expect(given.events).toEqual(['quest-solved']);
    expect(given.state).toMatchObject({ score: 5, bag: { ball: 0 }, helped: ['jonas'] });
    expect(given.state.talk?.part).toBe('thanks');

    const closed = run(given.state, press, 0.5).state;
    const after = run({ ...closed, bag: { ball: 1 } }, press, 0.5).state;
    expect(after.talk?.part).toBe('after');
    expect(run(after, press, 0.5).state.score).toBe(5);
  });

  it('heilen mit einem Herz als Belohnung', () => {
    const healer: Villager = {
      ...jonas,
      quest: { kind: 'ball', amount: 1, reward: { kind: 'heart' } },
    };
    const { start, run } = setup({ villagers: [healer] });
    const weak = { ...start, bag: { ball: 1 }, player: { ...start.player, health: 1 } };
    const asked = run(weak, press, 0.5).state;
    expect(run(asked, press).state.player.health).toBe(6);
  });
});

describe('Mitbringsel', () => {
  it('kommen beim Berühren einmal in die Tasche', () => {
    const { start, run } = setup({ goods: [{ kind: 'fish', position: { x: 125, y: 50 } }] });
    const { state, events } = run(start, { moveX: 1, moveY: 0 }, 0.5);
    expect(events).toEqual(['goods-collected']);
    expect(state).toMatchObject({ bag: { fish: 1 }, taken: { field: [0] } });
  });
});
