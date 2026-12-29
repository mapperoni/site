import assert from "node:assert/strict";
import { test } from "node:test";
import {
  imageSize,
  readImage,
} from "../../src/app/tools/_lib/raster/images.ts";

test("image preflight reads PNG dimensions and skips JPEG application segments", () => {
  const png = new Uint8Array([
    137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 2, 0, 0,
    0, 1, 64,
  ]);
  assert.deepEqual(imageSize(png), [512, 320]);
  const jpeg = new Uint8Array([
    255, 216, 255, 225, 0, 4, 0, 0, 255, 194, 0, 8, 8, 1, 64, 2, 0, 1,
  ]);
  assert.deepEqual(imageSize(jpeg), [512, 320]);
  assert.throws(() => imageSize(jpeg.slice(0, 10)), /PNG or JPEG/);
  assert.throws(() => imageSize(png.slice(0, 20)), /PNG or JPEG/);
});

test("oversized dimensions fail before calling the platform decoder", async () => {
  const jpeg = new Uint8Array([
    255, 216, 255, 192, 0, 8, 8, 255, 255, 255, 255, 1,
  ]);
  await assert.rejects(readImage(new Blob([jpeg])), /20 million/);
});
