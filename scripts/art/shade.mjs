// Gives flat drafts the look of the tileset `armm1998`: light from the top left, hand-sized clusters
// of few tones, an outline that is only dark where the light does not reach, and a shadow on the ground.

/** Darkest tone of the tileset, for outlines in the shade. */
export const INK = [0x20, 0x17, 0x29, 255];
/** The same tone as a shadow on the ground. */
const SHADOW = [0x20, 0x17, 0x29, 102];
const LIGHT = [-0.42, -0.7, 0.58];

const hex = (color) => [1, 3, 5].map((at) => parseInt(color.slice(at, at + 2), 16)).concat(255);
const keyOf = ([red, green, blue]) => (red << 16) | (green << 8) | blue;

export function createImage(width, height) {
  return { width, height, data: new Uint8Array(width * height * 4) };
}

export function getPixel({ width, height, data }, x, y) {
  if (x < 0 || y < 0 || x >= width || y >= height) return [0, 0, 0, 0];
  return [...data.subarray((y * width + x) * 4, (y * width + x) * 4 + 4)];
}

export function setPixel({ width, height, data }, x, y, color) {
  if (x < 0 || y < 0 || x >= width || y >= height) return;
  data.set(color, (y * width + x) * 4);
}

export function crop(image, left, top, width, height) {
  const part = createImage(width, height);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) setPixel(part, x, y, getPixel(image, left + x, top + y));
  return part;
}

/** Lays `part` over `image`. Transparent pixels change nothing, shadows never cover anything. */
export function paste(image, part, left, top) {
  for (let y = 0; y < part.height; y++) {
    for (let x = 0; x < part.width; x++) {
      const color = getPixel(part, x, y);
      if (color[3] === 0 || (color[3] < 255 && getPixel(image, left + x, top + y)[3] === 255)) continue;
      setPixel(image, left + x, top + y, color);
    }
  }
}

/** Always the same number from 0 to 1 for the same place. */
export function noise(x, y, seed = 0) {
  const value = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return value - Math.floor(value);
}

/** How a surface breaks up the edge between two tones, and its marks. Returns a change in brightness. */
const TEXTURES = {
  smooth: () => 0,
  /** Small irregular patches: skin, snow, leather. */
  soft: (x, y) => (noise(x >> 1, y, 3) - 0.5) * 0.14,
  /** Boards like the logs of the tileset: a lit left edge, a crack on the right, nothing in between. */
  planks: (x, y) => {
    const widthOf = (index) => 3 + Math.floor(noise(index, 0, 21) * 2.2);
    let [left, index] = [0, 0];
    while (x >= left + widthOf(index)) left += widthOf(index++);
    const width = widthOf(index);
    const row = y + Math.floor(noise(index, 1, 22) * 7);
    const [piece, inPiece] = [Math.floor(row / 7), row % 7];
    if (x - left === width - 1) return inPiece > 0 && noise(index, piece, 23) > 0.3 ? -0.3 : 0;
    if (x - left === 0) return inPiece < 5 && noise(index, piece, 24) > 0.25 ? 0.2 : 0;
    return 0;
  },
  /** Grain from left to right. */
  wood: (x, y) => (noise(Math.floor((x + Math.floor(noise(y, 0, 2) * 5)) / 5), y, 9) - 0.5) * 0.34,
  /** Single dark and light grains. */
  sand: (x, y) => (noise(x, y, 11) > 0.955 ? -0.22 : noise(x, y, 12) > 0.965 ? 0.2 : 0),
  /** Chips with a lit and a dark side. */
  stone: (x, y) => {
    const spot = noise(Math.floor((x + (y >> 1)) / 3), y >> 1, 15);
    return spot > 0.88 ? -0.2 : spot < 0.1 ? 0.14 : 0;
  },
};

/**
 * `isColumn`: a trunk instead of a ball. `isNested`: a part within another one of the same material, like a chin in a face, is lit as a piece of it.
 * @param {string[]} tones from dark to light
 */
export function material(name, tones, from, { texture = 'soft', contrast = 1, lift = 0, isFlat = false, isNested = false, isColumn = false } = {}) {
  return { name, tones: tones.map(hex), from: new Set(from.map((color) => keyOf(hex(color)))), texture: TEXTURES[texture], contrast, lift, isFlat, isNested, isColumn };
}

/** Connected pixels of one material with their extent. */
function partsOf(materials, width, height) {
  const part = new Array(width * height);
  for (let start = 0; start < part.length; start++) {
    if (part[start] || !materials[start]) continue;
    const found = { material: materials[start], left: width, right: 0, top: height, bottom: 0, count: 0 };
    const open = [start];
    part[start] = found;
    while (open.length > 0) {
      const at = open.pop();
      const [x, y] = [at % width, Math.floor(at / width)];
      found.left = Math.min(found.left, x);
      found.right = Math.max(found.right, x);
      found.top = Math.min(found.top, y);
      found.bottom = Math.max(found.bottom, y);
      found.count++;
      for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
        const next = ny * width + nx;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height || part[next] || materials[next] !== found.material) continue;
        part[next] = found;
        open.push(next);
      }
    }
  }
  const found = new Set(part.filter((one) => one?.material.isNested));
  for (const inner of found) {
    const outer = [...found].find(
      (one) => one !== inner && one.left <= inner.left && one.right >= inner.right && one.top <= inner.top && one.bottom >= inner.bottom,
    );
    if (outer) Object.assign(inner, { left: outer.left, right: outer.right, top: outer.top, bottom: outer.bottom });
  }
  return part;
}

