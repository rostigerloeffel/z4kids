// Kleiner PNG-Leser und -Schreiber für 8-Bit-Bilder ohne Interlacing.
import { Buffer } from 'node:buffer';
import { crc32, deflateSync, inflateSync } from 'node:zlib';

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CHANNELS = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

/** @returns {{ width: number, height: number, data: Uint8Array }} RGBA, 4 Bytes je Pixel */
export function decodePng(file) {
  let header;
  let palette;
  let alpha;
  const compressed = [];
  for (let offset = 8; offset < file.length; ) {
    const length = file.readUInt32BE(offset);
    const type = file.toString('latin1', offset + 4, offset + 8);
    const body = file.subarray(offset + 8, offset + 8 + length);
    if (type === 'IHDR') {
      header = { width: body.readUInt32BE(0), height: body.readUInt32BE(4), depth: body[8], color: body[9], interlace: body[12] };
    } else if (type === 'PLTE') palette = body;
    else if (type === 'tRNS') alpha = body;
    else if (type === 'IDAT') compressed.push(body);
    offset += length + 12;
  }
  const { width, height, depth, color, interlace } = header;
  if (interlace || (depth !== 8 && color !== 3)) throw new Error('Dieses PNG-Format wird nicht unterstützt.');

  const raw = inflateSync(Buffer.concat(compressed));
  const size = CHANNELS[color];
  const stride = Math.ceil((width * size * depth) / 8);
  const unit = Math.max(1, (size * depth) >> 3);
  const lines = new Uint8Array(stride * height);
  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)];
    for (let x = 0; x < stride; x++) {
      const at = y * stride + x;
      const left = x >= unit ? lines[at - unit] : 0;
      const up = y > 0 ? lines[at - stride] : 0;
      const corner = x >= unit && y > 0 ? lines[at - stride - unit] : 0;
      const guess = [0, left, up, (left + up) >> 1, paeth(left, up, corner)][filter];
      lines[at] = raw[y * (stride + 1) + 1 + x] + guess;
    }
  }

  const data = new Uint8Array(width * height * 4);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const to = (y * width + x) * 4;
      const from = y * stride + x * size;
      if (color === 3) {
        const shift = 8 - depth * ((x % (8 / depth)) + 1);
        const index = (lines[y * stride + ((x * depth) >> 3)] >> shift) & ((1 << depth) - 1);
        data.set(palette.subarray(index * 3, index * 3 + 3), to);
        data[to + 3] = alpha?.[index] ?? 255;
      } else if (size >= 3) {
        data.set(lines.subarray(from, from + 3), to);
        data[to + 3] = size === 4 ? lines[from + 3] : 255;
      } else {
        data.fill(lines[from], to, to + 3);
        data[to + 3] = size === 2 ? lines[from + 1] : 255;
      }
    }
  }
  return { width, height, data };
}

function paeth(left, up, corner) {
  const guess = left + up - corner;
  const [a, b, c] = [left, up, corner].map((value) => Math.abs(guess - value));
  return a <= b && a <= c ? left : b <= c ? up : corner;
}

export function encodePng({ width, height, data }) {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc((width * 4 + 1) * height);
  for (let y = 0; y < height; y++) {
    raw.set(data.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  }
  return Buffer.concat([SIGNATURE, chunk('IHDR', header), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

function chunk(type, body) {
  const content = Buffer.concat([Buffer.from(type, 'latin1'), body]);
  const result = Buffer.alloc(content.length + 8);
  result.writeUInt32BE(body.length, 0);
  result.set(content, 4);
  result.writeUInt32BE(crc32(content), content.length + 4);
  return result;
}
