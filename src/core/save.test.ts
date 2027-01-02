import { describe, expect, it } from 'vitest';
import { createConfig, createPlace, EMPTY_GRID, WITH_BOW } from './fixtures';
import type { Chest, Place } from './place';
import { hasProgressed, restoreGame, toSavedGame } from './save';
import { createInitialState, step, type GameState } from './simulation';

const START = { x: 45, y: 45 };
const key: Chest = { position: { x: 45, y: 25 }, content: { kind: 'key' } };
const door: Partial<Place> = {
  chests: [key],
  gates: [{ tiles: [{ x: 95, y: 45 }], opens: { by: 'key' } }],
};

const configOf = (place: Partial<Place>) => createConfig({ field: createPlace(place) }, START);

describe('Saved game', () => {
  it('brings back everything that outlasts a door', () => {
    const config = configOf({
      ...door,
      coins: [{ x: 15, y: 15 }, { x: 25, y: 15 }],
      switches: [{ kind: 'lever', position: { x: 65, y: 15 } }],
      goods: [{ kind: 'apple', position: { x: 75, y: 15 } }],
    });
    const played: GameState = {
      ...createInitialState(config),
      score: 7,
      gear: WITH_BOW,
      wardrobe: { owned: ['pirate-hat', 'wizard-top'], worn: { top: 'wizard' } },
      containers: 2,
      trophies: ['golem'],
      player: { ...createInitialState(config).player, maxHealth: 12, health: 12 },
      bag: { apple: 1 },
      helped: ['emil'],
      catches: ['carp', 'pike'],
      basket: { carp: 2 },
      charted: { field: ['.##', '', '###'] },
      kills: { slime: 12, bat: 1 },
      coins: { field: [{ x: 25, y: 15 }] },
      keys: { field: 1 },
      opened: { field: [0] },
      pulled: { field: [0] },
      taken: { field: [0] },
      cleared: { field: [] },
      unlocked: { field: [] },
    };
    const saved = JSON.parse(JSON.stringify(toSavedGame(played, config))) as ReturnType<typeof toSavedGame>;
    expect(restoreGame(saved, config)).toEqual(played);
  });

  it('starts with the usual hearts in a game from before the containers', () => {
    const config = configOf({});
    const old = { ...toSavedGame(createInitialState(config), config), containers: undefined };
    expect(restoreGame(JSON.parse(JSON.stringify(old)) as typeof old, config)).toMatchObject({ containers: 0, player: { maxHealth: 6, health: 6 } });
  });

  it('hands over costumes to whoever played before they existed', () => {
    const config = configOf({
      chests: [{ position: { x: 45, y: 25 }, content: { kind: 'costume', piece: 'knight-top' } }],
      villagers: [
        {
          id: 'jonas',
          position: { x: 105, y: 45 },
          quest: { kind: 'ball', amount: 1, reward: { kind: 'costume', piece: 'pirate-hat' } },
        },
      ],
    });
    const played = { ...createInitialState(config), opened: { field: [0] }, helped: ['jonas'] };
    const old = { ...toSavedGame(played, config), wardrobe: undefined };
    const game = restoreGame(old, config);
    expect(game.wardrobe).toEqual({ owned: ['pirate-hat'], worn: {} });
    expect(game.opened).toEqual({ field: [] });
    // Whoever owns the piece has emptied the chest.
    const kept = { ...played, wardrobe: { owned: ['knight-top', 'pirate-hat'], worn: {} } as const };
    expect(restoreGame(toSavedGame(kept, config), config)).toMatchObject({ opened: { field: [0] }, wardrobe: kept.wardrobe });
  });

  it('loads a game from before the rod with an empty collection', () => {
    const config = configOf({});
    const { catches, basket, ...old } = toSavedGame({ ...createInitialState(config), score: 4, catches: ['carp'], basket: { carp: 1 } }, config);
    expect([catches, basket]).toEqual([['carp'], { carp: 1 }]);
    expect(restoreGame(old, config)).toMatchObject({ score: 4, catches: [], basket: {} });
  });

  it('is due after every catch, also of a known species', () => {
    const state = { ...createInitialState(configOf({})), catches: ['carp'], basket: { carp: 1 } };
    expect(hasProgressed(state, { ...state, basket: { carp: 2 } })).toBe(true);
    expect(hasProgressed(state, { ...state, catches: ['carp', 'pike'] })).toBe(true);
  });

  it('still opens the key door after a break', () => {
    const config = configOf(door);
    const found = { ...createInitialState(config), opened: { field: [0] }, keys: { field: 1 } };
    let state = restoreGame(toSavedGame(found, config), config);
    for (let i = 0; i < 60; i++) state = step(state, { moveX: 1, moveY: 0 }, config, 1 / 60).state;
    expect(state).toMatchObject({ unlocked: { field: [0] }, keys: { field: 0 } });
    expect(restoreGame(toSavedGame(state, config), config).keys).toEqual({ field: 0 });
  });

  it('finds the same chest in a world with more of them', () => {
    const before = configOf(door);
    const saved = toSavedGame({ ...createInitialState(before), opened: { field: [0] } }, before);
    const after = configOf({ ...door, chests: [{ position: { x: 15, y: 25 }, content: { kind: 'heart' } }, key] });
    expect(restoreGame(saved, after).opened).toEqual({ field: [1] });
  });

  it('starts at the beginning if the saved spot is blocked or gone', () => {
    const config = configOf({ solid: EMPTY_GRID.map((line, row) => line.map(() => row === 7)) });
    const saved = toSavedGame(createInitialState(config), config);
    for (const spot of [
      { place: 'field', position: { x: 45, y: 75 }, facing: 'up' },
      { place: 'gone', position: START, facing: 'up' },
    ] as const) {
      expect(restoreGame({ ...saved, spot, score: 3 }, config)).toMatchObject({ place: 'field', player: START, score: 3 });
    }
  });

  it('goes on in front of the cave if its rooms have moved', () => {
    const outside = { place: 'field', position: { x: 15, y: 75 }, facing: 'down' } as const;
    const cave = createPlace({
      doors: [
        { trigger: { x: 40, y: 20, width: 20, height: 10 }, direction: 'up', target: { place: 'cave', position: START, facing: 'down' }, stairs: 'down' },
        { trigger: { x: 40, y: 90, width: 20, height: 10 }, direction: 'down', target: outside },
      ],
    });
    const config = createConfig({ field: createPlace({}), cave }, START);
    const saved = toSavedGame({ ...createInitialState(config), place: 'cave', entry: { place: 'cave', position: { x: 105, y: 55 }, facing: 'up' } }, config);
    expect(restoreGame(saved, config)).toMatchObject({ place: 'cave', player: { x: 105, y: 55 } });
    expect(restoreGame({ ...saved, world: 0 }, config)).toMatchObject({ place: 'field', player: outside.position });
  });

  it('goes on where the stairs of a cellar come out if one only falls into it', () => {
    const outside = { place: 'field', position: { x: 15, y: 75 }, facing: 'down' } as const;
    const cellar = createPlace({
      doors: [{ trigger: { x: 40, y: 20, width: 20, height: 10 }, direction: 'up', target: outside }],
    });
    const config = createConfig({ field: createPlace({}), cellar, castle: createPlace({}) }, START);
    const late = { ...config, start: { ...config.start, place: 'castle' } };
    const saved = toSavedGame({ ...createInitialState(late), place: 'cellar', entry: { place: 'cellar', position: START, facing: 'up' } }, late);
    expect(restoreGame({ ...saved, world: 0 }, late)).toMatchObject({ place: 'field', player: outside.position });
  });

  it('pushes away what blocks the entrance since the last visit', () => {
    const boulder = { kind: 'boulder', tiles: [START], opens: [START] } as const;
    const solid = EMPTY_GRID.map((line, row) => line.map((_, column) => row === 4 && column === 4));
    const config = configOf({ solid, obstacles: [boulder] });
    const saved = toSavedGame({ ...createInitialState(config), cleared: {} }, config);
    expect(saved.places).toEqual({});
    expect(restoreGame({ ...saved, world: 0 }, config)).toMatchObject({ player: START, cleared: { field: [0] } });
  });

  it('is only due when something lasting has changed', () => {
    // One sees all of it at once, so after the first look around the map does not grow.
    const config = { ...configOf({ coins: [{ x: 75, y: 45 }] }), sight: { width: 200, height: 100 } };
    const start = step(createInitialState(config), { moveX: 0, moveY: 0 }, config, 1 / 60).state;
    const walk = (state: GameState, steps: number): GameState =>
      Array.from({ length: steps }).reduce<GameState>((now) => step(now, { moveX: 1, moveY: 0 }, config, 1 / 60).state, state);
    expect(hasProgressed(start, walk(start, 5))).toBe(false);
    expect(hasProgressed(start, walk(start, 60))).toBe(true);
  });
});
