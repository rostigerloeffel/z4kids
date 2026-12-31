/** The part of a piece of music the shaker needs in order to join in. */
export interface Meter {
  /** Beats in the whole loop. */
  readonly beats: number;
  /** Beats per bar. */
  readonly bar: number;
}

/** Playback rate at which a shaker loop of one bar lasts as long as one bar of the music. */
export function shakerRate(meter: Meter, musicSeconds: number, shakerSeconds: number): number {
  return shakerSeconds / barSeconds(meter, musicSeconds);
}

/** Position in the shaker loop that belongs to a position in the music. Both start with a bar. */
export function shakerPosition(
  meter: Meter,
  musicSeconds: number,
  shakerSeconds: number,
  position: number,
): number {
  const bars = position / barSeconds(meter, musicSeconds);
  return (bars - Math.floor(bars)) * shakerSeconds;
}

/** Moves towards the target in even steps. */
export function approach(value: number, target: number, change: number): number {
  return target > value ? Math.min(target, value + change) : Math.max(target, value - change);
}

function barSeconds({ beats, bar }: Meter, musicSeconds: number): number {
  return (musicSeconds / beats) * bar;
}
