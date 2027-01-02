import { DIRECTIONS, type Direction, type Place, type Point } from '../../core/place';
import type { Frame } from './frame';

/** The picture turns to a post a few steps before the hook reaches it. */
const EARLY_TILES = 2;
/** So far beside the line to a post it still counts. */
const ASIDE_TILES = 1.5;
/** What stays visible beyond a post. At the top there are also the hearts and the upper half of the post. */
const MARGIN = { top: 44, other: 20 };
/** What always stays visible around the hero. */
const HERO_MARGIN = 20;

interface Viewer extends Point {
  readonly facing: Direction;
}

/** The post on the other side of a gap that the hero could go for. Nobody who turns away from it looks there. */
export function postAcross(place: Place, hero: Viewer, hookRange: number): Point | undefined {
  const { tileSize } = place;
  const look = DIRECTIONS[hero.facing];
  const found = place.posts.flatMap((post) =>
    Object.values(DIRECTIONS).flatMap((way) => {
      const [x, y] = [post.x - hero.x, post.y - hero.y];
      const distance = x * way.x + y * way.y;
      const aside = Math.abs(x * way.y) + Math.abs(y * way.x);
      const lookShare = look.x * way.x + look.y * way.y;
      if (lookShare < 0 || distance <= 0 || distance > hookRange + EARLY_TILES * tileSize || aside > ASIDE_TILES * tileSize) return [];
      return crossesGap(place, post, way, distance) ? [{ post, rank: distance - lookShare * hookRange }] : [];
    }),
  );
  return found.sort((one, other) => one.rank - other.rank)[0]?.post;
}

/** Only water or chasm and floor lie in front of the post, no wall. */
function crossesGap({ tileSize, low, solid }: Place, post: Point, way: Point, distance: number): boolean {
  const tiles = Array.from({ length: Math.max(0, Math.round(distance / tileSize) - 1) }, (_, index) => ({
    column: Math.floor(post.x / tileSize) - way.x * (index + 1),
    row: Math.floor(post.y / tileSize) - way.y * (index + 1),
  }));
  const isLow = ({ column, row }: (typeof tiles)[number]): boolean => low[row]?.[column] === true;
  return tiles.some(isLow) && tiles.every((tile) => isLow(tile) || solid[tile.row]?.[tile.column] === false);
}

/** How far the picture has to move away from the hero until the target is in it, too. */
export function leanTo(hero: Point, target: Point, { width, height, zoom, coveredBottom, buttonsBottom }: Frame): Point {
  const half = { x: width / zoom / 2, y: (height - coveredBottom - buttonsBottom) / zoom / 2 };
  const lean = (way: number, room: number, margin: number): number =>
    Math.sign(way) * Math.min(Math.max(0, Math.abs(way) - room + margin), Math.max(0, room - HERO_MARGIN));
  const [x, y] = [target.x - hero.x, target.y - hero.y];
  return { x: lean(x, half.x, MARGIN.other), y: lean(y, half.y, y < 0 ? MARGIN.top : MARGIN.other) };
}
