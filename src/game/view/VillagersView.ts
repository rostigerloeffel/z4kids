import type Phaser from 'phaser';
import { personOf, type PersonId } from '../../content/people';
import { SHEETS, type SheetName } from '../../content/tilesets';
import { VILLAGER_STEPS } from '../../content/tilesets/armm1998';
import { GOODS_FRAMES, INSECT_SIGN, lookFrame, stoneFrame } from '../../content/tilesets/z4kids';
import type { PlaceMap } from '../../content/world/assemble';
import { collectionOf, isBuying } from '../../core/collecting';
import { isAsking, isStone, isThere } from '../../core/deeds';
import type { Place, Villager } from '../../core/place';
import type { GameState, SimulationConfig } from '../../core/state';
import { villagerAhead } from '../../core/villagers';
import type { Device } from '../input/device';
import { AnglerView } from './AnglerView';
import { figureDepth } from './depth';
import { showKey } from './keys';

/** The key is above the head, or below the feet when the hero stands above and would be covered. */
const KEY_OFFSET = { above: -21, below: 13 };
const BUBBLE_OFFSET = 25;
/** The tail of the bubble is below the wish. */
const WISH_OFFSET = BUBBLE_OFFSET + 1;
/** The position in the core is at the feet, not in the center of the picture. */
const FEET_ORIGIN_Y = 0.625;
const STEPS_PER_SECOND = 6;
/** Whoever is made of stone blinks now and then, so nobody has to worry. */
const BLINK = { every: 3.2, seconds: 0.25 };

interface Look {
  readonly person: PersonId;
  readonly sprite: Phaser.GameObjects.Image;
  /** The key for talking when talking is possible. */
  readonly talkKey: Phaser.GameObjects.Image;
  /** Speech bubble with what the villager wants right now. */
  readonly wish?: { readonly bubble: Phaser.GameObjects.Image; readonly item: Phaser.GameObjects.Image };
  /** Rod and line of whoever fishes. */
  readonly angler?: AnglerView;
}

export class VillagersView {
  private readonly scene: Phaser.Scene;
  private readonly place: Place;
  private readonly looks: readonly Look[];

  constructor(scene: Phaser.Scene, place: Place, { figures }: PlaceMap) {
    this.scene = scene;
    this.place = place;
    this.looks = figures.map(({ person, facing, casts }, index) => ({
      person,
      sprite: scene.add.image(0, 0, SHEETS.villagers.key).setOrigin(0.5, FEET_ORIGIN_Y),
      talkKey: scene.add.image(0, 0, SHEETS.items.key),
      wish: this.addWish(place.villagers[index]),
      ...(casts !== undefined && { angler: new AnglerView(scene, facing, casts * place.tileSize) }),
    }));
  }

  render(previous: GameState, state: GameState, alpha: number, config: SimulationConfig, device: Device): void {
    const ahead = villagerAhead(state, config);
    const before = previous.place === state.place ? previous.villagers : state.villagers;
    const step = Math.floor((this.scene.time.now / 1000) * STEPS_PER_SECOND) % VILLAGER_STEPS;
    this.looks.forEach(({ person, sprite, talkKey, wish, angler }, index) => {
      const villager = state.villagers[index];
      const known = this.place.villagers[index];
      const isHere = known !== undefined && isThere(known, state);
      sprite.setVisible(isHere);
      if (!villager || !isHere) {
        [talkKey, wish?.bubble, wish?.item].forEach((image) => image?.setVisible(false));
        angler?.hide();
        return;
      }
      const isFrozen = isStone(known, state);
      const from = before[index] ?? villager;
      const x = Math.round(from.x + (villager.x - from.x) * alpha);
      const y = Math.round(from.y + (villager.y - from.y) * alpha);
      const isWalking = villager.target !== undefined && !state.talk;
      const { look, isLively } = personOf(person);
      const shown = lookFrame(look, villager.facing, isWalking || isLively ? step : 0);
      const isBlinking = (this.scene.time.now / 1000 + index * 1.3) % BLINK.every < BLINK.seconds;
      if (isFrozen) sprite.setTexture(SHEETS.stone.key, stoneFrame(look, villager.facing, isBlinking));
      else sprite.setTexture(SHEETS[shown.sheet].key, shown.frame);
      sprite
        .setPosition(x, y)
        .setDepth(figureDepth(villager.y));
      angler?.render({ x, y, facing: villager.facing }, state.player, !isMissingFloat(known, state));

      const wanted = isFrozen ? undefined : wantedBy(known, state, config);
      const isAhead = index === ahead;
      const depth = villager.y + 2 * this.place.tileSize;
      showKey(talkKey, device, 'use')
        .setPosition(x, y + (state.player.facing === 'down' ? KEY_OFFSET.below : KEY_OFFSET.above))
        .setDepth(depth)
        .setVisible(!state.talk && !state.fishing && isAhead);
      const isWishing = !state.talk && wanted !== undefined && !isAhead;
      wish?.bubble.setPosition(x, y - BUBBLE_OFFSET).setDepth(depth).setVisible(isWishing);
      if (wanted) wish?.item.setTexture(SHEETS[wanted.sheet].key, wanted.frame);
      wish?.item.setPosition(x, y - WISH_OFFSET).setDepth(depth).setVisible(isWishing);
    });
  }

  destroy(): void {
    this.looks.forEach(({ sprite, talkKey, wish, angler }) => {
      sprite.destroy();
      talkKey.destroy();
      wish?.bubble.destroy();
      wish?.item.destroy();
      angler?.destroy();
    });
  }

  private addWish(villager: Villager | undefined): Look['wish'] {
    if (!villager?.quest && !villager?.trade) return undefined;
    return {
      bubble: this.scene.add.image(0, 0, SHEETS.bubble.key),
      item: this.scene.add.image(0, 0, SHEETS.goods.key),
    };
  }
}

/** Somebody who asks for the float cannot have one on the line yet. */
function isMissingFloat({ id, quest }: Villager, { helped }: GameState): boolean {
  return quest?.kind === 'float' && !helped.includes(id);
}

/** Whoever can sell something sees that first, as in the talk itself. */
function wantedBy(villager: Villager, state: GameState, config: SimulationConfig): { readonly sheet: SheetName; readonly frame: number } | undefined {
  const { trade, quest } = villager;
  if (trade && isBuying(state, trade, config)) {
    return collectionOf(trade) === 'insects' ? { sheet: 'insects', frame: INSECT_SIGN } : { sheet: 'goods', frame: GOODS_FRAMES.fish };
  }
  return quest && isAsking(villager, state) ? { sheet: 'goods', frame: GOODS_FRAMES[quest.kind] } : undefined;
}
