import { describe, expect, it } from 'vitest';
import { createConfig, createPlace, EMPTY_GRID } from './fixtures';
import type { Place } from './place';
import { isGateOpen } from './puzzle';
import { createInitialState, step, type GameState, type PlayerCommand } from './simulation';

const STEP = 1 / 60;
const idle = { moveX: 0, moveY: 0 };
const right = { moveX: 1, moveY: 0 };
const GATE = [{ x: 155, y: 55 }];

/** Ein Raum mit einer Wand in Spalte 15. Die Lücke in Zeile 5 füllt das Tor. */
const walled = EMPTY_GRID.map((line, row) =>
  line.map((_, column) => column === 15 && row !== 5),
);

function setup(place: Partial<Place>) {
  const field = createPlace({ solid: walled, ...place });
  const config = createConfig({ field }, { x: 100, y: 55 });
  const run = (state: GameState, command: PlayerCommand, seconds: number) => {
    let current = state;
    const events: string[] = [];
    for (let i = 0; i < Math.round(seconds / STEP); i++) {
      const input = i === 0 ? command : { moveX: command.moveX, moveY: command.moveY };
      const result = step(current, input, config, STEP);
      current = result.state;
      events.push(...result.events.map(({ type }) => type));
    }
    return { state: current, events };
  };
  return { field, start: createInitialState(config), run };
}

describe('Rätsel', () => {
  it('öffnet das Tor erst, wenn alle Hebel umgelegt sind', () => {
    const { field, start, run } = setup({
      switches: [
        { kind: 'lever', position: { x: 105, y: 75 } },
        { kind: 'lever', position: { x: 105, y: 35 } },
      ],
      gates: [{ tiles: GATE, opens: { by: 'switches', switches: [0, 1] } }],
    });
    const first = run(start, { ...idle, attack: 'sword' }, 1).state;
    expect(isGateOpen(field, first, 0)).toBe(false);
    const facingUp = { ...first, player: { ...first.player, facing: 'up' } } as const;
    const second = run(facingUp, { ...idle, attack: 'sword' }, 1).state;
    expect(isGateOpen(field, second, 0)).toBe(true);
  });

  it('legt Hebel hinter Wasser mit einem Pfeil um', () => {
    const water = EMPTY_GRID.map((line, row) => line.map(() => row === 7));
    const { start, run } = setup({
      solid: water,
      low: water,
      switches: [{ kind: 'lever', position: { x: 105, y: 95 } }],
    });
    expect(run(start, { ...idle, attack: 'sword' }, 0.5).events).toEqual(['sword-swung']);
    expect(run(start, { ...idle, attack: 'bow' }, 0.5).events).toContain('lever-pulled');
  });

  it('schiebt einen Block auf die Platte und lässt das Tor danach offen', () => {
    const { field, start, run } = setup({
      blocks: [{ x: 115, y: 55 }],
      switches: [{ kind: 'plate', position: { x: 125, y: 55 } }],
      gates: [{ tiles: GATE, opens: { by: 'switches', switches: [0] } }],
    });
    const { state, events } = run(start, right, 0.5);
    expect(state.blocks[0]).toEqual({ x: 125, y: 55 });
    expect(events).toEqual(['block-pushed', 'gate-opened']);
    expect(isGateOpen(field, { ...state, blocks: field.blocks }, 0)).toBe(true);
  });

  it('schließt das Tor wieder, wenn nur die Figur auf der Platte stand', () => {
    const { field, start, run } = setup({
      switches: [{ kind: 'plate', position: { x: 105, y: 55 } }],
      gates: [{ tiles: GATE, opens: { by: 'switches', switches: [0] } }],
    });
    expect(isGateOpen(field, start, 0)).toBe(true);
    expect(isGateOpen(field, run(start, right, 0.4).state, 0)).toBe(false);
  });

  it('schiebt Blöcke nicht bis an den Rand, damit kein Weg zugeht', () => {
    const { start, run } = setup({ solid: EMPTY_GRID, blocks: [{ x: 115, y: 55 }] });
    expect(run(start, right, 10).state.blocks[0]).toEqual({ x: 175, y: 55 });
  });

  it('stellt verschobene Blöcke beim nächsten Betreten zurück', () => {
    const { start, run } = setup({
      solid: EMPTY_GRID,
      scenes: [
        { x: 0, y: 0, width: 80, height: 100 },
        { x: 80, y: 0, width: 120, height: 100 },
      ],
      blocks: [{ x: 115, y: 55 }],
    });
    const pushed = run(start, right, 0.5).state;
    expect(pushed.blocks[0]).toEqual({ x: 125, y: 55 });
    const away = run(pushed, { moveX: -1, moveY: 0 }, 2).state;
    expect(away.scene).toBe(0);
    expect(run(away, right, 1.2).state.blocks[0]).toEqual({ x: 115, y: 55 });
  });

  it('holt einen Schlüssel aus der Truhe und verbraucht ihn an der Tür', () => {
    const { start, run } = setup({
      chests: [{ position: { x: 105, y: 68 }, content: { kind: 'key' } }],
      gates: [{ tiles: GATE, opens: { by: 'key' } }],
    });
    const closed = run(start, right, 1.5);
    expect(closed.state.player.x).toBeLessThanOrEqual(145);

    const taken = run(start, { moveX: 0, moveY: 1 }, 0.2);
    expect(taken.events).toEqual(['chest-opened']);
    expect(taken.state.keys).toEqual({ field: 1 });
    const back = run(taken.state, { moveX: 0, moveY: -1 }, 0.2).state;
    const through = run(back, right, 1.5);
    expect(through.events).toEqual(['gate-opened']);
    expect(through.state.keys).toEqual({ field: 0 });
    expect(through.state.player.x).toBeGreaterThan(155);
  });

  it('füllt aus Truhen Münzen und Herzen auf', () => {
    const { start, run } = setup({
      chests: [
        { position: { x: 105, y: 65 }, content: { kind: 'coins', amount: 5 } },
        { position: { x: 95, y: 65 }, content: { kind: 'heart' } },
      ],
    });
    const hurt = { ...start, player: { ...start.player, health: 1 } };
    const { state } = run(hurt, idle, 0.1);
    expect(state.score).toBe(5);
    expect(state.player.health).toBe(6);
  });

  it('öffnet ein Tor, sobald die Szene geräumt ist', () => {
    const { field, start, run } = setup({
      monsters: [{ kind: 'slime', position: { x: 100, y: 71 } }],
      gates: [{ tiles: GATE, opens: { by: 'monsters' } }],
    });
    expect(isGateOpen(field, start, 0)).toBe(false);
    const { state } = run(start, { ...idle, attack: 'sword' }, 0.3);
    expect(isGateOpen(field, state, 0)).toBe(true);
  });
});
