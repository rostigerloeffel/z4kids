import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import type { Place, Villager } from './place';
import { restoreGame, toSavedGame } from './save';
import { createInitialState, step } from './simulation';
import type { GameEvent, GameState, PlayerCommand, SimulationConfig, Story } from './state';

const idle: PlayerCommand = { moveX: 0, moveY: 0 };
const deed = (name: string) => ({ by: 'deed', deed: name }) as const;

const statue: Villager = {
  id: 'knight',
  position: { x: 105, y: 65 },
  roams: true,
  stone: { until: deed('knight') },
  encounters: [{ deed: 'knight', needs: [{ by: 'goods', kind: 'springdrop' }] }],
};

function setup(field: Partial<Place>, story?: Story): { config: SimulationConfig; start: GameState } {
  const config = { ...createConfig({ field: createPlace(field) }), ...(story && { story }) };
  return { config, start: createInitialState(config) };
}

function run(from: GameState, command: PlayerCommand, config: SimulationConfig, seconds: number) {
  let state = from;
  const events: GameEvent[] = [];
  for (let i = 0; i < Math.round(seconds * 60); i++) {
    const result = step(state, command, config, 1 / 60);
    state = result.state;
    events.push(...result.events);
  }
  return { state, events };
}

describe('Somebody made of stone', () => {
  it('neither walks nor turns nor says a word', () => {
    const { start, config } = setup({ villagers: [statue] });
    const { state } = run(start, idle, config, 5);
    expect(state.villagers[0]).toEqual(start.villagers[0]);
    const talking = step(state, { ...idle, use: 'weapon' }, config, 1 / 60).state;
    expect(talking.talk).toMatchObject({ part: 'stone' });
    expect(talking.deeds).toEqual([]);
  });

  it('wakes up once the player brings what helps', () => {
    const { start, config } = setup({ villagers: [statue] });
    const { state, events } = step({ ...start, bag: { springdrop: 1 } }, { ...idle, use: 'weapon' }, config, 1 / 60);
    expect(state).toMatchObject({ deeds: ['knight'], talk: { part: 'deed', deed: 'knight' }, bag: { springdrop: 1 } });
    expect(events).toContainEqual(expect.objectContaining({ type: 'deed-done', how: 'wake' }));
    const after = run(state, { ...idle, use: 'weapon' }, config, 0.3).state;
    expect(after.talk?.part).not.toBe('deed');
  });

  it('tells a longer story page by page', () => {
    const encounters = [{ deed: 'knight', needs: [], pages: 2 }];
    const { start, config } = setup({ villagers: [{ ...statue, encounters }] });
    const press = { ...idle, use: 'weapon' } as const;
    const first = step(start, press, config, 1 / 60).state;
    expect(step(first, press, config, 1 / 60).state.talk).not.toHaveProperty('page');
    const turned = step(run(first, idle, config, 0.3).state, press, config, 1 / 60);
    expect(turned.state.talk).toMatchObject({ part: 'deed', deed: 'knight', page: 1 });
    expect(turned.events).toEqual([{ type: 'talk-started', part: 'deed' }]);
    const closed = step(run(turned.state, idle, config, 0.3).state, press, config, 1 / 60).state;
    expect(closed.talk).toBeUndefined();
    expect(closed.deeds).toEqual(['knight']);
  });

  it('only turns to stone when it is time', () => {
    const late = { ...statue, stone: { since: deed('curse'), until: deed('witch') } };
    const { start, config } = setup({ villagers: [late] });
    const talk = (state: GameState) => step(state, { ...idle, use: 'weapon' }, config, 1 / 60).state.talk?.part;
    expect(talk(start)).toBe('greet');
    expect(talk({ ...start, deeds: ['curse'] })).toBe('stone');
    expect(talk({ ...start, deeds: ['curse', 'witch'] })).toBe('greet');
  });
});

