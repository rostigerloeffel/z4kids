import { isInCombat } from './combat';
import { isMet } from './deeds';
import type { Chapter, GameState, PlayerCommand, SimulationConfig, StepResult, Story, Tale } from './state';

const EPILOGUE = 'epilogue';

/** What comes next. It follows from what the player has found and done. */
export function currentChapter(
  state: Pick<GameState, 'gear' | 'bag' | 'pulled' | 'deeds'>,
  story: Story,
): Chapter | undefined {
  return story.chapters.find(({ goal }) => !isMet(goal, state));
}

/** Tells every new chapter once, and after loading a game what is to be done. Never in the middle of a fight. */
export function tellStory(state: GameState, { story, talk }: SimulationConfig, stepSeconds: number): StepResult {
  if (!story) return { state, events: [] };
  const chapter = currentChapter(state, story);
  const id = chapter?.id ?? EPILOGUE;
  // A thought is not remembered as told, the companion still has to introduce itself.
  const isThought = chapter?.isThought ?? false;
  if ((state.told === id || isThought) && state.isReminded) return { state, events: [] };
  const isBusy = state.player.action !== undefined || state.player.carrying !== undefined || state.fishing !== undefined || isInCombat(state);
  const quiet = isBusy ? 0 : state.quiet + stepSeconds;
  if (quiet < story.quietSeconds) return { state: { ...state, quiet }, events: [] };
  const lines = chapter?.lines ?? story.epilogue;
  // Before the companion turns up, nobody tells anything.
  if (lines.length === 0) return { state, events: [] };
  const intro = state.told === undefined && !isThought ? story.intro : [];
  return {
    state: {
      ...state,
      player: { ...state.player, moving: false, pushing: 0 },
      quiet: 0,
      told: isThought ? state.told : id,
      isReminded: true,
      talk: { part: 'tale', lines: state.told === id ? lines.slice(-1) : [...intro, ...lines], remaining: talk.holdSeconds },
    },
    events: [{ type: 'talk-started', part: 'tale' }],
  };
}

export function continueTale(
  state: GameState,
  tale: Tale,
  command: PlayerCommand,
  { talk }: SimulationConfig,
  stepSeconds: number,
): StepResult {
  if (tale.remaining > 0 || !command.use) {
    return { state: { ...state, talk: { ...tale, remaining: Math.max(0, tale.remaining - stepSeconds) } }, events: [] };
  }
  const lines = tale.lines.slice(1);
  if (lines.length === 0) return { state: { ...state, talk: undefined }, events: [] };
  return {
    state: { ...state, talk: { ...tale, lines, remaining: talk.holdSeconds } },
    events: [{ type: 'talk-started', part: 'tale' }],
  };
}
