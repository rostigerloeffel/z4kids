import { describe, expect, it } from 'vitest';
import { isSameTile, sceneAt, type Gate, type Place } from '../../core/place';
import { createInitialState, step } from '../../core/simulation';
import { BALANCING } from '../balancing';
import { MAPS, PLACES } from './index';
import { dungeon } from './rooms';
import { canShoot, center, flood, key, landingsOf, near, tileOf, type Tile } from './solver';

const places = Object.entries(PLACES).flatMap(([id, place]) => (place ? [{ id, place }] : []));
const withStairs = places.filter(({ place }) => place.doors.some(({ stairs }) => stairs));
const withDrops = places.filter(({ place }) => landingsOf(place).length > 0);

/** Where a tile lies within its room. */
function inRoom(place: Place, tile: Tile): Tile {
  const { x = 0, y = 0 } = place.scenes[sceneAt(place, center(place, tile))] ?? {};
  return [tile[0] - x / place.tileSize, tile[1] - y / place.tileSize];
}

/** What one reaches from a tile without leaving the room, before and after pulling the levers there. */
function explore(place: Place, start: Tile): { readonly before: ReadonlySet<string>; readonly after: ReadonlySet<string> } {
  const isGate = ({ tiles }: Gate, tile: Tile): boolean =>
    tiles.some((other) => isSameTile(other, center(place, tile), place.tileSize));
  const things = [...place.chests, ...place.switches, ...place.blocks, ...place.breakables].map((thing) =>
    key(tileOf(place, 'position' in thing ? thing.position : thing)),
  );
  const walk = (closed: readonly Gate[]): Set<string> =>
    flood(
      [start],
      (tile) =>
        place.solid[tile[1]]?.[tile[0]] === false &&
        !things.includes(key(tile)) &&
        !closed.some((gate) => isGate(gate, tile)),
    );
  const before = walk(place.gates);
  const isPulled = (index: number): boolean => {
    const target = place.switches[index];
    return target?.kind === 'lever' && near(tileOf(place, target.position)).some((tile) => before.has(key(tile)));
  };
  return { before, after: walk(place.gates.filter(({ opens }) => !(opens.by === 'switches' && opens.switches.every(isPulled)))) };
}

