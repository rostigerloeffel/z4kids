import { noise2, type Terrain, type Tile } from './terrain';

/** Length of a bay in tiles. */
const BAY = 3.2;
const SIDES: readonly Tile[] = [[1, 0], [-1, 0], [0, 1], [0, -1]];
const CORNERS: readonly Tile[] = [[1, 1], [-1, 1], [1, -1], [-1, -1]];
/** How far a bay reaches inland at most. */
const PASSES = 3;

/**
 * Coasts, rivers and lakes are planned with simple lines. Waves and floods have eaten bays into
 * them: water spreads onto the land, sand onto the grass. `isKept` protects everything that stands
 * at the shore. Roads and with them the bridges keep their distance, too.
 */
export function roughenShores(terrain: Terrain, isKept: (tile: Tile) => boolean): void {
  for (let pass = 0; pass < PASSES; pass++) {
    spread(terrain, '~', '.s', pass, isKept);
    spread(terrain, 's', '.', pass, isKept);
  }
}

function spread(
  terrain: Terrain,
  source: string,
  onto: string,
  pass: number,
  isKept: (tile: Tile) => boolean,
): void {
  const seed = source === '~' ? 3 : 8;
  const flooded: Tile[] = [];
  terrain.each((column, row, symbol) => {
    if (!onto.includes(symbol) || isKept([column, row])) return;
    const isSource = ([dx, dy]: Tile): boolean => terrain.at(column + dx, row + dy) === source;
    // Three neighbors at least, so that a bay tapers off instead of ending like a battlement.
    if (!SIDES.some(isSource) || [...SIDES, ...CORNERS].filter(isSource).length < 3) return;
    if (noise2(column / BAY, row / BAY, seed) < 0.42 + 0.12 * pass) return;
    for (let r = row - 2; r <= row + 2; r++) {
      for (let c = column - 2; c <= column + 2; c++) {
        if (terrain.isRoad(c, r) || terrain.isCliff(c, r) || terrain.at(c, r) === 'p') return;
      }
    }
    flooded.push([column, row]);
  });
  flooded.forEach(([column, row]) => {
    terrain.set(column, row, source);
  });
}
