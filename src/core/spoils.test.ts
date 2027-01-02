import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import type { Spot } from './place';
import { hasProgressed, restoreGame, toSavedGame } from './save';
import { createInitialState, step, type GameState } from './simulation';

const START = { x: 45, y: 45 };
const exit: Spot = { place: 'outside', position: { x: 105, y: 55 }, facing: 'down' };
const den = createPlace({
  monsters: [{ kind: 'golem', position: { x: 150, y: 20 }, deed: 'golem', spoils: { heart: { x: 75, y: 45 }, portal: { x: 115, y: 45 }, exit } }],
});
const config = createConfig({ den, outside: createPlace() }, START);
const inside = { ...config, start: { ...config.start, place: 'den' } };
const beaten: GameState = { ...createInitialState(inside), deeds: ['golem'], monsters: [] };

function walk(state: GameState, steps: number): { state: GameState; events: string[] } {
  const events: string[] = [];
  let next = state;
  for (let i = 0; i < steps; i++) {
    const result = step(next, { moveX: 1, moveY: 0 }, inside, 1 / 60);
    next = result.state;
    events.push(...result.events.map(({ type }) => type));
  }
  return { state: next, events };
}

describe('What a boss leaves behind', () => {
  it('is nothing as long as the boss is undefeated', () => {
    const { state, events } = walk({ ...beaten, deeds: [] }, 120);
    expect(state).toMatchObject({ place: 'den', trophies: [], player: { maxHealth: 6 } });
    expect(events).not.toContain('trophy-collected');
  });

  it('is one more heart that heals, without making those in the shop dearer', () => {
    const hurt = { ...beaten, player: { ...beaten.player, health: 1, x: 70 } };
    const { state, events } = walk(hurt, 1);
    expect(events).toEqual(['trophy-collected', 'portal-opened']);
    expect(state).toMatchObject({ trophies: ['golem'], containers: 0, player: { maxHealth: 8, health: 8 } });
    expect(hasProgressed(hurt, state)).toBe(true);
    expect(walk(state, 1).events).toEqual([]);
  });

  it('is a portal to the entrance, but only after the heart is taken', () => {
    const early = walk({ ...beaten, player: { ...beaten.player, x: 115 } }, 1);
    expect(early.state.place).toBe('den');
    const { state, events } = walk(beaten, 240);
    expect(events).toContain('portal-used');
    expect(state).toMatchObject({ place: 'outside', entry: exit, trophies: ['golem'], player: { maxHealth: 8 } });
  });

  it('still lies there after a break', () => {
    const game = restoreGame(toSavedGame(beaten, inside), inside);
    expect(game).toMatchObject({ trophies: [], player: { maxHealth: 6 } });
    const { state } = walk({ ...beaten, player: { ...beaten.player, x: 70 } }, 1);
    expect(restoreGame(toSavedGame(state, inside), inside)).toMatchObject({ trophies: ['golem'], player: { maxHealth: 8, health: 8 } });
  });

  it('is handed over to whoever won before there were hearts for it', () => {
    const { trophies, ...old } = toSavedGame(beaten, inside);
    expect(trophies).toEqual([]);
    expect(restoreGame(old, inside)).toMatchObject({ trophies: ['golem'], containers: 0, player: { maxHealth: 8, health: 8 } });
  });
});
