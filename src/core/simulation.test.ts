import { describe, expect, it } from 'vitest';
import { createInitialState, step, type SimulationConfig } from './simulation';

const free = Array.from({ length: 10 }, () => Array.from({ length: 20 }, () => false));

const config: SimulationConfig = {
  places: {
    field: {
      tileSize: 10,
      solid: free,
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
    },
    house: {
      tileSize: 10,
      solid: free,
      scenes: [{ x: 0, y: 0, width: 200, height: 100 }],
      coins: [{ x: 5, y: 5 }],
      doors: [],
    },
  },
  start: { place: 'field', position: { x: 100, y: 50 }, facing: 'down' },
  playerSize: 10,
  playerSpeed: 60,
  coinReach: 10,
  scrollSeconds: 0.5,
  scrollDistance: 8,
  doorSeconds: 0.3,
};

const down = { moveX: 0, moveY: 1 };
const up = { moveX: 0, moveY: -1 };

describe('step', () => {
  it('bewegt die Figur mit der eingestellten Geschwindigkeit', () => {
    const { state } = step(createInitialState(config), { moveX: 1, moveY: 0 }, config, 0.5);
    expect(state.player).toMatchObject({ x: 130, y: 50 });
  });

  it('bewegt die Figur diagonal nicht schneller', () => {
    const { state } = step(createInitialState(config), { moveX: 1, moveY: 1 }, config, 0.1);
    expect(Math.hypot(state.player.x - 100, state.player.y - 50)).toBeCloseTo(6);
  });

  it('dreht die Figur in Laufrichtung und behält sie im Stand bei', () => {
    const left = step(createInitialState(config), { moveX: -1, moveY: 0 }, config, 0.1).state;
    const idle = step(left, { moveX: 0, moveY: 0 }, config, 0.1).state;

    expect(left.player).toMatchObject({ facing: 'left', moving: true });
    expect(idle.player).toMatchObject({ facing: 'left', moving: false });
  });

  it('wechselt bei diagonaler Bewegung die Blickrichtung nicht unnötig', () => {
    const start = step(createInitialState(config), up, config, 0.1).state;
    const upRight = step(start, { moveX: 1, moveY: -1 }, config, 0.1).state;
    const downRight = step(start, { moveX: 1, moveY: 1 }, config, 0.1).state;

    expect(upRight.player.facing).toBe('up');
    expect(downRight.player.facing).toBe('right');
  });

  it('sammelt eine Münze in Reichweite genau einmal ein', () => {
    const right = { moveX: 1, moveY: 0 };
    const before = step(createInitialState(config), right, config, 0.6);
    const reached = step(before.state, right, config, 0.1);
    const after = step(reached.state, right, config, 0.1);

    expect(before.events).toEqual([]);
    expect(reached.events).toEqual([{ type: 'coin-collected', at: { x: 150, y: 50 } }]);
    expect(reached.state.coins).toMatchObject({ field: [{ x: 20, y: 20 }] });
    expect(after.events).toEqual([]);
  });

  it('rückt an der Grenze in die Nachbarszene und trägt die Figur hinein', () => {
    const crossed = step(createInitialState(config), down, config, 0.2).state;
    expect(crossed).toMatchObject({ scene: 1, transition: { kind: 'scroll', fromScene: 0 } });

    // Eingaben wirken währenddessen nicht.
    const middle = step(crossed, up, config, 0.25).state;
    expect(middle.player).toMatchObject({ x: 100, y: 66, facing: 'down' });

    const done = step(middle, up, config, 0.25).state;
    expect(done.player.y).toBe(70);
    expect(done.transition).toBeUndefined();
  });

  it('benutzt eine Tür nur in ihrer Richtung', () => {
    const atDoor = step(createInitialState(config), up, config, 0.7).state;
    expect(step(atDoor, down, config, 0.01).state.place).toBe('field');

    const { state, events } = step(atDoor, up, config, 0.01);
    expect(events).toEqual([{ type: 'door-used' }]);
    expect(state).toMatchObject({ place: 'house', scene: 0, player: { x: 50, y: 80 } });
  });

  it('merkt sich Eingesammeltes beim Wechsel des Ortes', () => {
    const start = createInitialState(config);
    const taken = { ...start, coins: { ...start.coins, field: [] } };
    const atDoor = step(taken, up, config, 0.7).state;
    expect(step(atDoor, up, config, 0.01).state.coins).toMatchObject({
      field: [],
      house: [{ x: 5, y: 5 }],
    });
  });
});
