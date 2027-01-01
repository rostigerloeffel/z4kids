import { describe, expect, it } from 'vitest';
import { isInCombat } from './combat';
import { createConfig, createPlace, EMPTY_GRID } from './fixtures';
import { equip, isGear } from './gear';
import type { InsectSpecies, Place, Point, Rarity } from './place';
import { hasProgressed, restoreGame, toSavedGame } from './save';
import { createInitialState, step, type GameState, type Gear, type Insect, type PlayerCommand } from './simulation';

const STEP = 1 / 60;
const idle: PlayerCommand = { moveX: 0, moveY: 0 };
const swing: PlayerCommand = { ...idle, use: 'item' };
const right: PlayerCommand = { moveX: 1, moveY: 0 };
const NET: Gear = { owned: ['sword', 'bow', 'net'], weapon: 'sword', item: 'net', previousItem: 'bow' };
const insectOf = (id: string, rarity: Rarity = 'common'): InsectSpecies => ({ id, rarity, collection: 'insects' });
const beetle = insectOf('beetle');
const moth = insectOf('moth', 'rare');
const grid = (is: (column: number, row: number) => boolean): Place['solid'] => EMPTY_GRID.map((line, row) => line.map((_, column) => is(column, row)));

function setup(place: Partial<Place> = {}, position: Point = { x: 55, y: 55 }) {
  const field = createPlace({ insects: [[beetle]], ...place });
  const config = createConfig({ field }, position);
  const initial = createInitialState(config);
  const start: GameState = { ...initial, gear: NET, player: { ...initial.player, facing: 'right' } };
  /** The key counts in the first step only. */
  const run = (state: GameState, command: PlayerCommand, seconds = STEP, watch?: (state: GameState) => void) => {
    let current = state;
    const events: string[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      const result = step(current, i === 0 ? command : { moveX: command.moveX, moveY: command.moveY }, config, STEP);
      current = result.state;
      watch?.(current);
      events.push(...result.events.map(({ type }) => type));
    }
    return { state: current, events };
  };
  /** Exactly these insects, and nobody else turns up. */
  const withInsects = (insects: readonly Insect[], state = start): GameState => ({
    ...state,
    swarm: { scene: state.scene, size: insects.length, insects, arrival: 1 },
  });
  return { field, config, start, run, withInsects };
}

const sitting = (at: Point, species = beetle, id = 100): Insect => ({ ...at, id, species, scene: 0, facing: 'right', phase: 'rest', remaining: 9 });
const insectsOf = ({ swarm }: GameState): readonly Insect[] => swarm?.insects ?? [];
const firstOf = (state: GameState): Insect => {
  const [insect] = insectsOf(state);
  if (!insect) throw new Error('Nobody is there.');
  return insect;
};

