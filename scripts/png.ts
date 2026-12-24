/**
 * Minimal png reader / writer built on node:zlib.
 *
 * Created for scripts/atlas.ts: the atlas is built once in a while from a few small files, which does not justify
 * a native image library in dependencies. Supports only what the exports in decompiled/ use:
 * 8 bit, non interlaced, gray / rgb / palette / rgba on input, rgba on output.
 */
import { deflateSync, inflateSync, crc32 } from "node:zlib";

export type Bitmap = { width: number; height: number; data: Uint8Array };

const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CHANNELS: Record<number, number> = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 };

export function createBitmap(width: number, height: number): Bitmap {
  return { width, height, data: new Uint8Array(width * height * 4) };
}

function paeth(a: number, b: number, c: number): number {
  const p = a + b - c;
  const pa = Math.abs(p - a);
  const pb = Math.abs(p - b);
  const pc = Math.abs(p - c);
  if (pa <= pb && pa <= pc) {
    return a;
  }
  return pb <= pc ? b : c;
}

export function decodePng(file: Uint8Array): Bitmap {
  const buffer = Buffer.from(file);
  if (!buffer.subarray(0, 8).equals(SIGNATURE)) {
    throw new Error("not a png file");
  }

  let width = 0;
  let height = 0;
  let type = 0;
  let palette: Buffer = Buffer.alloc(0);
  let transparency: Buffer = Buffer.alloc(0);
  const chunks: Buffer[] = [];

  for (let at = 8; at < buffer.length; ) {
    const length = buffer.readUInt32BE(at);
    const name = buffer.toString("latin1", at + 4, at + 8);
    const body = buffer.subarray(at + 8, at + 8 + length);
    at += length + 12;
    if (name === "IHDR") {
      width = body.readUInt32BE(0);
      height = body.readUInt32BE(4);
      type = body.readUInt8(9);
      if (body.readUInt8(8) !== 8 || body.readUInt8(12) !== 0 || CHANNELS[type] === undefined) {
        throw new Error("unsupported png: only 8 bit, non interlaced");
      }
    }
    if (name === "PLTE") {
      palette = body;
    }
    if (name === "tRNS") {
      transparency = body;
    }
    if (name === "IDAT") {
      chunks.push(body);
    }
  }

  const raw = inflateSync(Buffer.concat(chunks));
  const channels = CHANNELS[type]!;
  const stride = width * channels;
  const lines = new Uint8Array(stride * height);

  for (let y = 0; y < height; y++) {
    const filter = raw[y * (stride + 1)]!;
    for (let x = 0; x < stride; x++) {
      const value = raw[y * (stride + 1) + 1 + x]!;
      const left = x >= channels ? lines[y * stride + x - channels]! : 0;
      const up = y > 0 ? lines[(y - 1) * stride + x]! : 0;
      const corner = x >= channels && y > 0 ? lines[(y - 1) * stride + x - channels]! : 0;
      const predicted = [0, left, up, (left + up) >> 1, paeth(left, up, corner)][filter]!;
      lines[y * stride + x] = value + predicted;
    }
  }

  const bitmap = createBitmap(width, height);
  for (let i = 0; i < width * height; i++) {
    const s = i * channels;
    const first = lines[s]!;
    let pixel = [first, first, first, 255];
    if (type === 2 || type === 6) {
      pixel = [first, lines[s + 1]!, lines[s + 2]!, type === 6 ? lines[s + 3]! : 255];
    }
    if (type === 3) {
      pixel = [palette[first * 3]!, palette[first * 3 + 1]!, palette[first * 3 + 2]!, transparency[first] ?? 255];
    }
    if (type === 4) {
      pixel[3] = lines[s + 1]!;
    }
    bitmap.data.set(pixel, i * 4);
  }
  return bitmap;
}

function chunk(name: string, body: Uint8Array): Buffer {
  const head = Buffer.alloc(8);
  head.writeUInt32BE(body.length, 0);
  head.write(name, 4, "latin1");
  const tail = Buffer.alloc(4);
  tail.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), body])), 0);
  return Buffer.concat([head, body, tail]);
}

export function encodePng({ width, height, data }: Bitmap): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header.set([8, 6, 0, 0, 0], 8);
  const raw = Buffer.alloc(height * (width * 4 + 1));
  for (let y = 0; y < height; y++) {
    raw.set(data.subarray(y * width * 4, (y + 1) * width * 4), y * (width * 4 + 1) + 1);
  }
  return Buffer.concat([
    SIGNATURE,
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}
