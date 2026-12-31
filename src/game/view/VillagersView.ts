import type Phaser from 'phaser';
import { personOf, type PersonId } from '../../content/people';
import { SHEETS } from '../../content/tilesets';
import { OBJECT_FRAMES, VILLAGER_COLUMNS, VILLAGER_STEPS } from '../../content/tilesets/armm1998';
import type { PlaceMap } from '../../content/world/assemble';
import type { Place } from '../../core/place';
import type { GameState, SimulationConfig } from '../../core/state';
import { villagerAhead } from '../../core/villagers';
import { talkKeyFrame } from './sprites';

const BUBBLE_OFFSET = 21;
/** The position in the core is at the feet, not in the center of the picture. */
const FEET_ORIGIN_Y = 0.625;
const STEPS_PER_SECOND = 6;

interface Look {
  readonly person: PersonId;
  readonly sprite: Phaser.GameObjects.Image;
  /** An exclamation mark for open requests, the key for talking when talking is possible. */
  readonly bubble: Phaser.GameObjects.Image;
}

export class VillagersView {
  private readonly scene: Phaser.Scene;
  private readonly place: Place;
  private readonly looks: readonly Look[];

  constructor(scene: Phaser.Scene, place: Place, { figures }: PlaceMap) {
    this.scene = scene;
    this.place = place;
    this.looks = figures.map(({ person }) => ({
      person,
      sprite: scene.add.image(0, 0, SHEETS.villagers.key).setOrigin(0.5, FEET_ORIGIN_Y),
      bubble: scene.add.image(0, 0, SHEETS.objects.key, OBJECT_FRAMES.exclamation),
    }));
  }

  render(previous: GameState, state: GameState, alpha: number, config: SimulationConfig, isTouch: boolean): void {
    const ahead = villagerAhead(state, config);
    const before = previous.place === state.place ? previous.villagers : state.villagers;
    const step = Math.floor((this.scene.time.now / 1000) * STEPS_PER_SECOND) % VILLAGER_STEPS;
    this.looks.forEach(({ person, sprite, bubble }, index) => {
      const villager = state.villagers[index];
      if (!villager) return;
      const from = before[index] ?? villager;
      const x = Math.round(from.x + (villager.x - from.x) * alpha);
      const y = Math.round(from.y + (villager.y - from.y) * alpha);
      const isWalking = villager.target !== undefined && !state.talk;
      const row = personOf(person).look * 4 * VILLAGER_STEPS;
      sprite
        .setFrame(row + VILLAGER_COLUMNS[villager.facing] + (isWalking ? step : 0))
        .setPosition(x, y)
        .setDepth(villager.y);

      const { id, quest } = this.place.villagers[index] ?? {};
      const isOpen = quest !== undefined && id !== undefined && !state.helped.includes(id);
      const isAhead = index === ahead;
      if (isAhead) bubble.setTexture(SHEETS.items.key, talkKeyFrame(isTouch));
      else bubble.setTexture(SHEETS.objects.key, OBJECT_FRAMES.exclamation);
      bubble
        .setPosition(x, y - BUBBLE_OFFSET)
        .setDepth(villager.y + 2 * this.place.tileSize)
        .setVisible(!state.talk && (isAhead || isOpen));
    });
  }

  destroy(): void {
    this.looks.forEach(({ sprite, bubble }) => {
      sprite.destroy();
      bubble.destroy();
    });
  }
}
