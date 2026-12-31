import type Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { ITEM_FRAMES } from '../../content/tilesets/z4kids';
import type { Place } from '../../core/place';
import type { GameState, SimulationConfig } from '../../core/state';
import { villagerAhead } from '../../core/villagers';

const BUBBLE_OFFSET = 21;

/** Above the heads: an exclamation mark for open requests, the space key when talking is possible. */
export class VillagersView {
  private readonly place: Place;
  private readonly bubbles: Phaser.GameObjects.Image[];

  constructor(scene: Phaser.Scene, place: Place) {
    this.place = place;
    this.bubbles = place.villagers.map(({ position: { x, y } }) =>
      scene.add
        .image(x, y - BUBBLE_OFFSET, SHEETS.objects.key, OBJECT_FRAMES.exclamation)
        .setDepth(y + 2 * place.tileSize),
    );
  }

  render(state: GameState, config: SimulationConfig): void {
    const ahead = villagerAhead(state, config, this.place);
    this.bubbles.forEach((bubble, index) => {
      const villager = this.place.villagers[index];
      const isOpen = villager?.quest !== undefined && !state.helped.includes(villager.id);
      const isAhead = index === ahead;
      if (isAhead) bubble.setTexture(SHEETS.items.key, ITEM_FRAMES.spaceKey);
      else bubble.setTexture(SHEETS.objects.key, OBJECT_FRAMES.exclamation);
      bubble.setVisible(!state.talk && (isAhead || isOpen));
    });
  }

  destroy(): void {
    this.bubbles.forEach((bubble) => {
      bubble.destroy();
    });
  }
}
