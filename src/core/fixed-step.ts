/** Dauer eines Simulationsschritts in Sekunden. */
export const STEP_SECONDS = 1 / 60;

/** Längere Frames werden gekürzt, damit nach einem Ruckler keine Flut von Schritten folgt. */
export const MAX_FRAME_SECONDS = 0.25;

/** Übersetzt schwankende Frame-Zeiten in gleich lange Simulationsschritte. */
export class FixedStepClock {
  private accumulator = 0;

  /**
   * Führt alle fälligen Schritte aus.
   * @returns Anteil (0 bis 1) des angefangenen Schritts, zum Interpolieren der Darstellung.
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
