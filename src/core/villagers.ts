import { DIRECTIONS, touches, type Place, type Quest } from './place';
import { receive } from './puzzle';
import type { GameState, PlayerCommand, SimulationConfig, StepResult, Talk } from './state';

/** Nummer des Bewohners, der vor der Figur steht, sonst -1. */
export function villagerAhead(
  { player }: Pick<GameState, 'player'>,
  { talk }: Pick<SimulationConfig, 'talk'>,
  { villagers }: Pick<Place, 'villagers'>,
): number {
  const { x: dx, y: dy } = DIRECTIONS[player.facing];
  return villagers.findIndex(({ position }) => {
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
      talk: { villager, part, remaining: config.talk.holdSeconds },
    },
    events: [{ type: 'talk-started', part }],
  };
}

/** Ein Tastendruck geht weiter: Wer alles dabei hat, übergibt es nach der Bitte. */
export function continueTalk(
  state: GameState,
  talk: Talk,
  command: PlayerCommand,
  config: SimulationConfig,
  place: Place,
  stepSeconds: number,
): StepResult {
  if (talk.remaining > 0 || !command.attack) {
    const remaining = Math.max(0, talk.remaining - stepSeconds);
    return { state: { ...state, talk: { ...talk, remaining } }, events: [] };
  }
  const { id, quest, position } = place.villagers[talk.villager] ?? {};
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
    events: [{ type: 'quest-solved', at: position, reward }],
  };
}

function canSolve({ bag }: Pick<GameState, 'bag'>, { kind, amount }: Quest): boolean {
  return (bag[kind] ?? 0) >= amount;
}

/** Mitbringsel lassen sich auch aufheben, bevor jemand danach gefragt hat. */
export function collectGoods(state: GameState, config: SimulationConfig, place: Place): StepResult {
  const taken = state.taken[state.place] ?? [];
  const found = place.goods.flatMap(({ kind, position }, index) =>
    !taken.includes(index) && touches(state.player, config.playerSize, position, place.tileSize)
      ? [{ kind, position, index }]
      : [],
  );
  if (found.length === 0) return { state, events: [] };
  const bag = { ...state.bag };
  for (const { kind } of found) bag[kind] = (bag[kind] ?? 0) + 1;
  return {
    state: {
      ...state,
      bag,
      taken: { ...state.taken, [state.place]: [...taken, ...found.map(({ index }) => index)] },
    },
    events: found.map(({ kind, position }) => ({ type: 'goods-collected', at: position, kind })),
  };
}
