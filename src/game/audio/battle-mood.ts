/** Merkt sich, ob der Kampf noch nachklingt. */
export class BattleMood {
  private readonly lingerSeconds: number;
  private remaining = 0;

  constructor(lingerSeconds: number) {
    this.lingerSeconds = lingerSeconds;
  }

  update(isFighting: boolean, seconds: number): boolean {
    this.remaining = isFighting ? this.lingerSeconds : Math.max(0, this.remaining - seconds);
    return this.remaining > 0;
  }

  /** Nach einer Tür oder Ohnmacht ist der Kampf sofort vorbei. */
  reset(): void {
    this.remaining = 0;
  }
}
