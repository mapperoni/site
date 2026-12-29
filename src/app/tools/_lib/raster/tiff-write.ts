import { zlibSync } from "fflate";
import type { Raster } from "./types.ts";

// Classic little-endian TIFF. Put directory entries before data so readers
// can inspect the file without downloading or inflating its image strips.
type Field = [number, number, ArrayLike<number>];
const ASCII = 2,
  SHORT = 3,
  LONG = 4,
  DOUBLE = 12;
function tags(r: Raster, mask: boolean, offset: number, length: number) {
  const channels = mask ? 1 : r.bands;
  const fields: Field[] = [
    [256, LONG, [r.width]],
    [257, LONG, [r.height]],
    [258, SHORT, Array(channels).fill(mask ? 1 : r.bits)],
    [259, SHORT, [8]],
    [262, SHORT, [mask ? 4 : r.photometric]],
    [273, LONG, [offset]],
    [277, SHORT, [channels]],
    [278, LONG, [r.height]],
    [279, LONG, [length]],
    [284, SHORT, [1]],
  ];
  if (mask) return [[254, LONG, [4]] as Field, ...fields];
  const extra = channels - (r.photometric === 2 ? 3 : 1);
  if (extra > 0)
    fields.push([
      338,
      SHORT,
      Array.from({ length: extra }, (_, i) =>
        r.alpha === channels - extra + i ? (r.premultiplied ? 1 : 2) : 0,
      ),
    ]);
  fields.push([339, SHORT, Array(channels).fill(r.sampleFormat)]);
  if (r.palette) fields.push([320, SHORT, r.palette]);
  if (r.noData !== undefined)
    fields.push([
      42113,
      ASCII,
      new TextEncoder().encode(
        `${Number.isNaN(r.noData) ? "nan" : r.noData}\0`,
      ),
    ]);
  if (r.affine) {
    const [a, b, c, d, e, f] = r.affine;
    const x = c + (r.point ? (a + b) / 2 : 0),
      y = f + (r.point ? (d + e) / 2 : 0);
    if (!r.affine.every(Number.isFinite) || !(a * e - b * d))
      throw new Error("Invalid geographic transform.");
    if (!b && !d && a > 0 && e < 0)
      fields.push(
        [33550, DOUBLE, [a, -e, 0]],
        [33922, DOUBLE, [0, 0, 0, x, y, 0]],
      );
    else
      fields.push([
        34264,
        DOUBLE,
        [a, b, 0, x, d, e, 0, y, 0, 0, 0, 0, 0, 0, 0, 1],
      ]);
  }
  if (r.epsg) {
    const geo = r.epsg === 4326 || (r.geographic && r.epsg !== 3857);
    fields.push([
      34735,
      SHORT,
      [
        1,
        1,
        0,
        3,
        1024,
        0,
        1,
        geo ? 2 : 1,
        1025,
        0,
        1,
        r.point ? 2 : 1,
        geo ? 2048 : 3072,
        0,
        1,
        r.epsg,
      ],
    ]);
  }
  return fields.sort(([a], [b]) => a - b);
}

function directory(fields: Field[], base: number, next: number) {
  const sizes = fields.map(
    ([, type, values]) =>
      values.length *
      ({ 2: 1, 3: 2, 4: 4, 12: 8 } as Record<number, number>)[type],
  );
  let offset = 2 + fields.length * 12 + 4;
  const result = new Uint8Array(
    offset +
      sizes.reduce((n, size) => n + (size > 4 ? size + (size % 2) : 0), 0),
  );
  const view = new DataView(result.buffer);
  view.setUint16(0, fields.length, true);
  view.setUint32(offset - 4, next, true);
  fields.forEach(([id, type, values], i) => {
    const pos = 2 + i * 12;
    view.setUint16(pos, id, true);
    view.setUint16(pos + 2, type, true);
    view.setUint32(pos + 4, values.length, true);
    let dest = pos + 8;
    if (sizes[i] > 4) {
      view.setUint32(dest, base + offset, true);
      dest = offset;
      offset += sizes[i] + (sizes[i] % 2);
    }
    for (let j = 0; j < values.length; j++) {
      const value = values[j];
      if (type === SHORT) view.setUint16(dest + 2 * j, value, true);
      if (type === LONG) view.setUint32(dest + 4 * j, value, true);
      if (type === DOUBLE) view.setFloat64(dest + 8 * j, value, true);
      if (type === ASCII) view.setUint8(dest + j, value);
    }
  });
  return result;
}

function pack(
  data: Raster["data"],
  width: number,
  height: number,
  bits: number,
) {
  if (bits >= 8) {
    const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    if (new Uint8Array(new Uint16Array([1]).buffer)[0] === 1) return bytes;
    const copy = bytes.slice();
    for (let i = 0; i < copy.length; i += bits / 8)
      copy.subarray(i, i + bits / 8).reverse();
    return copy;
  }
  const line = Math.ceil((width * bits) / 8);
  const bytes = new Uint8Array(line * height);
  for (let y = 0; y < height; y++)
    for (let x = 0; x < width; x++) {
      const bit = x * bits;
      bytes[line * y + (bit >> 3)] |=
        (data[y * width + x] & ((1 << bits) - 1)) << (8 - bits - (bit & 7));
    }
  return bytes;
}

export function encode(r: Raster): Blob {
  const pixels = r.width * r.height;
  if (
    !(pixels > 0 && pixels <= 20_000_000) ||
    r.data.length !== pixels * r.bands ||
    r.data.byteLength > 128 * 1024 * 1024 ||
    r.data.BYTES_PER_ELEMENT !== Math.ceil(r.bits / 8)
  )
    throw new Error("Invalid or oversized output. Choose a smaller region.");
  if ((r.mask || r.validity) && r.validity?.length !== pixels)
    throw new Error(
      "Missing transparency mask. Re-export the source with alpha.",
    );
  const compressed = zlibSync(
    pack(r.data, r.width * r.bands, r.height, r.bits),
  );
  const mask = r.validity
    ? zlibSync(pack(r.validity, r.width, r.height, 1))
    : undefined;
  const mainFields = tags(r, false, 0, compressed.length);
  const second = 8 + directory(mainFields, 8, 0).length;
  const image =
    second +
    (mask ? directory(tags(r, true, 0, mask.length), second, 0).length : 0);
  const main = directory(
    tags(r, false, image, compressed.length),
    8,
    mask ? second : 0,
  );
  const padding = new Uint8Array(compressed.length % 2);
  const header = new Uint8Array([73, 73, 42, 0, 8, 0, 0, 0]);
  const parts: BlobPart[] = [header, main];
  if (mask)
    parts.push(
      directory(
        tags(r, true, image + compressed.length + padding.length, mask.length),
        second,
        0,
      ),
    );
  parts.push(compressed);
  if (mask) parts.push(padding, mask);
  return new Blob(parts, { type: "image/tiff" });
}