describe('Insects', () => {
  it('are there as soon as the scene is entered, two to four of them', () => {
    const { start, run } = setup();
    for (let seed = 0; seed < 20; seed++) {
      const { state } = run({ ...start, seed }, idle);
      expect(insectsOf(state).length).toBeGreaterThanOrEqual(2);
      expect(insectsOf(state).length).toBeLessThanOrEqual(4);
    }
  });

  it('leave everything as it was where none live', () => {
    const { start, run } = setup({ insects: [[]] });
    const { state } = run(start, idle);
    expect(state.swarm).toBeUndefined();
    expect(state.seed).toBe(start.seed);
  });

  it('stay over open land within their scene, and everybody gets around', () => {
    const solid = grid((column, row) => (column === 9 && row !== 5) || (column > 12 && row === 3));
    const water = grid((column, row) => column < 3 || (column === 15 && row > 6));
    const scenes = [{ x: 0, y: 0, width: 170, height: 100 }, { x: 170, y: 0, width: 30, height: 100 }];
    const { start, run } = setup({ solid, water, scenes, insects: [[beetle, moth], []] });
    for (let seed = 0; seed < 6; seed++) {
      const flown = new Set<number>();
      run({ ...start, seed }, idle, 20, (state) => {
        for (const { id, x, y, phase } of insectsOf(state)) {
          const [column, row] = [Math.floor(x / 10), Math.floor(y / 10)];
          if (phase === 'fly') flown.add(id);
          expect(solid[row]?.[column], `solid at ${String(column)},${String(row)}`).toBe(false);
          expect(water[row]?.[column], `water at ${String(column)},${String(row)}`).toBe(false);
          expect(x > 10 && x < 160 && y > 10 && y < 90).toBe(true);
        }
      });
      expect(flown.size).toBeGreaterThanOrEqual(2);
    }
  });

  it('never appear where the player cannot get to', () => {
    const { start, run } = setup({ solid: grid((column) => column === 10) });
    for (let seed = 0; seed < 20; seed++) {
      expect(insectsOf(run({ ...start, seed }, idle).state).every(({ x }) => x < 100)).toBe(true);
    }
  });

  it('neither start nor get stuck in a corner that is too narrow for a flight', () => {
    // Open to the right, with a pocket two tiles deep to the left of it.
    const solid = grid((column, row) => column < 9 && !(row === 5 && column > 6));
    const { start, run, withInsects } = setup({ solid }, { x: 150, y: 85 });
    for (let seed = 0; seed < 20; seed++) {
      expect(insectsOf(run({ ...start, seed }, idle).state).every(({ x }) => x > 85)).toBe(true);
      let furthest = 0;
      run(withInsects([{ ...sitting({ x: 75, y: 55 }), remaining: 0 }], { ...start, seed }), idle, 15, (state) => {
        furthest = Math.max(furthest, firstOf(state).x);
      });
      expect(furthest).toBeGreaterThan(90);
    }
  });

  it('fly in an arc', () => {
    const { start, run, withInsects } = setup();
    let furthest = 0;
    run(withInsects([{ ...sitting({ x: 105, y: 55 }), remaining: 0 }]), idle, 1, (state) => {
      const insect = firstOf(state);
      if (insect.phase !== 'fly') return;
      const { from, to, x, y } = insect;
      const length = Math.hypot(to.x - from.x, to.y - from.y);
      furthest = Math.max(furthest, Math.abs((to.x - from.x) * (y - from.y) - (to.y - from.y) * (x - from.x)) / length / length);
    });
    expect(furthest).toBeGreaterThan(0.15);
    expect(start.swarm).toBeUndefined();
  });

  it('like to sit on flowers and bushes, also after the flight', () => {
    const flower = { x: 105, y: 45 };
    const bush = { x: 125, y: 65 };
    const { run, withInsects } = setup({ perches: [flower], breakables: [{ kind: 'bush', position: bush }] });
    const visits = { flower: 0, bush: 0 };
    run(withInsects([{ ...sitting(flower), remaining: 0 }]), idle, 60, (state) => {
      const { x, y, phase } = firstOf(state);
      if (phase !== 'rest') return;
      if (x === flower.x && y === flower.y) visits.flower++;
      if (x === bush.x && y === bush.y) visits.bush++;
    });
    expect(visits.flower).toBeGreaterThan(0);
    expect(visits.bush).toBeGreaterThan(0);
  });

  it('are exchanged in the next scene, and seen in both while the picture pans', () => {
    const scenes = [{ x: 0, y: 0, width: 100, height: 100 }, { x: 100, y: 0, width: 100, height: 100 }];
    const { start, run } = setup({ scenes, insects: [[beetle], [moth]] }, { x: 95, y: 55 });
    const before = run(start, idle).state;
    let current = before;
    while (!current.transition) current = run(current, right).state;
    const ids = (state: GameState) => new Set(insectsOf(state).map(({ species }) => species.id));
    expect(ids(before)).toEqual(new Set(['beetle']));
    expect(ids(current)).toEqual(new Set(['beetle', 'moth']));
    expect(ids(run(current, idle, 1).state)).toEqual(new Set(['moth']));
  });

  it('are the same with the same seed', () => {
    const { start, run } = setup();
    const play = () => run({ ...start, seed: 7 }, right, 4).state;
    expect(play()).toEqual(play());
  });
});

