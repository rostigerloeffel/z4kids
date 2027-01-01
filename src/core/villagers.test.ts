import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import type { Place, Villager } from './place';
import { createInitialState, step, type GameState, type PlayerCommand } from './simulation';
import { holdTalk } from './villagers';

const idle = { moveX: 0, moveY: 0 };
const press = { ...idle, use: 'weapon' } as const;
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

describe('Villagers', () => {
  it('give time to read the rest of a long text before the talk goes on', () => {
    const { start, run } = setup({ villagers: [{ id: 'ben', position: { x: 100, y: 63 } }] });
    const talking = run(start, press, 2).state;
    expect(talking.talk?.remaining).toBe(0);
    const held = holdTalk(talking, createConfig({}));
    expect(run(held, press).state.talk).toBeDefined();
    expect(run(run(held, idle, 2).state, press).state.talk).toBeUndefined();
    expect(holdTalk(start, createConfig({}))).toBe(start);
  });

  it('talk instead of being hit by the sword', () => {
    const { start, run } = setup({ villagers: [{ id: 'ben', position: { x: 100, y: 63 } }] });
    const { state, events } = run(start, press);
    expect(events).toEqual(['talk-started']);
    expect(state.talk).toMatchObject({ villager: 0, part: 'greet' });
    expect(state.player.action).toBeUndefined();
  });

  it('only listen to someone who stands in front of them and faces them', () => {
    const { start, run } = setup({ villagers: [{ id: 'ben', position: { x: 100, y: 37 } }] });
    expect(run(start, press).events).toEqual(['weapon-swung']);
    expect(run(start, { ...press, moveY: -1 }).events).toEqual(['talk-started']);
  });

  it('make the world wait until the player continues, but not too early', () => {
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

  it('only greet as long as it is too early for their request', () => {
    const early = { ...jonas, quest: { kind: 'ball', amount: 1, reward: { kind: 'coins', amount: 5 }, since: { by: 'deed', deed: 'witch' } } } as const;
    const { start, run } = setup({ villagers: [early] });
    expect(run(start, press).state.talk?.part).toBe('greet');
    expect(run({ ...start, deeds: ['witch'] }, press).state.talk?.part).toBe('ask');
  });

  it('keep asking while something is missing and then give a reward exactly once', () => {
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

  it('heal when the reward is a heart', () => {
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

describe('Goods', () => {
  it('go into the bag once when touched', () => {
    const { start, run } = setup({ goods: [{ kind: 'fish', position: { x: 125, y: 50 } }] });
    const { state, events } = run(start, { moveX: 1, moveY: 0 }, 0.5);
    expect(events).toEqual(['goods-collected']);
    expect(state).toMatchObject({ bag: { fish: 1 }, taken: { field: [0] } });
  });
});

describe('Roaming villagers', () => {
  const ben: Villager = { id: 'ben', position: { x: 35, y: 45 }, roams: true };
  const other: Villager = { id: 'eva', position: { x: 55, y: 45 }, roams: true };

  it('walk around but stay near their home and apart from each other', () => {
    const { start, run } = setup({ villagers: [ben, other] });
    const visited = new Set<string>();
    let state = start;
    for (let i = 0; i < 300; i++) {
      state = run(state, idle, 0.2).state;
      const [a, b] = state.villagers;
      if (!a || !b) throw new Error('villager missing');
      visited.add(`${String(Math.floor(a.x / 10))},${String(Math.floor(a.y / 10))}`);
      expect(Math.max(Math.abs(a.x - 35), Math.abs(a.y - 45))).toBeLessThanOrEqual(20.01);
      expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThan(7);
    }
    expect(visited.size).toBeGreaterThan(4);
  });

  it('stop and look when the player is near, and block the way', () => {
    const { start, run } = setup({ villagers: [{ ...ben, position: { x: 115, y: 55 } }] });
    const { state } = run(start, idle, 5);
    expect(state.villagers[0]).toMatchObject({ x: 115, y: 55, facing: 'left' });
    expect(run(start, { moveX: 1, moveY: 0 }, 2).state.player.x).toBeLessThanOrEqual(105);
  });

  it('finish their step after a talk that turned them around', () => {
    const { start, run } = setup({ villagers: [ben] });
    const target = { x: 115, y: 65 };
    const walking = { ...start, villagers: [{ x: 108, y: 65, facing: 'right', target, remaining: 0 } as const] };
    const talking = run({ ...walking, player: { ...start.player, x: 108, y: 50 } }, press, 0.5).state;
    expect(talking.villagers[0]).toMatchObject({ x: 108, facing: 'up' });
    const after = run(talking, press, 1).state;
    expect(after.talk).toBeUndefined();
    expect(after.villagers[0]).toMatchObject(target);
  });

  it('never stop on something to pick up', () => {
    const [coin, fish] = [{ x: 45, y: 45 }, { x: 35, y: 35 }];
    const { start, run } = setup({ villagers: [ben], coins: [coin], goods: [{ kind: 'fish', position: fish }] });
    let state = start;
    for (let i = 0; i < 300; i++) {
      state = run(state, idle, 0.2).state;
      expect(state.villagers[0]?.target).not.toEqual(coin);
      expect(state.villagers[0]?.target).not.toEqual(fish);
    }
  });

  it('stand still without `roams`', () => {
    const { start, run } = setup({ villagers: [{ ...ben, roams: false }] });
    expect(run(start, idle, 10).state.villagers).toEqual(start.villagers);
  });

  it('turn back to their work after a talk, but only once the player has left', () => {
    const { start, run } = setup({ villagers: [{ ...ben, facing: 'down', roams: false }] });
    const turned = { ...start, villagers: [{ x: 35, y: 45, facing: 'up', remaining: 1 } as const] };
    const near = { ...turned, player: { ...turned.player, x: 35, y: 30 } };
    expect(run(near, idle, 2).state.villagers[0]?.facing).toBe('up');
    expect(run(turned, idle, 0.1).state.villagers[0]?.facing).toBe('down');
  });

  it('are found where they are, not where they live', () => {
    const { start, run } = setup({ villagers: [ben] });
    const moved = { ...start, villagers: [{ x: 100, y: 63, facing: 'up', remaining: 1 } as const] };
    expect(run(moved, press).events).toEqual(['talk-started']);
  });
});
