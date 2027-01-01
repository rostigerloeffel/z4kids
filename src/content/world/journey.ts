import { storyIn } from '../story';
import { PLACES } from './index';
import { travel, type Journey, type Limits } from './solver';

/** What has happened at the feast, before the world lies open. */
const PROLOGUE = ['hide', 'curse', 'funkel', 'mila'];

/** Steps of the story that happen on entering a place. */
export const VISITS = storyIn(PLACES).visits ?? [];

/**
 * The whole world as it can be played after the prologue, from the house of the herbalist.
 * The start itself is no measure: nobody gets back into the castle that way. Only the tests use it.
 * Playing takes long and nobody changes a journey, so each one is played only once per test file.
 */
export function explore({ ignored = [], brought = [] }: Omit<Limits, 'visits' | 'deeds'> = {}): Journey {
  const limits = { ignored: [...new Set(ignored)].sort(), brought: [...new Set(brought)].sort() };
  const id = JSON.stringify(limits);
  const journey = journeys.get(id) ?? play(limits);
  journeys.set(id, journey);
  return journey;
}

const journeys = new Map<string, Journey>();

function play(limits: Omit<Limits, 'visits' | 'deeds'>): Journey {
  const mila = PLACES['herb-house']?.villagers.find(({ id }) => id === 'mila');
  if (!mila) throw new Error('Nobody tells what to do after the feast.');
  const { x, y } = mila.position;
  return travel(PLACES, { place: 'herb-house', position: { x, y: y + 16 } }, { ...limits, visits: VISITS, deeds: PROLOGUE });
}
