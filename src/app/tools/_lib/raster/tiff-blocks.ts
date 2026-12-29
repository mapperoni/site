import { unzlibSync } from "fflate";
import type { GeoTIFFImage } from "geotiff";
import type { Raster } from "./types.ts";

const malformed =
  "Invalid TIFF block. Re-export this image from your GIS as a Deflate GeoTIFF.";
function check(ok: unknown): asserts ok {
  if (!ok) throw new Error(malformed);
}

// TIFF LZW uses MSB-first codes and switches code widths one entry early.
// Store phrases as slices of already decoded output to bound memory even on
// repetitive images. Never let a compressed strip enlarge its target buffer.
function lzw(bytes: Uint8Array, output: Uint8Array) {
  const start = new Uint32Array(4096);
  const size = new Uint16Array(4096);
  let next = 258;
  let width = 9;
  let bit = 0;
  let cursor = 0;
  let previous = -1;
  while (bit + width <= bytes.length * 8) {
    const i = bit >> 3;
    const word = (bytes[i] << 16) | (bytes[i + 1] << 8) | bytes[i + 2];
    const code = (word >> (24 - width - (bit & 7))) & ((1 << width) - 1);
    bit += width;
    if (code === 257) break;
    if (code === 256) {
      next = 258;
      width = 9;
      previous = -1;
      continue;
    }
    const begin = cursor;
    if (code < 256) {
      check(cursor < output.length);
      output[cursor++] = code;
    } else {
      check(code <= next && previous >= 0);
      const from = code === next ? previous : start[code];
      const length = code === next ? cursor - previous + 1 : size[code];
      check(cursor + length <= output.length);
      for (let j = 0; j < length; j++) output[cursor++] = output[from + j];
    }
    if (previous >= 0 && next < 4096) {
      start[next] = previous;
      size[next++] = begin - previous + 1;
      if (width < 12 && next === (1 << width) - 1) width++;
    }
    previous = begin;
  }
  check(cursor === output.length);
  return output;
}

function unpack(bytes: Uint8Array, compression: number, expected: number) {
  if (compression === 1) {
    check(bytes.length === expected);
    return bytes;
  }
  if (compression === 8 || compression === 32946) {
    // fflate truncates to its output buffer. One extra byte detects overflow.
    const raw = unzlibSync(bytes, { out: new Uint8Array(expected + 1) });
    check(raw.length === expected);
    let a = 1,
      b = 0;
    for (let i = 0; i < raw.length; i++) {
      a = (a + raw[i]) % 65521;
      b = (b + a) % 65521;
    }
    check(
      new DataView(bytes.buffer, bytes.byteOffset).getUint32(
        bytes.length - 4,
      ) ===
        b * 65536 + a,
    );
    return raw;
  }
  if (compression === 5) return lzw(bytes, new Uint8Array(expected));
  if (compression === 32773) {
    const out = new Uint8Array(expected);
    let offset = 0;
    for (let i = 0; i < bytes.length; ) {
      const code = bytes[i++];
      if (code === 128) continue;
      const n = code < 128 ? code + 1 : 257 - code;
      check(offset + n <= expected && i + (code < 128 ? n : 1) <= bytes.length);
      if (code < 128) {
        out.set(bytes.subarray(i, i + n), offset);
        i += n;
      } else out.fill(bytes[i++], offset, offset + n);
      offset += n;
    }
    check(offset === expected);
    return out;
  }
  throw new Error(
    "Unsupported TIFF compression. Export an uncompressed, Deflate, LZW or PackBits GeoTIFF.",
  );
}

