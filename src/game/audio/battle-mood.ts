/** Remembers whether combat still lingers. */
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

  /** After a door or fainting, combat is over at once. */
  reset(): void {
    this.remaining = 0;
  }
}
