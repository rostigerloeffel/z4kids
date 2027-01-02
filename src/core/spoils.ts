import type { Place, Point, Spot } from './place';
import type { GameState, SimulationConfig, StepResult } from './state';
import { isWithin } from './reach';

type Progress = Pick<GameState, 'deeds' | 'trophies'>;

/** So close to its middle the portal takes the player along. Whoever only brushes the rim stays. */
const PORTAL_REACH = 8;

export interface Portal extends Point {
  readonly exit: Spot;
}

/** Hearts of defeated bosses that nobody has picked up yet. They wait forever. */
export function heartsIn({ monsters }: Pick<Place, 'monsters'>, { deeds, trophies }: Progress): (Point & { readonly deed: string })[] {
  return monsters.flatMap(({ deed, spoils }) =>
    spoils && deed !== undefined && deeds.includes(deed) && !trophies.includes(deed) ? [{ ...spoils.heart, deed }] : [],
  );
}

/** They only open once the heart is taken, so that nobody leaves without it, and stay open. */
export function portalsIn({ monsters }: Pick<Place, 'monsters'>, { trophies }: Pick<GameState, 'trophies'>): Portal[] {
  return monsters.flatMap(({ deed, spoils }) =>
    spoils && deed !== undefined && trophies.includes(deed) ? [{ ...spoils.portal, exit: spoils.exit }] : [],
  );
}

/** What the player could have got by now. For games from before there were hearts for it. */
export function trophiesFor(deeds: readonly string[], { places }: Pick<SimulationConfig, 'places'>): string[] {
  return Object.values(places).flatMap((place) =>
    (place?.monsters ?? []).flatMap(({ deed, spoils }) => (spoils && deed !== undefined && deeds.includes(deed) ? [deed] : [])),
  );
}

/** One more heart for good. Heals the player completely as well. */
export function collectHearts(state: GameState, config: SimulationConfig, place: Place): StepResult {
  const found = heartsIn(place, state).filter((heart) => isWithin(config.coinReach, state, heart));
  if (found.length === 0) return { state, events: [] };
  const maxHealth = state.player.maxHealth + 2 * found.length;
  const next = {
    ...state,
    trophies: [...state.trophies, ...found.map(({ deed }) => deed)],
    player: { ...state.player, maxHealth, health: maxHealth },
  };
  const opened = portalsIn(place, { trophies: found.map(({ deed }) => deed) });
  return {
    state: next,
    events: [
      ...found.map(({ x, y }) => ({ type: 'trophy-collected', at: { x, y } }) as const),
      ...opened.map(({ x, y }) => ({ type: 'portal-opened', at: { x, y } }) as const),
    ],
  };
}

/** Where the portal leads on which the player stands. */
export function portalExit(state: GameState, place: Place): Spot | undefined {
  const { x, y } = state.player;
  return portalsIn(place, state).find((portal) => Math.hypot(portal.x - x, portal.y - y) <= PORTAL_REACH)?.exit;
}
