import { plankBridge, plankBridgeDown } from '../tilesets/armm1998/props';
import type { PlacedProp } from './assemble';
import type { Terrain } from './terrain';

/**
 * Ground of a cave drawn as text, one character per tile:
 *
 * `#` rock, `w` wall below rock (two rows), `.` floor, `,` paved floor, `%` cracked floor,
 * `~` water, `x` chasm, `=` and `H` bridge over a chasm from west to east and north to south,
 * `-` and `|` the same over water, `^` ledge, `m` its face (two rows), `S` stairs in the face.
 */
export function drawPlan(terrain: Terrain, plan: string, left: number, top: number): void {
  planRows(plan).forEach((line, row) => {
    Array.from(line).forEach((symbol, column) => {
      if (!'#w.,%~x=H-|^mS'.includes(symbol)) throw new Error(`Unknown character "${symbol}" in a plan.`);
      terrain.set(left + column, top + row, symbol === 'w' ? '.' : symbol);
    });
  });
}

export function planRows(plan: string): string[] {
  return plan
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line !== '');
}

/** Replaces the marks of the bridges by the ground below them and returns the planks. */
export function layBridges(terrain: Terrain): PlacedProp[] {
  const planks: PlacedProp[] = [];
  const kinds = [
    { symbol: '=', ground: 'x', build: plankBridge },
    { symbol: 'H', ground: 'x', build: plankBridgeDown },
    { symbol: '-', ground: '~', build: plankBridge },
    { symbol: '|', ground: '~', build: plankBridgeDown },
  ];
  for (const { symbol, ground, build } of kinds) {
    terrain.each((column, row, found) => {
      if (found !== symbol) return;
      const size = (dx: number, dy: number): number => {
        let length = 1;
        while (terrain.at(column + dx * length, row + dy * length) === symbol) length++;
        return length;
      };
      const [columns, rows] = [size(1, 0), size(0, 1)];
      if ((build === plankBridge ? rows : columns) !== 2) {
        throw new Error(`The bridge at ${String(column)},${String(row)} must be two tiles wide.`);
      }
      // Railings and the beams on the banks lie around the marked tiles.
      const prop = build(build === plankBridge ? columns : rows);
      planks.push({ prop, column: column - 1, row: row - 1 });
      terrain.fill({ column, row, columns, rows }, ground);
    });
  }
  return planks;
}

/** Below rock two rows of floor become the wall. */
export function raiseWalls(terrain: Terrain): void {
  const walls: (readonly [column: number, row: number, symbol: string])[] = [];
  terrain.each((column, row, symbol) => {
    const depth = [1, 2].find((up) => terrain.at(column, row - up) === '#');
    if (symbol === '#' || depth === undefined) return;
    if (symbol !== '.') {
      throw new Error(`Below the rock at ${String(column)},${String(row)} there must be two rows of wall.`);
    }
    walls.push([column, row, depth === 1 ? 'w' : 'v']);
  });
  walls.forEach(([column, row, symbol]) => {
    terrain.set(column, row, symbol);
  });
}

/** Picks the matching piece for every tile of a ledge, its face, its stairs and the rim of chasms. */
export function shapeLevels(terrain: Terrain): void {
  const shaped: (readonly [column: number, row: number, symbol: string])[] = [];
  terrain.each((column, row, symbol) => {
    const near = (dx: number, dy: number): string => terrain.at(column + dx, row + dy);
    const side = (others: string): 0 | 1 | 2 =>
      !others.includes(near(-1, 0)) ? 0 : !others.includes(near(1, 0)) ? 2 : 1;
    const place = (piece: string): void => {
      shaped.push([column, row, piece]);
    };
    if (symbol === '^') {
      if (!'^mS'.includes(near(0, 1))) {
        throw new Error(`The ledge at ${String(column)},${String(row)} has no face.`);
      }
      const isEdge = (dx: number, dy: number): boolean => !'^#wv'.includes(near(dx, dy));
      const [west, east] = [isEdge(-1, 0), isEdge(1, 0)];
      const pieces = isEdge(0, -1) ? '123' : near(0, 1) === 'm' ? '789' : '4A6';
      place(pieces.charAt(west ? 0 : east ? 2 : 1));
    } else if (symbol === 'm') {
      place((near(0, -1) === '^' ? 'abc' : 'DEF').charAt(side('mS#wv')));
    } else if (symbol === 'S') {
      place('stu'.charAt(side('S')));
    } else if (symbol === 'x' && near(0, -1) !== 'x') {
      // Beside an inner corner the floor above ends halfway, and with it the face.
      const hasCorner = (dx: number): boolean => near(0, -1) === '.' && near(dx, -1) === 'x';
      place(hasCorner(-1) ? 'i' : hasCorner(1) ? 'j' : 'y');
    } else if (symbol === '.' && !'x'.includes(near(0, -1)) && !'x'.includes(near(0, 1))) {
      // The rock face starts right at the rim, so the rim beside it shows a piece of it.
      const isTop = (dx: number): boolean => near(dx, 0) === 'x' && near(dx, -1) !== 'x';
      if (isTop(1) && near(-1, 0) !== 'x') place('k');
      else if (isTop(-1) && near(1, 0) !== 'x') place('l');
    }
  });
  shaped.forEach(([column, row, symbol]) => {
    terrain.set(column, row, symbol);
  });
}
