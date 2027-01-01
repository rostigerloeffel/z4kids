import { chestTiles, sceneAt, type GearKind, type Place, type Point } from '../../core/place';
import { center, groundOf, isCollected, key, near, shoresOf, tileOf, type Journey, type Limits } from './solver';

/** Something the player sees but only gets to with a certain gear. */
export interface Promised {
  readonly place: string;
  readonly scene: string;
  readonly what: 'chest' | 'door' | 'coins' | 'water' | 'insects';
}

/** A single coin is no promise. */
const HEAP = 3;

type Places = Readonly<Partial<Record<string, Place>>>;

/**
 * Chests and doors in scenes that can be entered without the gear, while they themselves stay out of
 * reach until it is found. What lies on an island counts for bow, boomerang and hook, although the
 * ice that comes later leads there as well. The rod and the net open nothing, their promise is the water
 * where fish live and the insects themselves. Only the tests use it.
 */
export function promisesOf(
  places: Places,
  names: Readonly<Partial<Record<string, readonly string[]>>>,
  gear: GearKind,
  /** The world with all gear. */
  everything: Journey,
  explore: (limits: Omit<Limits, 'visits' | 'deeds'>) => Journey,
): Promised[] {
  const without = explore({ ignored: [gear] });
  if (gear === 'rod') {
    return Object.entries(places).flatMap(([id, place]) =>
      (place?.catches ?? []).flatMap((table, scene): Promised[] => {
        const isSeen = place && table.length > 0 && shoresOf(place, scene, without.reached.get(id) ?? new Set()).length > 0;
        return isSeen ? [{ place: id, scene: names[id]?.[scene] ?? '', what: 'water' }] : [];
      }),
    );
  }
  if (gear === 'net') {
    return Object.entries(places).flatMap(([id, place]) =>
      (place?.insects ?? []).flatMap((table, scene): Promised[] => {
        const isSeen = place && table.length > 0 && groundOf(place, scene, without.reached.get(id) ?? new Set()).length > 0;
        return isSeen ? [{ place: id, scene: names[id]?.[scene] ?? '', what: 'insects' }] : [];
      }),
    );
  }
  // With everything else at hand, so that only what really waits for this gear counts.
  const missing = [gear, ...(gear === 'boomerang' || gear === 'bow' ? (['ice', 'hook'] as const) : gear === 'hook' ? (['ice'] as const) : [])];
  const others = [...everything.gear].filter((kind) => !missing.some((other) => other === kind));
  const lacking = explore({ ignored: missing, brought: others });
  return Object.entries(places).flatMap(([id, place]) => {
    if (!place) return [];
    const entered = new Set(
      [...(without.reached.get(id) ?? [])].map((tile) => {
        const [column = 0, row = 0] = tile.split(',').map(Number);
        return sceneAt(place, center(place, [column, row]));
      }),
    );
    const promise = (what: Promised['what'], at: Point, isOpen: (journey: Journey) => boolean): Promised[] => {
      const scene = sceneAt(place, at);
      if (!entered.has(scene) || isOpen(lacking) || !isOpen(everything)) return [];
      return [{ place: id, scene: names[id]?.[scene] ?? '', what }];
    };
    const touches = (journey: Journey, points: readonly Point[]): boolean =>
      points
        .flatMap((point) => near(tileOf(place, point)))
        .some((tile) => journey.reached.get(id)?.has(key(tile)));
    const heaps = place.scenes.flatMap((_, scene) => {
      const coins = place.coins.filter((coin) => sceneAt(place, coin) === scene);
      const isOpen = (journey: Journey, coin: Point): boolean =>
        isCollected(place, coin, journey.reached.get(id) ?? new Set(), journey.gear);
      const waiting = coins.filter((coin) => !isOpen(lacking, coin));
      const [first] = waiting;
      return waiting.length >= HEAP && first ? promise('coins', first, (journey) => isOpen(journey, first)) : [];
    });
    return [
      ...heaps,
      ...place.chests.flatMap((chest) =>
        promise('chest', chest.position, (journey) => touches(journey, chestTiles(chest, place.tileSize))),
      ),
      ...place.doors.flatMap(({ trigger, target }) => {
        const at = { x: trigger.x + trigger.width / 2, y: trigger.y + trigger.height / 2 };
        // Whoever has been behind it from the other side already knows it.
        return promise('door', at, (journey) => journey.reached.has(target.place) && touches(journey, [at]));
      }),
    ];
  });
}
