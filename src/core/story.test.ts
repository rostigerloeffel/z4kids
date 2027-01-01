import { describe, expect, it } from 'vitest';
import { createConfig, createPlace, EMPTY_GRID } from './fixtures';
import { findWay, pointAhead } from './guide';
import type { Place } from './place';
import { restoreGame, toSavedGame } from './save';
import { createInitialState, step } from './simulation';
import type { GameState, SimulationConfig, Story } from './state';
import { currentChapter } from './story';

const STORY: Story = {
  intro: ['hello'],
  chapters: [
    { id: 'bow', goal: { by: 'gear', gear: 'bow' }, place: 'field', position: { x: 185, y: 55 }, lines: ['why', 'bow'] },
    { id: 'light', goal: { by: 'switches', place: 'cave', switches: [0] }, place: 'cave', position: { x: 55, y: 25 }, lines: ['light'] },
  ],
  epilogue: ['thanks'],
  quietSeconds: 0.5,
};
const idle = { moveX: 0, moveY: 0 };

function setup(field: Partial<Place> = {}): SimulationConfig {
  const cave = createPlace({ switches: [{ kind: 'crystal', position: { x: 55, y: 25 } }] });
  const door = {
    trigger: { x: 30, y: 10, width: 10, height: 5 },
    direction: 'up',
    target: { place: 'cave', position: { x: 25, y: 85 }, facing: 'up' },
  } as const;
  return { ...createConfig({ field: createPlace({ doors: [door], ...field }), cave }), story: STORY };
}

function wait(state: GameState, config: SimulationConfig, seconds: number): GameState {
  let next = state;
  for (let i = 0; i < Math.round(seconds * 60); i++) next = step(next, idle, config, 1 / 60).state;
  return next;
}

/** Dismisses every text and returns their names. */
function listen(from: GameState, config: SimulationConfig): { state: GameState; lines: string[] } {
  let state = from;
  const lines: string[] = [];
  while (state.talk?.part === 'tale') {
    lines.push(state.talk.lines[0] ?? '');
    state = step(wait(state, config, 0.3), { ...idle, use: 'weapon' }, config, 1 / 60).state;
  }
  return { state, lines };
}

describe('Story', () => {
  it('introduces itself once and then tells what to do', () => {
    const config = setup();
    const start = createInitialState(config);
    expect(wait(start, config, 0.3).talk).toBeUndefined();
    const { state, lines } = listen(wait(start, config, 1), config);
    expect(lines).toEqual(['hello', 'why', 'bow']);
    expect(wait(state, config, 3).talk).toBeUndefined();
  });

  it('goes on as soon as the goal is met', () => {
    const config = setup();
    const { state } = listen(wait(createInitialState(config), config, 1), config);
    const found: GameState = { ...state, gear: { owned: ['sword', 'bow'], weapon: 'sword', item: 'bow' } };
    expect(listen(wait(found, config, 1), config).lines).toEqual(['light']);
    const lit = { ...found, pulled: { cave: [0] } };
    expect(currentChapter(lit, STORY)).toBeUndefined();
    expect(listen(wait(lit, config, 1), config).lines).toEqual(['thanks']);
  });

  it('only repeats the task after loading a game', () => {
    const config = setup();
    const { state } = listen(wait(createInitialState(config), config, 1), config);
    const saved = toSavedGame(state, config);
    expect(saved.told).toBe('bow');
    expect(listen(wait(restoreGame(saved, config), config, 1), config).lines).toEqual(['bow']);
  });

  it('starts with the introduction in a game from before the story', () => {
    const config = setup();
    const old = toSavedGame(createInitialState(config), config);
    const game = restoreGame({ ...old, gear: { owned: ['sword', 'bow'], weapon: 'sword', item: 'bow' } }, config);
    expect(listen(wait(game, config, 1), config).lines).toEqual(['hello', 'light']);
  });

  it('lets the hero wonder alone before the companion introduces itself', () => {
    const wonder = { id: 'noise', goal: { by: 'deed', deed: 'noise' }, place: 'field', position: { x: 185, y: 55 }, lines: ['thunder'], isThought: true } as const;
    const config = { ...setup(), story: { ...STORY, chapters: [wonder, ...STORY.chapters] } };
    const { state, lines } = listen(wait(createInitialState(config), config, 1), config);
    expect(lines).toEqual(['thunder']);
    expect(state.told).toBeUndefined();
    expect(wait(state, config, 3).talk).toBeUndefined();
    // Once more after loading a game
    expect(listen(wait(restoreGame(toSavedGame(state, config), config), config, 1), config).lines).toEqual(['thunder']);
    expect(listen(wait({ ...state, deeds: ['noise'] }, config, 1), config).lines).toEqual(['hello', 'why', 'bow']);
  });

  it('keeps quiet during a fight', () => {
    const config = setup({ monsters: [{ kind: 'slime', position: { x: 100, y: 90 } }] });
    const start = createInitialState(config);
    const monsters = start.monsters.map((monster) => ({ ...monster, chasing: true }));
    expect(wait({ ...start, monsters }, config, 0.7).talk).toBeUndefined();
  });
});

describe('Way', () => {
  const walls = (rows: readonly number[]): Place['solid'] =>
    EMPTY_GRID.map((line, row) => line.map((_, column) => column === 14 && !rows.includes(row)));
  const [bow, light] = STORY.chapters;

  function ahead(config: SimulationConfig, chapter: typeof bow, tiles: number) {
    const state = createInitialState(config);
    return chapter && pointAhead(findWay(chapter, state, config), state, config, tiles);
  }

  it('leads around a wall to the goal', () => {
    const config = setup({ solid: walls([0]) });
    expect(ahead(config, bow, 99)).toEqual({ x: 185, y: 55 });
    expect(ahead(config, bow, 9)).toEqual({ x: 145, y: 5 });
  });

  it('leads through a door', () => {
    expect(ahead(setup(), light, 99)).toEqual({ x: 35, y: 5 });
  });

  it('ends in front of something closed', () => {
    const gates = [{ tiles: [{ x: 145, y: 55 }], opens: { by: 'key' } }] as const;
    expect(ahead(setup({ solid: walls([5]), gates }), bow, 99)).toEqual({ x: 145, y: 55 });
  });

  it('passes by something closed that lies nearer to the goal', () => {
    const gates = [{ tiles: [{ x: 45, y: 55 }], opens: { by: 'key' } }] as const;
    const config = setup({ gates });
    const state = createInitialState(config);
    const way = bow && findWay(bow, state, config);
    const at = { ...state, player: { ...state.player, x: 35, y: 55 } };
    expect(way && pointAhead(way, at, config, 1)?.x).toBe(35);
  });

  it('leads nowhere from an island', () => {
    expect(ahead(setup({ solid: walls([]) }), bow, 99)).toBeUndefined();
  });
});
