import type Phaser from 'phaser';
import { SHEETS } from '../../content/tilesets';
import { PANEL } from '../../content/tilesets/armm1998';
import type { Area } from '../../core/place';

/** Rows of the sheet without cracks. They repeat in a panel higher than the picture. */
const PLAIN = { top: 28, height: 12 };

/**
 * The sheet of paper for dialogs in any size up to its width. It is put together from parts of the picture,
 * because stretched edges would have larger pixels than everything else.
 */
export function addPaper(scene: Phaser.Scene, { x, y, width, height }: Area): Phaser.GameObjects.Image {
  const key = `paper-${String(width)}-${String(height)}`;
  if (!scene.textures.exists(key)) drawPaper(scene, key, width, height);
  return scene.add.image(x, y, key).setOrigin(0);
}

function drawPaper(scene: Phaser.Scene, key: string, width: number, height: number): void {
  const source = scene.textures.get(SHEETS.font.key).getSourceImage() as HTMLImageElement;
  const texture = scene.textures.createCanvas(key, width, height);
  if (!texture) return;
  const [left, right] = [Math.ceil(width / 2), Math.floor(width / 2)];
  for (let row = 0; row < height; row++) {
    const from = PANEL.y + sourceRow(row, height);
    texture.context.drawImage(source, PANEL.x, from, left, 1, 0, row, left, 1);
    texture.context.drawImage(source, PANEL.x + PANEL.width - right, from, right, 1, left, row, right, 1);
  }
  texture.refresh();
}

/** Upper edge, plain paper, lower edge. */
function sourceRow(row: number, height: number): number {
  const fromBottom = height - 1 - row;
  const lower = PANEL.height - PLAIN.top - PLAIN.height;
  if (row < PLAIN.top) return row;
  return fromBottom < lower ? PANEL.height - 1 - fromBottom : PLAIN.top + ((row - PLAIN.top) % PLAIN.height);
}
