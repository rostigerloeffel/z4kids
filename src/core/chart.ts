import type { Area, Place, Point } from './place';
import type { GameState, SimulationConfig } from './state';

/** The map is drawn in squares of this many tiles. Saved games count in them. */
export const SQUARE_TILES = 2;
/** What a square looks like in a line of `GameState.charted`. */
const SEEN = '#';
const BLANK = '.';

/** Draws whatever the player sees into the map. Nobody can draw in the dark. */
export function drawChart(state: GameState, place: Place, { sight }: Pick<SimulationConfig, 'sight'>): GameState {
  const scene = place.scenes[state.scene];
  const isDark = place.dark.includes(state.scene) && !state.lit.includes(state.scene);
  if (!scene || isDark) return state;
  const { x, y, width, height } = viewOf(state.player, scene, sight);
  const size = SQUARE_TILES * place.tileSize;
  const [left, right] = [Math.round(x / size), Math.round((x + width) / size)];
  const [top, bottom] = [Math.round(y / size), Math.round((y + height) / size)];

  const lines = state.charted[state.place] ?? [];
  const isSeen = (line = ''): boolean => line.length >= right && !line.slice(left, right).includes(BLANK);
  const rows = Array.from({ length: bottom - top }, (_, index) => top + index);
  if (rows.every((row) => isSeen(lines[row]))) return state;

  const next = Array.from({ length: Math.max(lines.length, bottom) }, (_, row) => {
    const line = lines[row] ?? '';
    return row < top || row >= bottom
      ? line
      : line.slice(0, left).padEnd(left, BLANK) + SEEN.repeat(right - left) + line.slice(right);
  });
  return { ...state, charted: { ...state.charted, [state.place]: next } };
}

/** Is this tile drawn in the map of its place? */
export function isCharted(lines: readonly string[] | undefined, column: number, row: number): boolean {
  return lines?.[Math.floor(row / SQUARE_TILES)]?.[Math.floor(column / SQUARE_TILES)] === SEEN;
}

/** The section of the scene around the player that fits on a screen. */
function viewOf(player: Point, scene: Area, sight: Pick<Area, 'width' | 'height'>): Area {
  const width = Math.min(sight.width, scene.width);
  const height = Math.min(sight.height, scene.height);
  const within = (center: number, length: number, start: number, whole: number): number =>
    Math.max(start, Math.min(start + whole - length, center - length / 2));
  return {
    x: within(player.x, width, scene.x, scene.width),
    y: within(player.y, height, scene.y, scene.height),
    width,
    height,
  };
}
