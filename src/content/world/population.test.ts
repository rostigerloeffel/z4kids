import { describe, expect, it } from 'vitest';
import type { MonsterKind, Place, Point } from '../../core/place';
import { BALANCING } from '../balancing';
import { MAPS, PLACES } from './index';

type Tile = readonly [column: number, row: number];
const key = ([column, row]: Tile): string => `${String(column)},${String(row)}`;
const near = ([column, row]: Tile): Tile[] => [
  [column + 1, row],
  [column - 1, row],
  [column, row + 1],
  [column, row - 1],
];

const places = Object.entries(PLACES).flatMap(([id, place]) => (place ? [{ id, place }] : []));
const scenes = Object.values(MAPS).flatMap((map) =>
  map ? map.scenes.map((scene) => ({ map, ...scene })) : [],
);

function tileOf({ tileSize }: Place, { x, y }: Point): Tile {
  return [Math.floor(x / tileSize), Math.floor(y / tileSize)];
}

/** Von allen Startkacheln aus erreichbare Kacheln. */
function flood(starts: readonly Tile[], isFree: (tile: Tile) => boolean): Set<string> {
  const seen = new Set<string>();
  const open = starts.filter(isFree);
  open.forEach((tile) => seen.add(key(tile)));
  for (let tile = open.pop(); tile; tile = open.pop()) {
    for (const next of near(tile)) {
      if (seen.has(key(next)) || !isFree(next)) continue;
      seen.add(key(next));
      open.push(next);
    }
  }
  return seen;
}

/** Sucht, ob sich in einem Raum alle Platten mit Blöcken belegen lassen. */
function canCoverPlates(place: Place, plates: readonly Tile[], entry: Tile): boolean {
  const scene = place.scenes.find(({ x, y, width, height }) => {
    const [column, row] = [(plates[0]?.[0] ?? 0) * 16, (plates[0]?.[1] ?? 0) * 16];
    return column >= x && column < x + width && row >= y && row < y + height;
  });
  if (!scene) return false;
  const [left, top] = [scene.x / 16, scene.y / 16];
  const [right, bottom] = [left + scene.width / 16, top + scene.height / 16];
  const inside = ([column, row]: Tile, margin: number): boolean =>
    column >= left + margin && column < right - margin && row >= top + margin && row < bottom - margin;
  const isFloor = ([column, row]: Tile): boolean => place.solid[row]?.[column] === false;
  const first = place.blocks.map((block) => tileOf(place, block)).filter((block) => inside(block, 0));

  const seen = new Set<string>();
  const open: { blocks: readonly Tile[]; from: Tile }[] = [{ blocks: first, from: entry }];
  for (let state = open.pop(); state; state = open.pop()) {
    const { blocks, from } = state;
    const taken = new Set(blocks.map(key));
    if (plates.every((plate) => taken.has(key(plate)))) return true;
    const isFree = (tile: Tile): boolean => inside(tile, 0) && isFloor(tile) && !taken.has(key(tile));
    const region = flood([from], isFree);
    const id = `${[...taken].sort().join(' ')}|${[...region].sort()[0] ?? ''}`;
    if (seen.has(id)) continue;
    seen.add(id);
    blocks.forEach(([column, row], index) => {
      for (const [x, y] of near([column, row])) {
        const target: Tile = [2 * column - x, 2 * row - y];
        if (!region.has(key([x, y])) || !isFree(target) || !inside(target, 2)) continue;
        open.push({ blocks: blocks.map((block, i) => (i === index ? target : block)), from: [column, row] });
      }
    });
  }
  return false;
}

/** Trifft ein Pfeil aus erreichbarer Entfernung den Hebel? */
function canShoot(place: Place, lever: Tile, reached: ReadonlySet<string>): boolean {
  const range = Math.floor(BALANCING.combat.arrowRange / place.tileSize) - 1;
  return near([0, 0]).some(([dx, dy]) => {
    for (let distance = 1; distance <= range; distance++) {
      const tile: Tile = [lever[0] + dx * distance, lever[1] + dy * distance];
      if (reached.has(key(tile))) return true;
      if (place.solid[tile[1]]?.[tile[0]] !== false && !place.low[tile[1]]?.[tile[0]]) return false;
    }
    return false;
  });
}