describe('Somebody who comes and goes', () => {
  const guest: Villager = { id: 'guest', position: { x: 105, y: 65 }, stays: { from: deed('peace') } };

  it('is only in the way while being there', () => {
    const { start, config } = setup({ villagers: [guest] });
    expect(run(start, { moveX: 0, moveY: 1 }, config, 1).state.player.y).toBeGreaterThan(80);
    const met = run({ ...start, deeds: ['peace'] }, { moveX: 0, moveY: 1 }, config, 1).state;
    expect(met.player.y).toBe(55);
  });

  it('never locks in whoever stands where it turns up', () => {
    const { start, config } = setup({ villagers: [guest] });
    const inside = { ...start, deeds: ['peace'], player: { ...start.player, ...guest.position } };
    const left = run(inside, { moveX: 0, moveY: -1 }, config, 1).state;
    expect(left.player.y).toBeLessThan(40);
    expect(run(left, { moveX: 0, moveY: 1 }, config, 1).state.player.y).toBe(55);
  });
});

describe('Gate of the story', () => {
  const gate = { tiles: [{ x: 105, y: 65 }], opens: { by: 'deed', deed: 'axe', until: 'flood' } } as const;

  it('opens and closes with what has happened', () => {
    const { start, config } = setup({ gates: [gate] });
    const walk = (deeds: readonly string[]) => run({ ...start, deeds }, { moveX: 0, moveY: 1 }, config, 0.5).state.player.y;
    expect(walk([])).toBe(55);
    expect(walk(['axe'])).toBeGreaterThan(70);
    expect(walk(['axe', 'flood'])).toBe(55);
  });
});

describe('Monster with a deed', () => {
  const monsters = [{ kind: 'treant', position: { x: 105, y: 68 }, deed: 'treant' }] as const;

  it('stays away forever after its defeat, also in a saved game', () => {
    const { start, config } = setup({ monsters });
    const weak = { ...start, monsters: start.monsters.map((monster) => ({ ...monster, health: 1 })) };
    const facing = { ...weak, player: { ...weak.player, facing: 'down' as const } };
    const { state, events } = run(facing, { ...idle, use: 'weapon' }, config, 0.1);
    expect(state.deeds).toEqual(['treant']);
    expect(events).toContainEqual(expect.objectContaining({ type: 'deed-done', how: 'victory' }));
    expect(restoreGame(toSavedGame(state, config), config).monsters).toEqual([]);
  });

  it('feels an arrow more than a sword', () => {
    const { start, config } = setup({ monsters });
    const armed = { ...start, gear: { owned: ['sword', 'bow'], weapon: 'sword', item: 'bow' } as const };
    const { state } = run(step(armed, { ...idle, use: 'item' }, config, 1 / 60).state, idle, config, 0.1);
    expect(state.monsters[0]?.health).toBe(2);
  });
});

describe('Witch', () => {
  const monsters = [{ kind: 'witch', position: { x: 105, y: 68 }, deed: 'witch' }] as const;

  it('only feels her own spell', () => {
    const { start, config } = setup({ monsters });
    const { state, events } = run(start, { ...idle, use: 'weapon' }, config, 0.1);
    expect(state.monsters[0]?.health).toBe(2);
    expect(events).toContainEqual(expect.objectContaining({ type: 'blow-blocked' }));
    const mirrored = { ...start, gear: { owned: ['sword', 'mirror'], weapon: 'sword', shield: 'mirror' } as const };
    const shot = { id: 1, from: 'witch' as const, x: 105, y: 55, heading: { x: 0, y: 1 }, isHot: false, range: 50, isReturned: true };
    expect(run({ ...mirrored, shots: [shot] }, idle, config, 0.1).state.monsters[0]?.health).toBe(1);
  });
});

describe('Visit', () => {
  it('happens once the player gets there and everything before is done', () => {
    const area = { x: 90, y: 60, width: 40, height: 40 };
    const story: Story = {
      intro: [], chapters: [], epilogue: [], quietSeconds: 99,
      visits: [{ deed: 'curse', place: 'field', area, needs: [deed('hide')], isCurse: true }],
    };
    const { start, config } = setup({}, story);
    const down = { moveX: 0, moveY: 1 };
    expect(run(start, down, config, 0.5).state.deeds).toEqual([]);
    const { state, events } = run({ ...start, deeds: ['hide'], quiet: 50 }, down, config, 0.5);
    expect(state.deeds).toEqual(['hide', 'curse']);
    // Nobody talks right into it.
    expect(state.quiet).toBeLessThan(0.5);
    expect(events.filter(({ type }) => type === 'deed-done')).toHaveLength(1);
  });
});
