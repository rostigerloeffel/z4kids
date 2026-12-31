/** The part of a piece of music the drums need in order to join in. */
export interface Meter {
  /** Beats in the whole loop. */
  readonly beats: number;
  /** Beats per bar. */
  readonly bar: number;
}

/** Playback rate at which a drum loop of one bar lasts as long as one bar of the music. */
export function drumRate(meter: Meter, musicSeconds: number, drumSeconds: number): number {
  return drumSeconds / barSeconds(meter, musicSeconds);
}

/** Position in the drum loop that belongs to a position in the music. Both start with a bar. */
export function drumPosition(
  meter: Meter,
  musicSeconds: number,
  drumSeconds: number,
  position: number,
): number {
  const bars = position / barSeconds(meter, musicSeconds);
  return (bars - Math.floor(bars)) * drumSeconds;
}

/** Moves towards the target in even steps so that the tempo changes audibly but not abruptly. */
export function approach(value: number, target: number, change: number): number {
  return target > value ? Math.min(target, value + change) : Math.max(target, value - change);
}

function barSeconds({ beats, bar }: Meter, musicSeconds: number): number {
  return (musicSeconds / beats) * bar;
}