describe('Storeys', () => {
  it.each(withDrops)('$id: every hole leads to the same tile of the room below', ({ place }) => {
    const shifted = landingsOf(place).filter(({ hole, landing }) => key(inRoom(place, hole)) !== key(inRoom(place, landing)));
    expect(shifted).toEqual([]);
  });

  it.each(withDrops)('$id: every fall ends on free floor and leads back up the stairs', ({ place }) => {
    const ups = place.doors.filter(({ stairs }) => stairs === 'up');
    const stuck = landingsOf(place).filter(({ landing }) => {
      const { after } = explore(place, landing);
      const scene = sceneAt(place, center(place, landing));
      return !ups.some(({ trigger: { x, y, width } }) => {
        const [column, row] = tileOf(place, { x: x + width / 2, y });
        return sceneAt(place, { x, y }) === scene && after.has(key([column, row + 1]));
      });
    });
    expect(stuck).toEqual([]);
  });

  it.each(withStairs)('$id: stairs come out right above or below and lead back', ({ id, place }) => {
    const config = { ...BALANCING, places: PLACES, start: { place: id, position: { x: 0, y: 0 }, facing: 'up' as const } };
    const stairs = place.doors.filter((door) => door.stairs);
    for (const { trigger, target, stairs: way } of stairs) {
      const from = { x: trigger.x + trigger.width / 2, y: trigger.y + place.tileSize * 1.5 };
      expect(inRoom(place, tileOf(place, target.position))).toEqual(inRoom(place, tileOf(place, from)));
      // Without the gate, which may stand in front of them.
      const open = { ...config, places: { ...PLACES, [id]: { ...place, gates: [], monsters: [] } } };
      const climb = (position: { x: number; y: number }) => {
        let state = createInitialState({ ...open, start: { place: id, position, facing: 'up' } });
        for (let i = 0; i < 60; i++) {
          const result = step(state, { moveX: 0, moveY: -1 }, open, 1 / 60);
          state = result.state;
          const used = result.events.find(({ type }) => type === 'stairs-used');
          if (used) return { state, used };
        }
        return { state, used: undefined };
      };
      const there = climb(from);
      expect(there.used).toEqual({ type: 'stairs-used', to: way });
      expect(there.state.player).toMatchObject(target.position);
      const back = climb(there.state.player);
      expect(back.used).toEqual({ type: 'stairs-used', to: way === 'up' ? 'down' : 'up' });
      expect(Math.hypot(back.state.player.x - from.x, back.state.player.y - from.y)).toBeLessThan(place.tileSize);
    }
  });

  // The riddle below a big hole: one side leads to the lever, the other one only shows it.
  it.each(['mine-cellar', 'ice-vault', 'sand-cellar'])('%s: only the right side of the hole leads to the lever', (room) => {
    const found = places.find(({ id }) => MAPS[id]?.scenes.some((scene) => scene.id === room));
    if (!found) throw new Error(`There is no room "${room}".`);
    const { id, place } = found;
    const scene = MAPS[id]?.scenes.findIndex((other) => other.id === room);
    const levers = place.switches
      .filter(({ kind, position }) => kind === 'lever' && sceneAt(place, position) === scene)
      .map(({ position }) => tileOf(place, position));
    expect(levers).toHaveLength(1);
    const closed = new Set(place.gates.flatMap(({ tiles }) => tiles.map((tile) => key(tileOf(place, tile)))));
    const sides = landingsOf(place)
      .filter(({ landing }) => sceneAt(place, center(place, landing)) === scene)
      .map(({ landing }) => {
        const { before } = explore(place, landing);
        return levers.some((lever) => near(lever).some((tile) => before.has(key(tile))) || canShoot(place, lever, before, closed));
      });
    expect(new Set(sides)).toEqual(new Set([true, false]));
  });
});

describe('Dungeon plans', () => {
  const plan = (middle: string): string =>
    ['#'.repeat(16), '#wwwwwwwwwwwwww#', '#wwwwwwwwwwwwww#', ...Array<string>(9).fill(middle), '#..............#', '#'.repeat(16)].join('\n');
  const floor = plan('#..............#');
  const hole = plan('#......xx......#');
  const rock = plan('#......##......#');
  const room = (cell: Tile, storey: number, text = floor) => ({ cell, storey, plan: text, props: [] });

  it('put the room below a hole right under it', () => {
    const { map } = dungeon({
      sheet: 'mine',
      rooms: { top: room([0, 0], 0, hole), low: room([0, 0], -1) },
      links: [{ from: 'top', to: 'low', stairs: [3, 2] }],
      exits: ['top'],
    });
    expect(map.drops).toEqual([{ scene: 0, offset: [16, 0] }]);
  });

  it('refuse rock below a hole', () => {
    expect(() =>
      dungeon({
        sheet: 'mine',
        rooms: { top: room([0, 0], 0, hole), low: room([0, 0], -1, rock) },
        links: [{ from: 'top', to: 'low', stairs: [3, 2] }],
        exits: ['top'],
      }),
    ).toThrow('no floor below the hole');
  });

  it('refuse stairs to a room that lies somewhere else', () => {
    expect(() =>
      dungeon({
        sheet: 'mine',
        rooms: { top: room([0, 0], 0), low: room([1, 0], -1) },
        links: [{ from: 'top', to: 'low', stairs: [3, 2] }],
        exits: ['top'],
      }),
    ).toThrow('do not lie right above each other');
  });

  it('refuse a passage between two storeys', () => {
    expect(() =>
      dungeon({
        sheet: 'mine',
        rooms: { top: room([0, 0], 0), low: room([1, 0], -1) },
        links: [{ from: 'top', to: 'low' }],
        exits: ['top'],
      }),
    ).toThrow('there have to be stairs');
  });
});
