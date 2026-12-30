import type { SimulationConfig } from '../core/simulation';

/** Sichtbarer Ausschnitt in Pixeln: 16 x 14 Kacheln. */
export const SCREEN = { width: 256, height: 224 } as const;

export const BALANCING: Omit<SimulationConfig, 'places' | 'start'> = {
  playerSize: 12,
  playerSpeed: 88,
  coinReach: 12,
  scrollSeconds: 0.6,
  scrollDistance: 14,
  doorSeconds: 0.35,
};
