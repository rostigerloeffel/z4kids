import { describe, expect, it } from 'vitest';
import { FixedStepClock, MAX_FRAME_SECONDS, STEP_SECONDS } from './fixed-step';

function countSteps(clock: FixedStepClock, frameSeconds: number): number {
  let steps = 0;
  clock.advance(frameSeconds, () => {
    steps += 1;
  });
  return steps;
}

describe('FixedStepClock', () => {
  it('collects short frames until a whole step is due', () => {
    const clock = new FixedStepClock();
    expect(countSteps(clock, STEP_SECONDS * 0.6)).toBe(0);
    expect(countSteps(clock, STEP_SECONDS * 0.6)).toBe(1);
  });

  it('limits the steps after a long stutter', () => {
    const steps = countSteps(new FixedStepClock(), 60);
    expect(steps).toBeLessThanOrEqual(MAX_FRAME_SECONDS / STEP_SECONDS);
  });
});