/**
 * Spielt einen Ort von einer Tür aus in jeder Reihenfolge der Schlüsseltüren durch.
 * Liefert für jedes Ende, was unerreicht blieb.
 */
function solve(place: Place, entry: Tile): string[][] {
  const gateTiles = place.gates.map(({ tiles }) => tiles.map((tile) => tileOf(place, tile)));
  const chests = place.chests.map(({ position, content }) => ({ tile: tileOf(place, position), content }));

  const play = (opened: ReadonlySet<number>): string[][] => {
    const closed = new Set(gateTiles.flatMap((tiles, index) => (opened.has(index) ? [] : tiles.map(key))));
    // Blöcke stehen beim Betreten an ihrem Platz und versperren höchstens sich selbst.
    const blocks = new Set(place.blocks.map((block) => key(tileOf(place, block))));
    const reached = flood(
      [entry],
      ([column, row]) =>
        place.solid[row]?.[column] === false &&
        !closed.has(key([column, row])) &&
        !blocks.has(key([column, row])),
    );
    const touches = (tile: Tile): boolean => near(tile).some((next) => reached.has(key(next)));
    const isPulled = (index: number): boolean => {
      const target = place.switches[index];
      if (!target) return false;
      const tile = tileOf(place, target.position);
      return target.kind === 'plate' || touches(tile) || canShoot(place, tile, reached);
    };

    let keys = chests.filter(({ content, tile }) => content.kind === 'key' && touches(tile)).length;
    const free: number[] = [];
    const locked: number[] = [];
    place.gates.forEach(({ opens }, index) => {
      if (opened.has(index)) {
        if (opens.by === 'key') keys--;
        return;
      }
      if (!gateTiles[index]?.some(touches)) return;
      if (opens.by === 'key') locked.push(index);
      else if (opens.by === 'monsters') free.push(index);
      else {
        const plates = opens.switches
          .filter((id) => place.switches[id]?.kind === 'plate')
          .flatMap((id) => {
            const target = place.switches[id];
            return target ? [tileOf(place, target.position)] : [];
          });
        const from = plates.flatMap((plate) => near(plate)).find((tile) => reached.has(key(tile)));
        const isCovered = plates.length === 0 || (from && canCoverPlates(place, plates, from));
        if (isCovered && opens.switches.every(isPulled)) free.push(index);
      }
    });

    if (free.length > 0) return play(new Set([...opened, ...free]));
    if (keys > 0 && locked.length > 0) {
      return locked.flatMap((index) => play(new Set([...opened, index])));
    }
    const lost = [
      ...place.gates.flatMap((_, index) => (opened.has(index) ? [] : [`Tor ${String(index)}`])),
      ...chests.filter(({ tile }) => !touches(tile)).map(({ tile }) => `Truhe ${key(tile)}`),
      ...place.coins
        .map((coin) => tileOf(place, coin))
        .filter((tile) => !reached.has(key(tile)))
        .map((tile) => `Münze ${key(tile)}`),
      ...place.goods
        .map(({ position }) => tileOf(place, position))
        .filter((tile) => !reached.has(key(tile)))
        .map((tile) => `Mitbringsel ${key(tile)}`),
    ];
    return [lost];
  };
  return play(new Set());
}

describe('Welt', () => {
  it('hat mindestens 50 Szenen', () => {
    expect(scenes.length).toBeGreaterThanOrEqual(50);
  });
});