// Read a single tile/strip at a time. geotiff.js supplies the typed sample
// readers but its default worker decoders have no decoded-byte ceiling.
export async function readBlocks(
  file: Blob,
  image: GeoTIFFImage,
): Promise<Raster["data"]> {
  const dir = image.fileDirectory;
  const tiled = image.isTiled;
  const width = image.getWidth(),
    height = image.getHeight(),
    bands = image.getSamplesPerPixel();
  const bits = image.getBitsPerSample() || 1,
    format = image.getSampleFormat();
  const columns = tiled ? image.getTileWidth() : width;
  const rows = tiled
    ? image.getTileHeight()
    : Math.min(height, dir.getValue("RowsPerStrip") ?? height);
  const across = Math.ceil(width / columns),
    down = Math.ceil(height / rows);
  const planes = image.planarConfiguration === 2 ? bands : 1;
  const stride = bands / planes;
  const count = across * down * planes;
  const offsets = await dir.loadValue(tiled ? "TileOffsets" : "StripOffsets");
  const sizes = await dir.loadValue(
    tiled ? "TileByteCounts" : "StripByteCounts",
  );
  const compression = dir.getValue("Compression") ?? 1;
  const predictor = (await dir.loadValue("Predictor")) ?? 1;
  check(
    Number.isSafeInteger(columns) &&
      Number.isSafeInteger(rows) &&
      columns > 0 &&
      rows > 0 &&
      count <= 65_536 &&
      offsets?.length === count &&
      sizes?.length === count,
  );
  if (
    ((await dir.loadValue("FillOrder")) ?? 1) !== 1 ||
    ((await dir.loadValue("Orientation")) ?? 1) !== 1
  )
    throw new Error(
      "Re-export this TIFF with top-left orientation and standard bit order.",
    );
  if (
    !(
      (format === 1 && [1, 2, 4, 8, 16, 32].includes(bits)) ||
      (format === 2 && [8, 16, 32].includes(bits)) ||
      (format === 3 && [32, 64].includes(bits))
    ) ||
    dir.getValue("BitsPerSample")?.some((n) => n !== bits) ||
    dir.getValue("SampleFormat")?.some((n) => n !== format)
  )
    throw new Error(
      "Use uniform 8-, 16- or 32-bit integer bands or 32- or 64-bit floating-point bands.",
    );
  if (
    predictor !== 1 &&
    !(predictor === 2 && bits >= 8 && format !== 3) &&
    !(predictor === 3 && format === 3)
  )
    throw new Error(
      "This TIFF predictor cannot be read safely. Re-export without prediction.",
    );
  const line = Math.ceil((columns * stride * bits) / 8);
  if (line * (tiled ? rows * count : height * planes) > 192 * 1024 * 1024)
    throw new Error(
      "TIFF blocks are too large. Export smaller tiles or a cropped region.",
    );
  const read =
    bits < 8 ? DataView.prototype.getUint8 : image.getReaderForSample(0);
  const output = image.getArrayForSample(0, width * height * bands);
  let compressed = 0;
  for (let k = 0; k < count; k++) {
    const offset = offsets[k],
      size = sizes[k];
    compressed += size;
    check(
      Number.isSafeInteger(offset) &&
        Number.isSafeInteger(size) &&
        offset > 0 &&
        size > 0 &&
        offset + size <= file.size &&
        compressed <= 256 * 1024 * 1024,
    );
    const x0 = (k % across) * columns;
    const y0 = (Math.floor(k / across) % down) * rows;
    const plane = Math.floor(k / (across * down));
    const blockHeight = tiled ? rows : Math.min(rows, height - y0);
    const bytes = new Uint8Array(
      await file.slice(offset, offset + size).arrayBuffer(),
    );
    const raw = unpack(bytes, compression, line * blockHeight);
    const view = new DataView(raw.buffer, raw.byteOffset, raw.byteLength);
    const floats = predictor === 3 ? new Uint8Array(line) : null;
    for (let y = 0; y < Math.min(blockHeight, height - y0); y++) {
      const row = y * line;
      if (floats) {
        // Floating predictor stores differenced significance planes, most significant first.
        for (let i = stride; i < line; i++)
          raw[row + i] += raw[row + i - stride];
        const bytesPerSample = bits / 8;
        for (let i = 0; i < line; i++) {
          const byte = Math.floor(i / (columns * stride));
          floats[
            (i % (columns * stride)) * bytesPerSample +
              (image.littleEndian ? bytesPerSample - 1 - byte : byte)
          ] = raw[row + i];
        }
        raw.set(floats, row);
      }
      let dst = ((y + y0) * width + x0) * bands + plane;
      for (
        let i = 0;
        i < Math.min(width - x0, columns) * stride;
        i++, dst += planes
      ) {
        const bit = i * bits;
        const value =
          bits < 8
            ? (raw[row + (bit >> 3)] >> (8 - bits - (bit & 7))) &
              ((1 << bits) - 1)
            : read.call(view, row + bit / 8, image.littleEndian);
        output[dst] =
          predictor === 2 && i >= stride ? value + output[dst - bands] : value;
      }
    }
  }
  return output;
}
