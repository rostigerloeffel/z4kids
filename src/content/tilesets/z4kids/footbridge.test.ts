import { describe, expect, it } from 'vitest';
import { FOOTBRIDGE_BANKS, FOOTBRIDGE_EDGE, FOOTBRIDGE_FRAMES, FOOTBRIDGE_HALF_EDGES, FOOTBRIDGE_OUTLINES } from '.';
import { footbridgePieces, type FootbridgePiece } from './footbridge';

/** `H` footbridge, `x` abyss, `.` floor, `#` rock. */
function pieces(plan: readonly string[]): FootbridgePiece[] {
  const is = (symbols: string) => ([column, row]: readonly [number, number]): boolean =>
    symbols.includes(plan[row]?.[column] ?? '#');
  return plan.flatMap((line, row) =>
    Array.from(line).flatMap((symbol, column) =>
      symbol === 'H' ? footbridgePieces([column, row], is('H'), is('Hx'), is('Hx#')) : [],
    ),
  );
}

describe('footbridgePieces', () => {
  it('reaches onto the banks in the north and south', () => {
    const frames = pieces(['...', 'xHx', '...']);
    expect(frames).toContainEqual({ tile: [1, 0], frame: FOOTBRIDGE_BANKS.north + 1 });
    expect(frames).toContainEqual({ tile: [1, 2], frame: FOOTBRIDGE_BANKS.south + 1 });
    expect(frames).toContainEqual({ tile: [1, 1], frame: FOOTBRIDGE_OUTLINES.west });
    expect(frames).toContainEqual({ tile: [1, 1], frame: FOOTBRIDGE_OUTLINES.east });
  });

  it('reaches onto the banks in the west and east and closes the face below', () => {
    const frames = pieces(['.x.', '.H.', '.x.']);
    expect(frames).toContainEqual({ tile: [0, 1], frame: FOOTBRIDGE_BANKS.west + 2 });
    expect(frames).toContainEqual({ tile: [2, 1], frame: FOOTBRIDGE_BANKS.east + 2 });
    expect(frames).toContainEqual({ tile: [0, 2], frame: FOOTBRIDGE_HALF_EDGES.west });
    expect(frames).toContainEqual({ tile: [1, 2], frame: FOOTBRIDGE_EDGE });
    expect(frames).toContainEqual({ tile: [2, 2], frame: FOOTBRIDGE_HALF_EDGES.east });
  });

  it('shows only its stones between other tiles of the bridge', () => {
    const middle = pieces(['#H#', 'HHH', '#H#']).filter(({ tile }) => tile.join() === '1,1');
    expect(middle).toEqual([{ tile: [1, 1], frame: FOOTBRIDGE_FRAMES[1][1] }]);
  });

  it('puts no stones on rock', () => {
    expect(pieces(['###', '#H#', '###'])).toHaveLength(1);
  });
});
