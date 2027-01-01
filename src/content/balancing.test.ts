import { describe, expect, it } from 'vitest';
import { createConfig, createPlace } from '../core/fixtures';
import { insectAhead } from '../core/insects';
import type { Point, Rarity } from '../core/place';
import { createInitialState, step, type GameState } from '../core/simulation';
import { BALANCING } from './balancing';

const STEP = 1 / 60;
const GRID = Array.from({ length: 30 }, () => Array.from({ length: 40 }, () => false));

function createField(rarity: Rarity, position: Point) {
  const species = { id: 'bug', rarity, collection: 'insects' } as const;
  const field = createPlace({
    tileSize: 16, solid: GRID, low: GRID, water: GRID, soil: GRID,
    scenes: [{ x: 0, y: 0, width: 640, height: 480 }], insects: [[species]],
  });
  const config = { ...createConfig({ field }, position), ...BALANCING };
  const initial: GameState = { ...createInitialState(config), gear: { owned: ['sword', 'net'], weapon: 'sword', item: 'net' } };
  return { species, config, initial };
}

/** Walks straight up to an insect and swings the net once at this distance. */
function chase(rarity: Rarity, swingAt: number): boolean {
  const { species, config, initial } = createField(rarity, { x: 120, y: 240 });
  const target = { x: 260, y: 240 };
  let state: GameState = {
    ...initial,
    swarm: { scene: 0, size: 1, arrival: 9, insects: [{ ...target, id: 9, species, scene: 0, facing: 'left', phase: 'rest', remaining: 99 }] },
  };
  let hasSwung = false;
  for (let i = 0; i < 180 && state.catches.length === 0; i++) {
    const isSwinging: boolean = !hasSwung && target.x - state.player.x <= swingAt;
    hasSwung ||= isSwinging;
    state = step(state, { moveX: hasSwung ? 0 : 1, moveY: 0, ...(isSwinging && { use: 'item' }) }, config, STEP).state;
  }
  return state.catches.length > 0;
}

/** An insect flies past. The net is swung after this time, if it would catch the insect at that moment. */
function swingAtFlying(rarity: Rarity, flight: { readonly from: Point; readonly to: Point }, seconds: number): boolean | undefined {
  const { species, config, initial } = createField(rarity, { x: 320, y: 240 });
  const { from, to } = flight;
  const duration = Math.hypot(to.x - from.x, to.y - from.y) / BALANCING.insects.fleeSpeed;
  const insect = { id: 9, species, scene: 0, facing: 'left', phase: 'fly', ...from, from, to, bend: 12, seconds: duration, remaining: duration } as const;
  let state: GameState = { ...initial, player: { ...initial.player, facing: 'right' }, swarm: { scene: 0, size: 1, arrival: 9, insects: [insect] } };
  for (let i = 0; i < Math.round(seconds / STEP); i++) state = step(state, { moveX: 0, moveY: 0 }, config, STEP).state;
  if (insectAhead(state, config)?.phase !== 'fly') return undefined;
  for (let i = 0; i < 30; i++) state = step(state, { moveX: 0, moveY: 0, ...(i === 0 && { use: 'item' }) }, config, STEP).state;
  return state.catches.length > 0;
}

describe('The net', () => {
  const { net, shyness } = BALANCING.insects;

  it.each<Rarity>(['common', 'uncommon', 'rare'])('catches a %s insect by simply walking up to it', (rarity) => {
    expect(chase(rarity, net.reach)).toBe(true);
  });

  it.each<Rarity>(['common', 'uncommon', 'rare'])('catches a %s insect in flight whenever the key is pressed in time', (rarity) => {
    const flights = [
      { from: { x: 345, y: 200 }, to: { x: 345, y: 280 } },
      { from: { x: 330, y: 240 }, to: { x: 400, y: 240 } },
      { from: { x: 380, y: 270 }, to: { x: 320, y: 210 } },
    ];
    const swings = flights.flatMap((flight) => Array.from({ length: 20 }, (_, index) => swingAtFlying(rarity, flight, index / 15)));
    const inTime = swings.filter((isCaught) => isCaught !== undefined);
    expect(inTime.length).toBeGreaterThan(10);
    expect(inTime.filter((isCaught) => !isCaught)).toEqual([]);
  });

  it('reaches common insects before they notice, and rare ones notice long before', () => {
    expect(shyness.common.distance).toBeLessThan(net.reach);
    expect(shyness.rare.distance).toBeGreaterThan(net.reach);
  });
});
