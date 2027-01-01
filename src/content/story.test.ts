import { describe, expect, it } from 'vitest';
import { findWay, pointAhead } from '../core/guide';
import { sceneAt, type GearKind, type ObstacleKind } from '../core/place';
import { createInitialState } from '../core/simulation';
import { BALANCING } from './balancing';
import { isStoryLine, storyIn } from './story';
import { PLACES, START } from './world';
import { travel } from './world/solver';

const story = storyIn(PLACES);
const config = { ...BALANCING, places: PLACES, start: START };
const finds = story.chapters.flatMap(({ goal }) => (goal.by === 'gear' ? [goal.gear] : []));
const everything = [...travel(PLACES, START).gear];
const TOOLS: Readonly<Record<ObstacleKind, GearKind>> = { boulder: 'bombs', peg: 'hammer', 'notched-tree': 'axe' };

describe('Main thread', () => {
  it.each(finds.map((gear, index) => ({ gear, before: finds.slice(0, index) })))(
    '$gear is found with nothing but the finds before it',
    ({ gear, before }) => {
      const ignored = everything.filter((kind) => kind !== gear && !before.includes(kind));
      expect([...travel(PLACES, START, { ignored }).gear]).toContain(gear);
    },
    30_000,
  );

  it('ends where the mirror opens something', () => {
    const last = story.chapters.at(-1);
    expect(last?.place).toBe('castle-hall');
    expect(everything).toContain('mirror');
  });

  it.each(story.chapters)('the companion finds the way to $id', (chapter) => {
    const before = finds.slice(0, story.chapters.indexOf(chapter));
    const start = createInitialState(config);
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
      if (obstacle) expect(before).toContain(TOOLS[obstacle.kind]);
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
