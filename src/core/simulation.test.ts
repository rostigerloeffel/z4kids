import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from './fixtures';
import { createInitialState, step } from './simulation';

const config = createConfig({
  field: createPlace({
    scenes: [
      { x: 0, y: 0, width: 200, height: 60 },
      { x: 0, y: 60, width: 200, height: 40 },
    ],
    coins: [
      { x: 150, y: 50 },
      { x: 20, y: 20 },
    ],
    doors: [
      {
        trigger: { x: 90, y: 0, width: 20, height: 10 },
        direction: 'up',
        target: { place: 'house', position: { x: 50, y: 80 }, facing: 'up' },
      },
    ],
  }),
  house: createPlace({ coins: [{ x: 5, y: 5 }] }),
});

const down = { moveX: 0, moveY: 1 };
const up = { moveX: 0, moveY: -1 };

describe('step', () => {
  it('moves the player at the configured speed', () => {
    const { state } = step(createInitialState(config), { moveX: 1, moveY: 0 }, config, 0.5);
    expect(state.player).toMatchObject({ x: 130, y: 50 });
  });

  it('does not move the player faster diagonally', () => {
    const { state } = step(createInitialState(config), { moveX: 1, moveY: 1 }, config, 0.1);
    expect(Math.hypot(state.player.x - 100, state.player.y - 50)).toBeCloseTo(6);
  });

  it('turns the player in the walking direction and keeps it when standing', () => {
    const left = step(createInitialState(config), { moveX: -1, moveY: 0 }, config, 0.1).state;
    const idle = step(left, { moveX: 0, moveY: 0 }, config, 0.1).state;

    expect(left.player).toMatchObject({ facing: 'left', moving: true });
    expect(idle.player).toMatchObject({ facing: 'left', moving: false });
  });

  it('does not change the facing needlessly on diagonal movement', () => {
    const start = step(createInitialState(config), up, config, 0.1).state;
    const upRight = step(start, { moveX: 1, moveY: -1 }, config, 0.1).state;
    const downRight = step(start, { moveX: 1, moveY: 1 }, config, 0.1).state;

    expect(upRight.player.facing).toBe('up');
    expect(downRight.player.facing).toBe('right');
  });

  it('collects a coin within reach exactly once', () => {
    const right = { moveX: 1, moveY: 0 };
    const before = step(createInitialState(config), right, config, 0.6);
    const reached = step(before.state, right, config, 0.1);
    const after = step(reached.state, right, config, 0.1);

    expect(before.events).toEqual([]);
    expect(reached.events).toEqual([{ type: 'coin-collected', at: { x: 150, y: 50 } }]);
    expect(reached.state.coins).toMatchObject({ field: [{ x: 20, y: 20 }] });
    expect(after.events).toEqual([]);
    expect(after.state.score).toBe(1);
  });

  it('moves on to the neighbouring scene at the border and carries the player inside', () => {
    const crossed = step(createInitialState(config), down, config, 0.2).state;
    expect(crossed).toMatchObject({ scene: 1, transition: { kind: 'scroll', fromScene: 0 } });

    // Input has no effect meanwhile.
    const middle = step(crossed, up, config, 0.25).state;
    expect(middle.player).toMatchObject({ x: 100, y: 66, facing: 'down' });

    const done = step(middle, up, config, 0.25).state;
    expect(done.player.y).toBe(70);
    expect(done.transition).toBeUndefined();
  });

  it('uses a door only in its direction', () => {
    const atDoor = step(createInitialState(config), up, config, 0.7).state;
    expect(step(atDoor, down, config, 0.01).state.place).toBe('field');

    const { state, events } = step(atDoor, up, config, 0.01);
    expect(events).toEqual([{ type: 'door-used' }]);
    expect(state).toMatchObject({ place: 'house', scene: 0, player: { x: 50, y: 80 } });
  });

  it('remembers collected things when the place changes', () => {
    const start = createInitialState(config);
    const taken = { ...start, coins: { ...start.coins, field: [] } };
    const atDoor = step(taken, up, config, 0.7).state;
    expect(step(atDoor, up, config, 0.01).state.coins).toMatchObject({
      field: [],
      house: [{ x: 5, y: 5 }],
    });
  });

  it('takes the stairs to another storey, where the place is still the same', () => {
    const storeys = createConfig({
      field: createPlace({
        scenes: [{ x: 0, y: 0, width: 100, height: 100 }, { x: 100, y: 0, width: 100, height: 100 }],
        doors: [
          {
            trigger: { x: 40, y: 20, width: 20, height: 10 },
            direction: 'up',
            target: { place: 'field', position: { x: 150, y: 35 }, facing: 'down' },
            stairs: 'down',
          },
        ],
      }),
    }, { x: 50, y: 32 });
    const before = { ...createInitialState(storeys), lit: [0] };
    const { state, events } = step(before, up, storeys, 0.05);
    const arrived = events.length > 0 ? { state, events } : step(state, up, storeys, 0.05);
    expect(arrived.events).toEqual([{ type: 'stairs-used', to: 'down' }]);
    expect(arrived.state).toMatchObject({ place: 'field', scene: 1, player: { x: 150, y: 35, facing: 'down' }, lit: [0] });
  });
});
