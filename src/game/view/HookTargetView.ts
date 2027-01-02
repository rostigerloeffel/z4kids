import type Phaser from 'phaser';
import { OBJECT_FRAMES } from '../../content/tilesets/armm1998';
import { postAhead } from '../../core/hook';
import type { GameState, SimulationConfig } from '../../core/state';
import { showEffect } from './sprites';

const PAUSE_SECONDS = 0.8;
/** The ring hangs so far above the middle of the lower tile. */
const RING_HEIGHT = 7;

/** With the hook in hand, the ring of the post glints that a throw would grab right now. */
export class HookTargetView {
  private readonly scene: Phaser.Scene;
  private readonly config: SimulationConfig;
  private waiting = 0;

  constructor(scene: Phaser.Scene, config: SimulationConfig) {
    this.scene = scene;
    this.config = config;
  }

  render(state: GameState, seconds: number): void {
    const place = this.config.places[state.place];
    const isReady = state.gear.item === 'hook' && !state.hook && !state.transition && !state.talk;
    const post = place && isReady ? postAhead(state, this.config, place) : undefined;
    if (!post) {
      // The next one glints at once.
      this.waiting = 0;
      return;
    }
    this.waiting -= seconds;
    if (this.waiting > 0) return;
    this.waiting = PAUSE_SECONDS;
    showEffect(this.scene, { x: post.x, y: post.y - RING_HEIGHT }, 'objects', OBJECT_FRAMES.sparkle);
  }
}
