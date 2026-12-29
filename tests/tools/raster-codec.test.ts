import assert from "node:assert/strict";
import test from "node:test";
import { fromArrayBuffer, writeArrayBuffer } from "geotiff";
import {
  decode,
  display,
  encode,
  inspect,
} from "../../src/app/tools/_lib/raster/codec.ts";
import type { Raster } from "../../src/app/tools/_lib/raster/types.ts";

const source: Raster = {
  width: 3,
  height: 2,
  bands: 1,
  bits: 8,
  photometric: 1,
  sampleFormat: 1,
  mask: false,
  affine: [2, 0, 300, 0, -3, 500],
  epsg: 3857,
  compression: "Deflate",
  warnings: [],
  data: Uint8Array.of(1, 2, 3, 4, 5, 6),
};

test("preserves native samples, a rotated PixelIsPoint transform, mask row padding and NoData", async () => {
  const raster: Raster = {
    ...source,
    point: true,
    affine: [2, 0.25, 30, -0.5, -1, 10],
    bits: 16,
    sampleFormat: 2,
    noData: -9999,
    mask: true,
    validity: Uint8Array.of(255, 255, 0, 255, 0, 255),
    data: Int16Array.of(-9999, -4, -7, 1400, 300, 0),
  };
  const blob = encode(raster);
  const header = await inspect(blob);
  assert.equal(header.point, true);
  assert.deepEqual(header.affine, raster.affine);
  assert.equal(header.noData, -9999);
  assert.equal(header.mask, true);
  const result = await decode(blob);
  assert.deepEqual(result.data, raster.data);
  assert.deepEqual(result.validity, raster.validity);
  assert.deepEqual(
    Array.from(display(result)).filter((_, i) => i % 4 === 3),
    [0, 255, 0, 255, 0, 255],
  );
  const reader = await fromArrayBuffer(await blob.arrayBuffer());
  const image = await reader.getImage();
  assert.deepEqual(
    Array.from(await image.readRasters({ interleave: true })),
    Array.from(raster.data),
  );
  assert.equal(
    (await reader.getImage(1)).fileDirectory.getValue("NewSubfileType"),
    4,
  );
});

test("reads an external uncompressed TIFF and applies the tiepoint and pixel center offset", async () => {
  const data = Uint8Array.of(10, 30, 50, 70);
  const file = new Blob([
    writeArrayBuffer(data, {
      width: 2,
      height: 2,
      GeographicTypeGeoKey: 4326,
      GTRasterTypeGeoKey: 2,
      ModelPixelScale: [0.5, 0.25, 0],
      ModelTiepoint: [1, 2, 0, 0, 20, 0],
    }),
  ]);
  const result = await decode(file);
  assert.equal(result.epsg, 4326);
  assert.equal(result.units, "degrees");
  assert.deepEqual(result.affine, [0.5, 0, -0.75, 0, -0.25, 20.625]);
  assert.deepEqual(result.data, data);
});

test("keeps floating-point NaN NoData and makes it transparent", async () => {
  const data = Float32Array.of(15, -7, NaN, 0.2, 5, 11);
  const result = await decode(
    encode({ ...source, data, sampleFormat: 3, bits: 32, noData: NaN }),
  );
  assert.deepEqual(result.data, data);
  assert.ok(Number.isNaN(result.noData));
  assert.deepEqual(
    Array.from(display(result).slice(0, 12)),
    [255, 255, 255, 255, 0, 0, 0, 255, 0, 0, 0, 0],
  );
});

test("writes packed palette samples and honors the color table", async () => {
  const palette = Uint16Array.of(65535, 0, 0, 65535, 0, 0);
  const data = Uint8Array.of(1, 0, 1, 0, 0, 1);
  const result = await decode(
    encode({ ...source, data, bits: 1, palette, photometric: 3 }),
  );
  assert.deepEqual(result.data, data);
  assert.deepEqual(
    Array.from(display(result).slice(0, 8)),
    [0, 255, 0, 255, 255, 0, 0, 255],
  );
});

test("display unpremultiplies associated colors, clears transparent pixels and masks only a full NoData tuple", async () => {
  const data = Uint8Array.of(
    80,
    20,
    0,
    0,
    0,
    0,
    0,
    255,
    0,
    20,
    50,
    85,
    0,
    255,
    0,
    255,
    0,
    0,
    0,
    255,
    0,
    0,
    0,
    0,
  );
  const result = await decode(
    encode({
      ...source,
      bands: 4,
      alpha: 3,
      premultiplied: true,
      photometric: 2,
      data,
      noData: 0,
    }),
  );
  assert.equal(result.alpha, 3);
  assert.equal(result.premultiplied, true);
  assert.deepEqual(
    Array.from(display(result).slice(0, 12)),
    [0, 0, 0, 0, 0, 0, 0, 0, 0, 60, 150, 85],
  );
});

