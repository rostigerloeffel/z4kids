import { beforeEach, describe, expect, it } from 'vitest';
import { GamepadInput, type Pad } from './GamepadInput';

const LOWER = 0;
const RIGHT = 1;
const START = 9;
const CROSS_LEFT = 14;

function pad(held: readonly number[] = [], axes: readonly number[] = [0, 0], index = 0): Pad {
  return { index, axes, buttons: Array.from({ length: 17 }, (_, button) => ({ pressed: held.includes(button) })) };
}

describe('GamepadInput', () => {
  let pads: (Pad | null)[];
  let input: GamepadInput;
  const show = (...next: (Pad | null)[]) => {
    pads = next;
    input.poll();
  };

  beforeEach(() => {
    pads = [];
    input = new GamepadInput(() => pads);
  });

  it('is only woken by the first press', () => {
    show(pad([LOWER]));
    expect(input.isActive).toBe(true);
    expect(input.takeUse()).toBeUndefined();
  });

  it('reports a held button once', () => {
    show(pad());
    show(pad([LOWER]));
    show(pad([LOWER]));
    expect(input.takeUse()).toBe('weapon');
    show(pad([LOWER]));
    expect(input.takeUse()).toBeUndefined();
  });

  it('keeps a press until it is used up or forgotten', () => {
    show(pad());
    show(pad([START, RIGHT]));
    show(pad());
    expect(input.take('menu')).toBe(true);
    input.forget();
    expect(input.take('back')).toBe(false);
  });

  it('walks with the cross and with the stick', () => {
    show(pad());
    show(pad([CROSS_LEFT]));
    expect(input.readCommand()).toEqual({ moveX: -1, moveY: 0 });
    show(pad([], [0.7, 0.7]));
    expect(input.readCommand()).toEqual({ moveX: 1, moveY: 1 });
  });

  it('ignores a stick that is a little off', () => {
    show(pad());
    show(pad([], [0.15, -0.2]));
    expect(input.readCommand()).toEqual({ moveX: 0, moveY: 0 });
    expect(input.isActive).toBe(false);
  });

  it('ignores a stick that has never rested', () => {
    show(pad([], [-1, -1]));
    show(pad([], [-1, -1]));
    expect(input.readCommand()).toEqual({ moveX: 0, moveY: 0 });
    expect(input.takeStep()).toBeUndefined();
  });

  it('moves the cursor one step per push of the stick', () => {
    show(pad());
    show(pad([], [0.9, 0.2]));
    expect(input.takeStep()).toBe('right');
    show(pad([], [0.2, 0.9]));
    show(pad([], [0.9, 0.2]));
    expect(input.takeStep()).toBeUndefined();
    show(pad());
    show(pad([], [0, -0.9]));
    expect(input.takeStep()).toBe('up');
  });

  it('listens to every gamepad', () => {
    show(null, pad([], [0, 0], 1), pad([], [0, 0], 2));
    show(null, pad([], [0, 0], 1), pad([CROSS_LEFT, LOWER], [0, 0], 2));
    expect(input.readCommand()).toEqual({ moveX: -1, moveY: 0 });
    expect(input.takeUse()).toBe('weapon');
  });

  it('stops walking when the gamepad is gone', () => {
    show(pad());
    show(pad([CROSS_LEFT]));
    show(null);
    expect(input.readCommand()).toEqual({ moveX: 0, moveY: 0 });
    expect(input.isActive).toBe(false);
  });
});