describe('Shyness', () => {
  const near = { x: 85, y: 55 };

  it('makes it twitch first and then fly away from a player who keeps walking', () => {
    const { start, run, withInsects } = setup();
    const warned = run(withInsects([sitting(near, moth)]), right).state;
    expect(firstOf(warned)).toMatchObject({ phase: 'startled', ...near });
    const fled = run(warned, right, 0.35).state;
    const insect = firstOf(fled);
    expect(insect.phase).toBe('fly');
    if (insect.phase === 'fly') expect(Math.hypot(insect.to.x - start.player.x, insect.to.y - start.player.y)).toBeGreaterThan(30);
  });

  it('calms down when the player stops', () => {
    const { run, withInsects } = setup();
    const warned = run(withInsects([sitting(near, moth)]), right).state;
    expect(firstOf(run(warned, idle, 0.9).state)).toMatchObject({ phase: 'rest', ...near });
  });

  it('does not mind a player who stands still, however close', () => {
    const { run, withInsects } = setup();
    const { state } = run(withInsects([sitting({ x: 60, y: 55 }, moth)]), idle, 5);
    expect(firstOf(state)).toMatchObject({ phase: 'rest', x: 60, y: 55 });
  });

  it('is much smaller with common species', () => {
    const { run, withInsects } = setup();
    expect(firstOf(run(withInsects([sitting(near)]), right, 0.2).state).phase).toBe('rest');
  });

  it('gives way to curiosity: whoever waits gets company', () => {
    const { start, run, withInsects } = setup();
    let closest = Infinity;
    for (let seed = 0; seed < 5; seed++) {
      run(withInsects([{ ...sitting({ x: 130, y: 55 }, moth), remaining: 0 }], { ...start, seed }), idle, 20, (state) => {
        const { x, y } = firstOf(state);
        closest = Math.min(closest, Math.hypot(x - start.player.x, y - start.player.y));
      });
    }
    expect(closest).toBeLessThan(25);
  });
});