/** Brightness from 0 to 1 of a place on a part that bulges towards the viewer. */
function brightness({ left, right, top, bottom, material: { contrast, lift, isColumn } }, x, y) {
  const nx = ((x + 0.5 - left) / (right - left + 1)) * 2 - 1;
  // A column is round from left to right only.
  const ny = (((y + 0.5 - top) / (bottom - top + 1)) * 2 - 1) * (isColumn ? 0.3 : 1);
  const length = Math.max(1, Math.hypot(nx, ny) / 0.97);
  const [a, b] = [nx / length, ny / length];
  const c = Math.sqrt(Math.max(0, 1 - a * a - b * b));
  const light = a * LIGHT[0] + b * LIGHT[1] + c * LIGHT[2];
  return 0.5 + lift + (light - 0.3) * 0.62 * contrast;
}

/**
 * Paints one picture of a draft. In the draft every material has its own colors, `ink` are the colors of
 * outlines, `seams` those of lines within a material, which get a darker tone of it instead of the outline.
 * Everything in other colors stays as it is: eyes, teeth, glints.
 */
export function shade(draft, { materials, ink, seams = [] }) {
  const { width, height } = draft;
  const inks = new Set(ink.map((color) => keyOf(hex(color))));
  const colors = Array.from({ length: width * height }, (_, at) => getPixel(draft, at % width, Math.floor(at / width)));
  const seamed = new Set(seams.map((color) => keyOf(hex(color))));
  const isSeam = colors.map((color) => color[3] === 255 && seamed.has(keyOf(color)));
  const isInk = colors.map((color, at) => isSeam[at] || (color[3] === 255 && inks.has(keyOf(color))));
  const made = colors.map((color, at) =>
    color[3] === 255 && !isInk[at] ? materials.find(({ from }) => from.has(keyOf(color))) : undefined,
  );
  const parts = partsOf(made, width, height);
  const isSolid = (x, y) => x >= 0 && y >= 0 && x < width && y < height && colors[y * width + x][3] === 255;
  const partAt = (x, y) => (x >= 0 && y >= 0 && x < width && y < height ? parts[y * width + x] : undefined);

  const painted = createImage(width, height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = y * width + x;
      const part = parts[at];
      if (part) {
        const { tones } = part.material;
        let value = lightOf(part, x, y);
        // The edge towards the light catches it, the one below lies in the shade of the bulge.
        if (part.count > 12 && partAt(x, y + 1) !== part && made[at + width] !== part.material) value -= 0.16;
        setPixel(painted, x, y, tones[toneOf(tones, value)]);
      } else if (isInk[at]) {
        setPixel(painted, x, y, outlineOf(x, y));
      } else if (colors[at][3] === 255) setPixel(painted, x, y, colors[at]);
      else if (colors[at][3] > 0) setPixel(painted, x, y, isShadow(colors[at]) ? SHADOW : colors[at]);
    }
  }
  return painted;

  function lightOf(part, x, y) {
    const { texture, isFlat, lift } = part.material;
    // From the corner of the part, so that the texture moves with it.
    return (isFlat ? 0.5 + lift : brightness(part, x, y)) + texture(x - part.left, y - part.top);
  }

  /** Towards the light the outline is the darkest tone of what it surrounds. */
  function outlineOf(x, y) {
    const isOuter = !isSolid(x - 1, y) || !isSolid(x + 1, y) || !isSolid(x, y - 1) || !isSolid(x, y + 1);
    if (!isOuter && isSeam[y * width + x]) {
      const part = partAt(x - 1, y) ?? partAt(x, y - 1) ?? partAt(x + 1, y) ?? partAt(x, y + 1);
      if (part) return part.material.tones[Math.max(0, toneOf(part.material.tones, lightOf(part, x, y)) - 2)];
    }
    const isShaded = !isSolid(x + 1, y) || !isSolid(x, y + 1);
    if (!isOuter || isShaded) return INK;
    const inner = partAt(x + 1, y) ?? partAt(x, y + 1) ?? partAt(x + 1, y + 1);
    return inner ? inner.material.tones[0] : INK;
  }
}

function toneOf(tones, value) {
  return Math.max(0, Math.min(tones.length - 1, Math.floor(value * tones.length)));
}

function isShadow([red, green, blue]) {
  return red + green + blue < 160;
}

/** Shadow of something that stands on the row `y`, a bit to the right like everywhere in the tileset. */
export function addShadow(image, x, y, radiusX, radiusY) {
  for (let py = Math.floor(y - radiusY); py <= y + radiusY; py++) {
    for (let px = Math.floor(x - radiusX); px <= x + radiusX; px++) {
      const inside = ((px + 0.5 - x) / radiusX) ** 2 + ((py + 0.5 - y) / radiusY) ** 2 <= 1;
      if (inside && getPixel(image, px, py)[3] === 0) setPixel(image, px, py, SHADOW);
    }
  }
}
