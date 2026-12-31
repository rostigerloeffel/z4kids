/** Duration of a simulation step in seconds. */
export const STEP_SECONDS = 1 / 60;

/** Longer frames are cut so that no flood of steps follows a stutter. */
export const MAX_FRAME_SECONDS = 0.25;

/** Turns varying frame times into simulation steps of equal length. */
export class FixedStepClock {
  private accumulator = 0;

  /**
   * Runs all due steps.
   * @returns fraction (0 to 1) of the started step, for interpolating the view.
   */
  advance(frameSeconds: number, runStep: (stepSeconds: number) => void): number {
    this.accumulator += Math.min(frameSeconds, MAX_FRAME_SECONDS);
    while (this.accumulator >= STEP_SECONDS) {
      runStep(STEP_SECONDS);
      this.accumulator -= STEP_SECONDS;
    }
    return this.accumulator / STEP_SECONDS;
  }
}
