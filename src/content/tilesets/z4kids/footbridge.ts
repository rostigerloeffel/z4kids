import { FOOTBRIDGE_BANKS, FOOTBRIDGE_EDGE, FOOTBRIDGE_FRAMES, FOOTBRIDGE_HALF_EDGES, FOOTBRIDGE_OUTLINES } from '.';

type Tile = readonly [column: number, row: number];

/** A picture from the sheet of the cave. */
export interface FootbridgePiece {
  readonly tile: Tile;
  readonly frame: number;
}

const SIDES = [
  { dx: 0, dy: -1, bank: FOOTBRIDGE_BANKS.north, outline: FOOTBRIDGE_OUTLINES.north },
  { dx: 0, dy: 1, bank: FOOTBRIDGE_BANKS.south },
  { dx: -1, dy: 0, bank: FOOTBRIDGE_BANKS.west, outline: FOOTBRIDGE_OUTLINES.west, half: FOOTBRIDGE_HALF_EDGES.west },
  { dx: 1, dy: 0, bank: FOOTBRIDGE_BANKS.east, outline: FOOTBRIDGE_OUTLINES.east, half: FOOTBRIDGE_HALF_EDGES.east },
] as const;

/**
 * Everything one tile of a footbridge shows: its stones, an outline beside the abyss, the face below it and
 * the stones with which the path runs out on the bank.
 */
export function footbridgePieces(
  [column, row]: Tile,
  isBridge: (tile: Tile) => boolean,
  isPit: (tile: Tile) => boolean,
  isSolid: (tile: Tile) => boolean,
): FootbridgePiece[] {
  const pieces: FootbridgePiece[] = [{ tile: [column, row], frame: FOOTBRIDGE_FRAMES[row & 1 ? 1 : 0][column & 1 ? 1 : 0] }];
  for (const side of SIDES) {
    const beside: Tile = [column + side.dx, row + side.dy];
    if (isBridge(beside)) continue;
    if (isPit(beside)) {
      if ('outline' in side) pieces.push({ tile: [column, row], frame: side.outline });
      // The lower edge hangs over the abyss.
      else pieces.push({ tile: beside, frame: FOOTBRIDGE_EDGE });
    } else if (!isSolid(beside)) {
      pieces.push({ tile: beside, frame: side.bank + 2 * (beside[1] & 1) + (beside[0] & 1) });
      const corner: Tile = [beside[0], beside[1] + 1];
      if ('half' in side && isPit([column, row + 1]) && !isBridge([column, row + 1]) && !isPit(corner) && !isSolid(corner)) {
        pieces.push({ tile: corner, frame: side.half });
      }
    }
  }
  return pieces;
}
