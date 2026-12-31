import { DIRECTIONS, touches, type Place, type Quest } from './place';
import { receive } from './puzzle';
import { collectors } from './reach';
import { headingTo } from './roaming';
import type { GameState, PlayerCommand, SimulationConfig, StepResult, Talk } from './state';

/** Index of the villager in front of the player, otherwise -1. */
export function villagerAhead(
  { player, villagers }: Pick<GameState, 'player' | 'villagers'>,
  { talk }: Pick<SimulationConfig, 'talk'>,
): number {
  const { x: dx, y: dy } = DIRECTIONS[player.facing];
  return villagers.findIndex((position) => {
    const [x, y] = [position.x - player.x, position.y - player.y];
    const ahead = x * dx + y * dy;
    const aside = Math.abs(x * dy) + Math.abs(y * dx);
    return ahead > 0 && ahead <= talk.reach && aside <= talk.width / 2;
  });
}

export function startTalk(
  state: GameState,
  villager: number,
  config: SimulationConfig,
  place: Place,
): StepResult {
  const { id, quest } = place.villagers[villager] ?? {};
  const isHelped = id !== undefined && state.helped.includes(id);
  const part = isHelped ? 'after' : quest ? 'ask' : 'greet';
  return {
    state: {
      ...state,
      player: { ...state.player, moving: false, pushing: 0 },
      // It is polite to look at each other.
      villagers: state.villagers.map((other, index) =>
        index === villager ? { ...other, facing: headingTo(other, state.player) } : other,
      ),
      talk: { villager, part, remaining: config.talk.holdSeconds },
    },
    events: [{ type: 'talk-started', part }],
  };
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
  const { id, quest } = place.villagers[talk.villager] ?? {};
  const position = state.villagers[talk.villager];
  if (id === undefined || !position || !quest || talk.part !== 'ask' || !canSolve(state, quest)) {
    return { state: { ...state, talk: undefined }, events: [] };
  }
  const { kind, amount, reward } = quest;
  const given = {
    ...state,
    bag: { ...state.bag, [kind]: (state.bag[kind] ?? 0) - amount },
    helped: [...state.helped, id],
    talk: { ...talk, part: 'thanks' as const, remaining: config.talk.holdSeconds },
  };
  return {
    state: receive(given, reward),
    events: [{ type: 'quest-solved', at: { x: position.x, y: position.y }, reward }],
  };
}

function canSolve({ bag }: Pick<GameState, 'bag'>, { kind, amount }: Quest): boolean {
  return (bag[kind] ?? 0) >= amount;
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