describe('Dungeons', () => {
  const dungeons = places
    .filter(({ place }) => place.gates.length > 0)
    .flatMap(({ id, place }) => {
      // Die erste Tür nach draußen ist der Weg, auf dem man den Ort findet.
      const door = place.doors[0];
      return door ? [{ id, place, door }] : [];
    });

  it.each(dungeons)('$id lässt sich in jeder Reihenfolge ganz lösen', ({ place, door }) => {
    const { x, y, width } = door.trigger;
    const [column, row] = tileOf(place, { x: x + width / 2 - 1, y: y - 1 });
    solve(place, [column, row]).forEach((lost) => {
      expect(lost).toEqual([]);
    });
  });

  it.each(dungeons)('$id hat so viele Schlüssel wie Schlüsseltüren', ({ place }) => {
    const keys = place.chests.filter(({ content }) => content.kind === 'key').length;
    expect(keys).toBe(place.gates.filter(({ opens }) => opens.by === 'key').length);
  });

  it.each(dungeons)('$id: Räume mit Kampftor haben Monster', ({ id, place }) => {
    const map = MAPS[id];
    map?.gates
      .filter(({ lock }) => lock === 'monsters')
      .forEach(({ tiles }) => {
        const [column = 0, row = 0] = tiles[0] ?? [];
        const area = map.scenes.find(
          ({ area: a }) =>
            column >= a.column && column < a.column + a.columns && row >= a.row && row < a.row + a.rows,
        )?.area;
        const count = map.monsters.filter(
          ({ tile: [x, y] }) =>
            area &&
            x >= area.column &&
            x < area.column + area.columns &&
            y >= area.row &&
            y < area.row + area.rows,
        ).length;
        expect(count).toBeGreaterThan(1);
      });
    expect(place.gates.length).toBeGreaterThan(0);
  });
});

describe('Monster', () => {
  const HABITATS: Readonly<Record<MonsterKind, readonly string[]>> = {
    slime: ['overworld', 'autumn', 'cave'],
    log: ['overworld', 'autumn', 'snow'],
    crab: ['overworld', 'desert', 'cave'],
    stoneling: ['overworld', 'autumn', 'snow', 'desert', 'cave'],
    bat: ['cave'],
    frostling: ['snow', 'cave'],
    scorpion: ['desert', 'cave'],
  };
  const SAFE = ['village', 'castle-court', 'snow-village', 'caravan-camp', 'autumn-hamlet'];
  const populated = scenes.map(({ map, id, area }) => ({
    id,
    area,
    sheet: map.sheet,
    monsters: map.monsters.filter(
      ({ tile: [column, row] }) =>
        column >= area.column &&
        column < area.column + area.columns &&
        row >= area.row &&
        row < area.row + area.rows,
    ),
  }));

  it('leben nur in ihrem Lebensraum', () => {
    const lost = populated.flatMap(({ id, sheet, monsters }) =>
      monsters.filter(({ kind }) => !HABITATS[kind].includes(sheet)).map(({ kind }) => `${id}: ${kind}`),
    );
    expect(lost).toEqual([]);
  });

  it('leben in Gruppen', () => {
    const alone = populated.flatMap(({ id, monsters }) =>
      [...new Set(monsters.map(({ kind }) => kind))]
        .filter((kind) => monsters.filter((monster) => monster.kind === kind).length < 2)
        .map((kind) => `${id}: ${kind}`),
    );
    expect(alone).toEqual([]);
  });

  it('meiden Siedlungen und Häuser', () => {
    const intruders = populated.filter(
      ({ id, sheet, monsters }) => monsters.length > 0 && (SAFE.includes(id) || sheet === 'interior'),
    );
    expect(intruders.map(({ id }) => id)).toEqual([]);
  });

  it('halten Abstand vom Rand der Szene', () => {
    const close = populated.flatMap(({ id, area, monsters }) =>
      monsters
        .filter(
          ({ tile: [column, row] }) =>
            column - area.column < 2 ||
            row - area.row < 2 ||
            area.column + area.columns - column <= 2 ||
            area.row + area.rows - row <= 2,
        )
        .map(({ tile }) => `${id}: ${key(tile)}`),
    );
    expect(close).toEqual([]);
  });

  it.each(places)('$id: stehen auf freiem Boden und nicht an einer Tür', ({ place }) => {
    const wrong = place.monsters.filter(({ position }) => {
      const [column, row] = tileOf(place, position);
      const isNearDoor = place.doors.some(
        ({ trigger }) => Math.hypot(trigger.x - position.x, trigger.y - position.y) < 4 * place.tileSize,
      );
      return isNearDoor || place.solid[row]?.[column] !== false;
    });
    expect(wrong.map(({ position }) => key(tileOf(place, position)))).toEqual([]);
  });
});
