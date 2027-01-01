import { describe, expect, it } from 'vitest';
import { BALANCING } from '../../content/balancing';
import { MAPS, PLACES, spotInScene, START, storeysOf } from '../../content/world';
import { TILE_SIZE } from '../../content/world/assemble';
import { createInitialState, step, type GameState } from '../../core/simulation';
import { heroOn, marksOn, pagesOf } from './chart-pages';

/** Has just arrived in the middle of this scene and looked around. */
function arriveIn(scene: string): GameState {
  const config = { ...BALANCING, places: PLACES, start: spotInScene(scene) ?? START };
  return step(createInitialState(config), { moveX: 0, moveY: 0 }, config, 1 / 60).state;
}
const pages = (state: GameState) => pagesOf(state, PLACES, MAPS);
const names = (state: GameState): string[] => pages(state).map(({ place }) => place);
/** As if the player had been everywhere there. */
const explored = (state: GameState, place: string): GameState => ({
  ...state,
  charted: { ...state.charted, [place]: Array.from({ length: 60 }, () => '#'.repeat(60)) },
});
const allOf = (place: string) => ({ column: 0, row: 0, columns: MAPS[place]?.columns ?? 0, rows: MAPS[place]?.rows ?? 0 });

describe('Pages of the map', () => {
  it('begin with the land around the player', () => {
    expect(names(arriveIn('village'))).toEqual(['overworld']);
  });

  it('grow with every land that has been visited', () => {
    expect(names(explored(arriveIn('village'), 'snow'))).toEqual(['overworld', 'snow']);
  });

  it('put the dungeon in front of the land where it lies', () => {
    expect(names(arriveIn('mine'))).toEqual(['mine', 'overworld']);
  });

  it('show the land from inside a house, and its door as the spot of the player', () => {
    const state = arriveIn('shop');
    expect(names(state)).toEqual(['overworld']);
    const hero = heroOn(state, 'overworld', PLACES);
    const door = PLACES.shop?.doors[0]?.target.position;
    expect(door).toBeDefined();
    expect(hero).toEqual({ x: (door?.x ?? 0) / TILE_SIZE, y: (door?.y ?? 0) / TILE_SIZE });
  });

  it('show only floors where the player has been', () => {
    const state = arriveIn('castle-hall');
    expect(pages(state)[0]?.storeys.map(({ storey }) => storey)).toEqual([0]);
    expect(pages(explored(state, 'castle'))[0]?.storeys.map(({ storey }) => storey)).toEqual([-1, 0, 1]);
  });
});

describe('Floors', () => {
  it.each(Object.keys(MAPS))('%s: every room lies on exactly one', (id) => {
    for (const { area } of MAPS[id]?.scenes ?? []) {
      const floors = storeysOf(id).filter(
        ({ area: floor }) => area.column >= floor.column && area.column + area.columns <= floor.column + floor.columns,
      );
      expect(floors).toHaveLength(1);
    }
  });
});

describe('Marks on the map', () => {
  const marks = (state: GameState, place: string) => marksOn(state, place, allOf(place), PLACES, MAPS);

  it('are only there where the player has been', () => {
    const state = arriveIn('mine');
    expect(marks({ ...state, charted: {} }, 'mine')).toEqual([]);
    expect(marks(explored(state, 'mine'), 'mine').filter(({ kind }) => kind === 'chest')).toHaveLength(PLACES.mine?.chests.length ?? 0);
  });

  it('vanish with the opened chest and the opened door', () => {
    const state = explored(arriveIn('mine'), 'mine');
    const count = (kind: string, from: GameState): number => marks(from, 'mine').filter((mark) => mark.kind === kind).length;
    const door = PLACES.mine?.gates.findIndex(({ opens }) => opens.by === 'key') ?? -1;
    expect(door).toBeGreaterThanOrEqual(0);
    expect(count('chest', { ...state, opened: { mine: [0] } })).toBe(count('chest', state) - 1);
    expect(count('lock', { ...state, unlocked: { mine: [door] } })).toBe(count('lock', state) - 1);
  });

  it('show the ways underground, but no houses', () => {
    const state = explored(arriveIn('village'), 'overworld');
    const ways = PLACES.overworld?.doors.filter(({ target }) => MAPS[target.place]?.sheet !== 'interior') ?? [];
    expect(marks(state, 'overworld').filter(({ kind }) => kind === 'entrance')).toHaveLength(ways.length);
  });
});
