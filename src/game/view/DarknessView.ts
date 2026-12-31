import type Phaser from 'phaser';
import { isDark } from '../../core/lantern';
import type { Place, Point } from '../../core/place';
import type { GameState } from '../../core/state';

const TEXTURE = 'darkness';
/** Reaches over every screen, wherever the hero stands. */
const SIZE = 1400;
const COLOR = '12, 10, 24';
/** What the hero sees without a lantern, in rings with less and less light. */
const RINGS = [
  { radius: 26, alpha: 0 },
  { radius: 32, alpha: 0.35 },
  { radius: 38, alpha: 0.7 },
] as const;
/** Walls and ways out still shimmer through. */
const DARK_ALPHA = 0.84;
const LIT_ALPHA = 0.28;
const FADE_PER_MS = 0.0025;
const DEPTH = 100_000;

/** Lies over dark scenes and leaves a circle of light around the hero. */
export class DarknessView {
  private readonly scene: Phaser.Scene;
  private readonly image: Phaser.GameObjects.Image;
  private place?: string;

  constructor(scene: Phaser.Scene) {
    this.scene = scene;
    if (!scene.textures.exists(TEXTURE)) drawTexture(scene);
    this.image = scene.add.image(0, 0, TEXTURE).setDepth(DEPTH).setAlpha(0);
  }

  render(state: GameState, place: Place, hero: Point): void {
    const target = isDark(state, place) ? DARK_ALPHA : place.dark.includes(state.scene) ? LIT_ALPHA : 0;
    const step = this.place === state.place ? this.scene.game.loop.delta * FADE_PER_MS : 1;
    this.place = state.place;
    const { alpha } = this.image;
    const next = alpha + Math.sign(target - alpha) * Math.min(step, Math.abs(target - alpha));
    this.image.setAlpha(next).setVisible(next > 0).setPosition(hero.x, hero.y - 4);
  }
}

function drawTexture(scene: Phaser.Scene): void {
  const texture = scene.textures.createCanvas(TEXTURE, SIZE, SIZE);
  if (!texture) return;
  const { context } = texture;
  const middle = SIZE / 2;
  const outer = RINGS[RINGS.length - 1]?.radius ?? 0;
  context.fillStyle = `rgb(${COLOR})`;
  context.fillRect(0, 0, SIZE, SIZE);
  context.clearRect(middle - outer, middle - outer, 2 * outer, 2 * outer);
  // Pixel by pixel, a drawn circle would have a blurred edge.
  for (let y = -outer; y < outer; y++) {
    for (let x = -outer; x < outer; x++) {
      const distance = Math.hypot(x + 0.5, y + 0.5);
      const alpha = RINGS.find(({ radius }) => distance <= radius)?.alpha ?? 1;
      if (alpha === 0) continue;
      context.fillStyle = `rgba(${COLOR}, ${String(alpha)})`;
      context.fillRect(middle + x, middle + y, 1, 1);
    }
  }
  texture.refresh();
}