describe('Net', () => {
  it('catches what sits in front of the player', () => {
    const { start, run, withInsects } = setup();
    const { state, events } = run(withInsects([sitting({ x: 75, y: 62 })]), swing, 2 * STEP);
    expect(events).toEqual(['net-swung', 'species-caught']);
    expect(state).toMatchObject({ catches: ['beetle'], basket: { beetle: 1 }, score: 3, talk: { part: 'catch', species: 'beetle' } });
    expect(state.player.action).toBeUndefined();
    expect(insectsOf(state)).toEqual([]);
    expect(start.catches).toEqual([]);
  });

  it('is larger than it looks, but has an end', () => {
    const { run, withInsects } = setup();
    const isCaught = (at: Point): boolean => run(withInsects([sitting(at)]), swing, 0.2).state.catches.length > 0;
    expect([{ x: 53, y: 55 }, { x: 80, y: 55 }, { x: 65, y: 68 }].map(isCaught)).toEqual([true, true, true]);
    expect([{ x: 40, y: 55 }, { x: 85, y: 55 }, { x: 65, y: 75 }].map(isCaught)).toEqual([false, false, false]);
  });

  it('catches in flight, also what flies into it', () => {
    const { run, withInsects } = setup();
    const flight = { phase: 'fly', from: { x: 100, y: 55 }, to: { x: 60, y: 55 }, bend: 5, seconds: 1, remaining: 0.9 } as const;
    const { state } = run(withInsects([{ ...sitting({ x: 96, y: 55 }), ...flight }]), swing, 0.3);
    expect(state.catches).toEqual([]);
    const later = run(withInsects([{ ...sitting({ x: 84, y: 55 }), ...flight, remaining: 0.6 }]), swing, 0.3).state;
    expect(later.catches).toEqual(['beetle']);
  });

  it('catches what was in front of it when the key was pressed, even if it leaves while the net is raised', () => {
    const { config, withInsects } = setup();
    const slow = { ...config, insects: { ...config.insects, net: { ...config.insects.net, liftSeconds: 0.2 } } };
    const flight = { phase: 'fly', from: { x: 78, y: 55 }, to: { x: 118, y: 55 }, bend: 5, seconds: 0.5, remaining: 0.5 } as const;
    const nearer = sitting({ x: 68, y: 75 }, moth, 7);
    let state = withInsects([{ ...sitting({ x: 78, y: 55 }), ...flight }, nearer]);
    for (let i = 0; i < 16; i++) state = step(state, i === 0 ? swing : idle, slow, STEP).state;
    expect(state.catches).toEqual(['beetle']);
    expect(insectsOf(state).map(({ id }) => id)).toEqual([7]);
  });

  it('is raised first, so that one sees the swing before the catch', () => {
    const { config, withInsects } = setup();
    const { net } = config.insects;
    const slow = { ...config, insects: { ...config.insects, net: { ...net, liftSeconds: 0.1 } } };
    let state = withInsects([sitting({ x: 75, y: 55 })]);
    let steps = 0;
    for (; steps < 30 && state.catches.length === 0; steps++) state = step(state, steps === 0 ? swing : idle, slow, STEP).state;
    expect(steps * STEP).toBeGreaterThan(0.1);
    expect(steps * STEP).toBeLessThan(net.seconds);
  });

  it('costs nothing when it misses, and the insect stays', () => {
    const { run, withInsects } = setup();
    const { state, events } = run(withInsects([sitting({ x: 130, y: 55 })]), swing, 0.4);
    expect(events).toEqual(['net-swung']);
    expect(state).toMatchObject({ catches: [], basket: {}, score: 0 });
    expect(state.player.action).toBeUndefined();
    expect(firstOf(state)).toMatchObject({ phase: 'rest', x: 130 });
  });

  it('catches one at a time, the nearest, and only holds up a known one for a moment', () => {
    const { start, run, withInsects } = setup();
    const known = { ...start, catches: ['beetle'], basket: { beetle: 1 } };
    const two = [sitting({ x: 78, y: 55 }, moth, 1), sitting({ x: 70, y: 55 }, beetle, 2)];
    const { state } = run(withInsects(two, known), swing, 0.3);
    expect(state).toMatchObject({ catches: ['beetle'], basket: { beetle: 2 }, score: 0, player: { action: { tool: 'net', species: 'beetle' } } });
    expect(insectsOf(state).map(({ id }) => id)).toEqual([1]);
    expect(run(state, idle, 0.6).state.player.action).toBeUndefined();
  });

  it('is followed by a newcomer after a while', () => {
    const { run, withInsects } = setup();
    const caught = run(withInsects([sitting({ x: 70, y: 55 })]), swing, 0.5).state;
    const closed = run(caught, swing).state;
    expect(insectsOf(run(closed, idle, 0.8).state)).toHaveLength(0);
    const { state } = run(closed, idle, 1.2);
    expect(insectsOf(state)).toHaveLength(1);
    expect(Math.hypot(firstOf(state).x - 55, firstOf(state).y - 55)).toBeGreaterThan(40);
  });

  it('touches neither monsters nor levers nor bushes', () => {
    const { run, start } = setup({
      insects: [[]],
      monsters: [{ kind: 'log', position: { x: 75, y: 55 } }],
      switches: [{ kind: 'lever', position: { x: 75, y: 45 } }],
      breakables: [{ kind: 'bush', position: { x: 75, y: 65 } }],
    });
    const { state, events } = run(start, swing, 0.3);
    expect(events.filter((type) => type !== 'monster-alerted')).toEqual(['net-swung']);
    expect(state).toMatchObject({ broken: [], defeated: [] });
    expect(state.monsters[0]?.health).toBe(start.monsters[0]?.health);
  });

  it('can be put away for another item', () => {
    const { start } = setup();
    expect(equip(start, 'bow').state.gear).toMatchObject({ item: 'bow', previousItem: 'net' });
    expect(isGear('net')).toBe(true);
  });
});

describe('Harmless', () => {
  it('are insects to the player and weapons to insects, and nobody calls it a fight', () => {
    const { run, withInsects } = setup();
    const { state, events } = run(withInsects([sitting({ x: 65, y: 55 })]), { ...idle, use: 'weapon' }, 0.5);
    expect(events).toEqual(['weapon-swung']);
    expect(insectsOf(state)).toHaveLength(1);
    expect(state.player.health).toBe(6);
    expect(isInCombat(state)).toBe(false);
  });
});

describe('Saved games', () => {
  it('keep net, collection and basket, but not who flutters about', () => {
    const { config, start, run } = setup();
    const state = run({ ...start, catches: ['beetle'], basket: { beetle: 2 } }, idle).state;
    const saved = toSavedGame(state, config);
    expect(JSON.stringify(saved)).not.toContain('swarm');
    const restored = restoreGame(saved, config);
    expect(restored).toMatchObject({ gear: NET, catches: ['beetle'], basket: { beetle: 2 } });
    expect(restored.swarm).toBeUndefined();
    expect(insectsOf(run(restored, idle).state).length).toBeGreaterThan(0);
  });

  it('are not written because an insect has moved', () => {
    const { start, run } = setup();
    const before = run(start, idle).state;
    expect(hasProgressed(before, run(before, idle, 5).state)).toBe(false);
  });
});
