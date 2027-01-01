import { carriedGoods, giveGoods, givePresent, sellBasket } from './collecting';
import { addDeed, isAsking, isMet, isStone, isThere } from './deeds';
import { touches, type Place } from './place';
import { receive } from './puzzle';
import { collectors, isAhead } from './reach';
import { headingTo } from './roaming';
import type { GameState, PlayerCommand, SimulationConfig, StepResult, Talk } from './state';

/** Index of the villager in front of the player, otherwise -1. */
export function villagerAhead(state: GameState, { talk, places }: Pick<SimulationConfig, 'talk' | 'places'>): number {
  const { player, villagers } = state;
  return villagers.findIndex((position, index) => {
    const villager = places[state.place]?.villagers[index];
    return villager !== undefined && isThere(villager, state) && isAhead(player, position, talk);
  });
}

export function startTalk(
  state: GameState,
  villager: number,
  config: SimulationConfig,
  place: Place,
): StepResult {
  const person = place.villagers[villager];
  const { id, encounters = [] } = person ?? {};
  const isFrozen = person !== undefined && isStone(person, state);
  const encounter = encounters.find(
    ({ deed, needs }) => !state.deeds.includes(deed) && needs.every((need) => isMet(need, state)),
  );
  if (encounter || isFrozen) {
    const { x, y } = state.villagers[villager] ?? state.player;
    const talk = { villager, remaining: config.talk.holdSeconds };
    const looking = facePlayer(state, villager);
    if (!encounter) {
      return { state: { ...state, player: looking.player, talk: { ...talk, part: 'stone' } }, events: [{ type: 'talk-started', part: 'stone' }] };
    }
    const { deed } = encounter;
    return {
      state: addDeed({ ...looking, talk: { ...talk, part: 'deed', deed } }, deed),
      events: [
        { type: 'deed-done', deed, at: { x, y }, how: isFrozen ? 'wake' : 'talk' },
        { type: 'talk-started', part: 'deed' },
      ],
    };
  }
  if (person?.trade) {
    const looking = facePlayer(state, villager);
    const traded = sellBasket(looking, villager, person.trade, config) ?? givePresent(looking, villager, person.trade, config);
    if (traded) return traded;
  }
  const isHelped = id !== undefined && state.helped.includes(id);
  const part = isHelped ? 'after' : person && isAsking(person, state) ? 'ask' : 'greet';
  return {
    state: {
      ...facePlayer(state, villager),
      talk: { villager, part, remaining: config.talk.holdSeconds },
    },
    events: [{ type: 'talk-started', part }],
  };
}

/** It is polite to look at each other. */
function facePlayer(state: GameState, villager: number): GameState {
  return {
    ...state,
    player: { ...state.player, moving: false, pushing: 0 },
    villagers: state.villagers.map((other, index) =>
      index === villager ? { ...other, facing: headingTo(other, state.player) } : other,
    ),
  };
}

/** A new text stays for a moment, so that nobody skips it with the same press. */
export function holdTalk(state: GameState, { talk: { holdSeconds } }: Pick<SimulationConfig, 'talk'>): GameState {
  return state.talk ? { ...state, talk: { ...state.talk, remaining: holdSeconds } } : state;
}

/** One key press continues. Whoever carries everything hands it over after the request. */
export function continueTalk(
  state: GameState,
  talk: Talk,
  command: PlayerCommand,
  config: SimulationConfig,
  place: Place,
  stepSeconds: number,
): StepResult {
  if (talk.remaining > 0 || !command.use) {
    const remaining = Math.max(0, talk.remaining - stepSeconds);
    return { state: { ...state, talk: { ...talk, remaining } }, events: [] };
  }
  const { id, quest, trade, encounters = [] } = place.villagers[talk.villager] ?? {};
  const page = (talk.page ?? 0) + 1;
  const pages = talk.part === 'deed' ? encounters.find(({ deed }) => deed === talk.deed)?.pages : undefined;
  if (pages !== undefined && page < pages) {
    return {
      state: { ...state, talk: { ...talk, page, remaining: config.talk.holdSeconds } },
      events: [{ type: 'talk-started', part: 'deed' }],
    };
  }
  const present = trade && talk.part === 'sale' ? givePresent(state, talk.villager, trade, config) : undefined;
  if (present) return present;
  const position = state.villagers[talk.villager];
  if (id === undefined || !position || !quest || talk.part !== 'ask' || carriedGoods(state, quest.kind, config) < quest.amount) {
    return { state: { ...state, talk: undefined }, events: [] };
  }
  const { kind, amount, reward } = quest;
  const given = {
    ...giveGoods(state, kind, amount, config),
    helped: [...state.helped, id],
    talk: { ...talk, part: 'thanks' as const, remaining: config.talk.holdSeconds },
  };
  return {
    state: receive(given, reward),
    events: [{ type: 'quest-solved', at: { x: position.x, y: position.y }, reward }],
  };
}

/** Goods can be picked up before anyone has asked for them. */
export function collectGoods(state: GameState, config: SimulationConfig, place: Place): StepResult {
  const taken = state.taken[state.place] ?? [];
  const found = place.goods.flatMap(({ kind, position }, index) =>
    !taken.includes(index) &&
    collectors(state).some((hand) => touches(hand, config.playerSize, position, place.tileSize))
      ? [{ kind, position, index }]
      : [],
  );
  if (found.length === 0) return { state, events: [] };
  const bag = { ...state.bag };
  let next = state;
  for (const { kind } of found) {
    // A key is for the doors of this place, nobody asks for it.
    if (kind === 'key') next = receive(next, { kind });
    else bag[kind] = (bag[kind] ?? 0) + 1;
  }
  return {
    state: {
      ...next,
      bag,
      taken: { ...state.taken, [state.place]: [...taken, ...found.map(({ index }) => index)] },
    },
    events: found.map(({ kind, position }) => ({ type: 'goods-collected', at: position, kind })),
  };
}