function tag(view: DataView, id: number) {
  const first = view.getUint32(4, true);
  for (let i = 0; i < view.getUint16(first, true); i++) {
    const field = first + 2 + i * 12;
    if (view.getUint16(field, true) === id) return field + 8;
  }
  throw new Error("Missing test tag");
}

test("refuses to guess a missing CRS and flags conflicting CRS keys", async () => {
  const missing = await inspect(encode({ ...source, epsg: undefined }));
  assert.equal(missing.epsg, undefined);
  assert.match(missing.warnings.join(" "), /EPSG/);
  const bytes = await encode(source).arrayBuffer();
  const view = new DataView(bytes);
  view.setUint16(view.getUint32(tag(view, 34735), true) + 14, 2, true);
  const conflict = await inspect(new Blob([bytes]));
  assert.equal(conflict.epsg, undefined);
  assert.match(conflict.warnings.join(" "), /Conflicting/);
});

test("metadata survives absent pixels, oversized dimensions and unsupported compression", async () => {
  const bytes = await encode(source).arrayBuffer();
  const view = new DataView(bytes);
  const truncated = new Blob([
    bytes.slice(0, view.getUint32(tag(view, 273), true)),
  ]);
  assert.equal((await inspect(truncated)).width, source.width);
  await assert.rejects(decode(truncated), /block/);
  view.setUint32(tag(view, 256), 100_000_000, true);
  const huge = new Blob([bytes]);
  assert.equal((await inspect(huge)).width, 100_000_000);
  await assert.rejects(decode(huge), /megapixels/);
  view.setUint32(tag(view, 256), 3, true);
  view.setUint16(tag(view, 259), 7, true);
  const jpeg = new Blob([bytes]);
  assert.equal((await inspect(jpeg)).compression, "JPEG");
  await assert.rejects(decode(jpeg), /Unsupported TIFF compression/);
});

test("rejects Deflate overflow and oversized directory field counts before allocating", async () => {
  const bytes = await encode(source).arrayBuffer();
  const view = new DataView(bytes);
  view.setUint32(tag(view, 256), 2, true);
  await assert.rejects(decode(new Blob([bytes])), /block/);
  view.setUint32(tag(view, 258) - 4, 0xffffffff, true);
  await assert.rejects(inspect(new Blob([bytes])), /oversized TIFF tags/);
});

test("PackBits and MSB-first TIFF LZW decode only within strip bounds", async () => {
  const bytes = await encode(source).arrayBuffer();
  const view = new DataView(bytes);
  const end = view.getUint32(tag(view, 273), true);
  const strip = (compression: number, content: Uint8Array<ArrayBuffer>) => {
    view.setUint16(tag(view, 259), compression, true);
    view.setUint32(tag(view, 279), content.length, true);
    return new Blob([bytes.slice(0, end), content]);
  };
  const pack = strip(32773, Uint8Array.of(253, 1, 1, 2, 3));
  assert.deepEqual((await decode(pack)).data, Uint8Array.of(1, 1, 1, 1, 2, 3));
  await assert.rejects(decode(strip(32773, Uint8Array.of(250, 1))), /block/);
  // Clear, A, B, AB, AB, end.
  const codes = [256, 65, 66, 258, 258, 257];
  const encoded = codes
    .map((n) => n.toString(2).padStart(9, "0"))
    .join("")
    .padEnd(56, "0");
  const lzw = strip(
    5,
    Uint8Array.from({ length: 7 }, (_, i) =>
      Number.parseInt(encoded.slice(i * 8, i * 8 + 8), 2),
    ),
  );
  assert.deepEqual(
    (await decode(lzw)).data,
    new TextEncoder().encode("ABABAB"),
  );
});

test("rejects impossible NoData; handles the baseline TIFF default of one bit per sample", async () => {
  await assert.rejects(decode(encode({ ...source, noData: 512 })), /NoData/);
  const data = Uint8Array.of(1, 0, 1, 1, 1, 0);
  const bytes = await encode({ ...source, data, bits: 1 }).arrayBuffer();
  const view = new DataView(bytes);
  view.setUint16(tag(view, 258) - 8, 65000, true);
  assert.deepEqual((await decode(new Blob([bytes]))).data, data);
});
