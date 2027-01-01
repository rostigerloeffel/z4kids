import { describe, expect, it } from 'vitest';
import { isStone } from '../core/deeds';
import { findWay, pointAhead } from '../core/guide';
import { sceneAt, type GearKind, type ObstacleKind } from '../core/place';
import { createInitialState } from '../core/simulation';
import { BALANCING } from './balancing';
import { isStoryLine, storyIn } from './story';
import { PLACES, START } from './world';
import { explore } from './world/journey';
import { travel } from './world/solver';

const story = storyIn(PLACES);
const visits = story.visits ?? [];
const config = { ...BALANCING, places: PLACES, start: START, story };
const finds = story.chapters.flatMap(({ goal }) => (goal.by === 'gear' ? [goal.gear] : []));
const everything = explore();
const TOOLS: Readonly<Record<ObstacleKind, GearKind>> = { boulder: 'bombs', boards: 'bombs', peg: 'hammer', 'notched-tree': 'axe' };

describe('Main thread', () => {
  it.each(story.chapters.map((chapter, index) => ({ id: chapter.id, chapter, before: story.chapters.slice(0, index) })))(
    '$id is possible with nothing but the finds before it',
    ({ chapter: { goal }, before }) => {
      const known = before.flatMap((other) => (other.goal.by === 'gear' ? [other.goal.gear] : []));
      const own = goal.by === 'gear' ? [goal.gear] : [];
      const ignored = [...everything.gear].filter((kind) => kind !== 'sword' && ![...known, ...own].includes(kind));
      const { gear, goods, deeds } = (before.some(({ id }) => id === 'mila') ? explore({ ignored }) : travel(PLACES, START, { visits, ignored }));
      if (goal.by === 'gear') expect([...gear]).toContain(goal.gear);
      if (goal.by === 'goods') expect([...goods]).toContain(goal.kind);
      if (goal.by === 'deed') expect([...deeds]).toContain(goal.deed);
    },
    30_000,
  );

  it('knows every deed of the world', () => {
    const all = Object.values(PLACES).flatMap((place) => [
      ...(place?.monsters ?? []).flatMap(({ deed }) => (deed === undefined ? [] : [deed])),
      ...(place?.villagers ?? []).flatMap(({ encounters = [] }) => encounters.map(({ deed }) => deed)),
      ...visits.map(({ deed }) => deed),
    ]);
    expect([...everything.deeds].sort()).toEqual([...new Set(all)].sort());
  });

  it('ends at the feast with everybody awake', () => {
    const state = { ...createInitialState(config), deeds: [...everything.deeds], bag: { heartleaf: 1, fireflower: 1, springdrop: 1 } };
    const frozen = Object.values(PLACES).flatMap((place) => (place?.villagers ?? []).filter((villager) => isStone(villager, state)));
    expect(frozen).toEqual([]);
    expect(story.chapters.at(-1)?.place).toBe('castle');
  });

  it.each(story.chapters)('the companion finds the way to $id', (chapter) => {
    const earlier = story.chapters.slice(0, story.chapters.indexOf(chapter));
    const before = finds.filter((gear) => earlier.some(({ goal }) => goal.by === 'gear' && goal.gear === gear));
    const deeds = earlier.flatMap(({ goal }) => (goal.by === 'deed' ? [goal.deed] : []));
    const first = createInitialState(config);
    // Out of the castle, once the secret passage has closed.
    const start = deeds.includes('mila') ? { ...first, place: 'overworld', player: { ...first.player, x: 872, y: 600 }, deeds } : { ...first, deeds };
    const way = findWay(chapter, start, config);
    let state = start;
    // Follows the companion, opens what is in the way and only takes tools found before.
    for (let i = 0; i < 2000; i++) {
      const place = PLACES[state.place];
      const next = pointAhead(way, state, config, 1);
      if (!place || !next) break;
      const isThere = state.place === chapter.place && Math.hypot(next.x - chapter.position.x, next.y - chapter.position.y) < 1;
      if (isThere) return;
      const obstacle = place.obstacles.find(({ opens }) => opens.some(({ x, y }) => x === next.x && y === next.y));
      if (obstacle) expect(before, `${state.place} ${String(next.x / 16)},${String(next.y / 16)}`).toContain(TOOLS[obstacle.kind]);
      const door = place.doors.find(({ trigger, direction }) => {
        const isIn = Math.floor((trigger.x + trigger.width / 2) / 16) === Math.floor(state.player.x / 16) &&
          Math.floor((trigger.y + trigger.height / 2) / 16) === Math.floor(state.player.y / 16);
        const ahead = direction === 'up' ? next.y < state.player.y : next.y > state.player.y;
        return isIn && ahead && next.x === state.player.x;
      });
      const isThrough = door && (way.distances.get(door.target.place)?.[Math.floor(door.target.position.y / 16)]?.[Math.floor(door.target.position.x / 16)] ?? Infinity)
        < (way.distances.get(state.place)?.[Math.floor(state.player.y / 16)]?.[Math.floor(state.player.x / 16)] ?? Infinity);
      state = isThrough
        ? { ...state, place: door.target.place, player: { ...state.player, ...door.target.position } }
        : { ...state, player: { ...state.player, ...next } };
    }
    const place = PLACES[state.place];
    throw new Error(`Lost in ${state.place}, scene ${String(place && sceneAt(place, state.player))}`);
  });

  it('has a text for everything it tells', () => {
    const lines = [...story.intro, ...story.chapters.flatMap((chapter) => chapter.lines), ...story.epilogue];
    expect(lines.filter((line) => !isStoryLine(line))).toEqual([]);
  });
});
