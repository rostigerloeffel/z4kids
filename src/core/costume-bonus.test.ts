import { describe, expect, it } from 'vitest';
import { createConfig, createPlace, EMPTY_GRID } from './fixtures';
import type { CostumeKind, Place } from './place';
import { receive } from './puzzle';
import { createInitialState, step, type GameEvent, type GameState, type PlayerCommand } from './simulation';
import { changeCostume, completeCostume, COSTUME_SLOTS, pieceOf } from './wardrobe';

const idle = { moveX: 0, moveY: 0 };
const STEP = 1 / 60;
const own = { hat: undefined };

function setup(place: Partial<Place>, kind?: CostumeKind) {
  const config = createConfig({ field: createPlace(place) });
  const fresh = createInitialState(config);
  const start: GameState = { ...fresh, wardrobe: { owned: [], worn: kind ? { hat: kind, top: kind, trousers: kind } : own } };
  const run = (state: GameState, seconds: number, command: PlayerCommand = idle) => {
    let current = state;
    const events: GameEvent[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      const result = step(current, i === 0 ? command : idle, config, STEP);
      current = result.state;
      events.push(...result.events);
    }
    return { state: current, events, types: events.map(({ type }) => type) };
  };
  return { start, run };
}

/** A wall or water from top to bottom in this column. */
const barrier = (column: number) => EMPTY_GRID.map((line) => line.map((_, index) => index === column));

describe('Complete costume', () => {
  it('needs hat, top and trousers of the same kind', () => {
    expect(completeCostume({ owned: [], worn: { hat: 'pirate', top: 'pirate' } })).toBeUndefined();
    expect(completeCostume({ owned: [], worn: { hat: 'pirate', top: 'pirate', trousers: 'knight' } })).toBeUndefined();
    expect(completeCostume({ owned: [], worn: { hat: 'pirate', top: 'pirate', trousers: 'pirate' } })).toBe('pirate');
  });

  it('is announced once when the last piece is put on', () => {
    const { start } = setup({});
    const owner = COSTUME_SLOTS.reduce((state, slot) => receive(state, { kind: 'costume', piece: pieceOf('ranger', slot) }), start);
    const off = changeCostume(owner, 'ranger-hat');
    expect(off.events.map(({ type }) => type)).toEqual(['costume-changed']);
    expect(changeCostume(off.state, 'ranger-hat').events).toContainEqual({ type: 'costume-completed', at: { x: 100, y: 50 }, kind: 'ranger' });
  });

  it('is announced when the last piece comes out of a chest', () => {
    const { start, run } = setup({ chests: [{ position: { x: 100, y: 45 }, content: { kind: 'costume', piece: 'knight-hat' } }] });
    const { types } = run({ ...start, wardrobe: { owned: [], worn: { top: 'knight', trousers: 'knight' } } }, 0.2);
    expect(types).toEqual(['chest-opened', 'costume-completed']);
  });
});

describe('Pirate', () => {
  const coins = [{ x: 130, y: 50 }];

  it('makes coins roll to the player', () => {
    const plain = setup({ coins });
    expect(plain.run(plain.start, 1).state.score).toBe(0);
    const { start, run } = setup({ coins }, 'pirate');
    const rolling = run(start, 0.1).state;
    // It still belongs to the place, so a saved game does not lose it.
    expect(rolling.coins.field).toHaveLength(1);
    expect(rolling.loot[0]?.x).toBeLessThan(130);
    const { state, types } = run(start, 1);
    expect(state).toMatchObject({ score: 1, coins: { field: [] }, loot: [] });
    expect(types).toEqual(['coin-collected']);
  });

  it('leaves coins behind water to the boomerang', () => {
    const { start, run } = setup({ coins, solid: barrier(11), water: barrier(11), low: barrier(11) }, 'pirate');
    expect(run(start, 1).state).toMatchObject({ score: 0, loot: [] });
  });

  it('fetches hearts as well', () => {
    const { start, run } = setup({}, 'pirate');
    const hurt = { ...start, player: { ...start.player, health: 2 }, loot: [{ id: 0, kind: 'heart', x: 100, y: 80 } as const] };
    expect(run(hurt, 1).state.player.health).toBe(4);
  });
});

describe('Knight', () => {
  const monsters = [{ kind: 'slime', position: { x: 100, y: 42 } } as const];

  it('holds off one hit from behind, then the armor rests', () => {
    const { start, run } = setup({ monsters }, 'knight');
    const { state, types } = run(start, 0.1);
    expect(types).toEqual(['armor-held']);
    expect(state.player.health).toBe(start.player.health);
    expect(state.monsters[0]?.hurt?.isUnharmed).toBe(true);
    expect(state.monsters[0]?.y).toBeLessThan(42);
    const again = { ...state, player: { ...state.player, invulnerable: 0 }, monsters: start.monsters };
    expect(run(again, 0.1).types).toContain('player-hurt');
  });

  it('tells when the armor is ready again, but only the knight', () => {
    const { start, run } = setup({}, 'knight');
    expect(run({ ...start, armorRest: 2 }, 2.1).types).toEqual(['armor-ready']);
    const plain = setup({});
    expect(plain.run({ ...plain.start, armorRest: 2 }, 2.1)).toMatchObject({ types: [], state: { armorRest: 0 } });
  });
});

describe('Ranger', () => {
  // In sight for everybody else, but further away than half of it.
  const monsters = [{ kind: 'log', position: { x: 145, y: 50 } } as const];

  it('does not wake who sleeps', () => {
    const plain = setup({ monsters });
    expect(plain.run(plain.start, 0.1).state.monsters[0]?.mood).toBe('windup');
    const { start, run } = setup({ monsters }, 'ranger');
    expect(run(start, 2).state.monsters[0]?.mood).toBe('sleep');
  });
});

describe('Wizard', () => {
  // The first one is hit, the second one stands beside it, out of the usual reach.
  const monsters = [
    { kind: 'log', position: { x: 100, y: 80 } } as const,
    { kind: 'log', position: { x: 125, y: 80 } } as const,
  ];
  const cast = (kind: CostumeKind | undefined, staff: 'fire' | 'ice' | 'earth', solid = EMPTY_GRID) => {
    const { start, run } = setup({ monsters, solid }, kind);
    return run({ ...start, gear: { owned: ['sword', staff], weapon: 'sword', item: staff } }, 0.4, { ...idle, use: 'item' });
  };

  it('burns everybody around', () => {
    expect(cast(undefined, 'fire').state.monsters).toHaveLength(1);
    const { state, types } = cast('wizard', 'fire');
    expect(state.monsters).toHaveLength(0);
    expect(types).toContain('spell-spread');
  });

  it.each(['ice', 'earth'] as const)('binds everybody around with %s', (staff) => {
    expect(cast(undefined, staff).state.monsters.map(({ bound }) => bound?.by)).toEqual([staff, undefined]);
    expect(cast('wizard', staff).state.monsters.map(({ bound }) => bound?.by)).toEqual([staff, staff]);
  });

  it('does not reach through walls', () => {
    expect(cast('wizard', 'fire', barrier(11)).state.monsters).toHaveLength(1);
  });
});
