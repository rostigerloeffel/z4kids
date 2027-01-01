import type { Spot } from '../core/place';
import { areaOf } from './world';

const TILE = 16;
/** In front of the fountain, counted in tiles from the corner of the village. */
const COLUMN = 18;
const ROW = 17;

const { place, area } = areaOf('village');

/** Here the hero waits behind the title. The village is always awake and has no monsters. */
export const TITLE_SPOT: Spot = {
  place,
  position: { x: area.x + (COLUMN + 0.5) * TILE, y: area.y + (ROW + 0.5) * TILE },
  facing: 'down',
};
