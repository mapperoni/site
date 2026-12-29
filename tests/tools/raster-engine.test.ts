import assert from "node:assert/strict";
import { test } from "node:test";
import { strFromU8, unzipSync, unzlibSync } from "fflate";
import { decode } from "../../src/app/tools/_lib/raster/codec.ts";
import {
  convert,
  footprint,
  preview,
} from "../../src/app/tools/_lib/raster/engine.ts";
import {
  boundary,
  fit,
  type Grid,
  grid,
  northUp,
} from "../../src/app/tools/_lib/raster/grid.ts";
import { merge, warp } from "../../src/app/tools/_lib/raster/samples.ts";
import type { Options, Raster } from "../../src/app/tools/_lib/raster/types.ts";

function raster(extra: Partial<Raster> = {}): Raster {
  return {
    width: 3,
    height: 2,
    bands: 1,
    bits: 16,
    sampleFormat: 1,
    mask: false,
    photometric: 1,
    compression: "Deflate",
    warnings: [],
    data: new Uint16Array([100, 200, 300, 400, 500, 600]),
    epsg: 4326,
    affine: [1, 0, -8, 0, -1, 54],
    ...extra,
  };
}
function options(slug: string): Options {
  return {
    slug,
    target: 3857,
    nearest: true,
    jpeg: false,
    background: "#ffffff",
    sidecars: false,
    reverse: false,
  };
}
function near(actual: number, expected: number, tolerance = 1e-6) {
  assert.ok(
    Math.abs(actual - expected) < tolerance,
    `${actual} expected to be near ${expected}`,
  );
}
test("CRS controls for British, Irish and northern and southern UTM grids", () => {
  const point = (epsg: number, x: number, y: number) =>
    boundary(grid(raster({ epsg, affine: [1, 0, x, 0, -1, y] })))[0];
  const [lon, lat] = point(27700, 530031.53, 180380.16);
  near(lon, -0.12776);
  near(lat, 51.5074);
  const [west, north] = point(2157, 600000, 750000);
  near(west, -8);
  near(north, 53.5);
  near(point(32610, 500000, 0)[0], -123);
  near(point(32756, 500000, 10000000)[0], 153);
  assert.throws(() => footprint(raster({ epsg: undefined })), /CRS/);
  assert.throws(() => footprint(raster({ epsg: 4267 })), /grid/);
  assert.throws(() => northUp(grid(raster()), 32756), /area/);
  assert.throws(() => point(3857, 30_000_000, 20), /date line/);
  assert.throws(
    () => footprint(raster({ affine: [1, 0, 179, 0, -1, 52] })),
    /date line/,
  );
});

test("footprint follows rotated edges and densifies projected curves", async () => {
  const header = raster({
    epsg: 32610,
    affine: [100000, 2000, 350000, 5000, -100000, 4100000],
    data: new Uint16Array(),
  });
  const result = await convert([header], options("geotiff-to-geojson"));
  const shape = JSON.parse(await result.blob.text());
  const ring = shape.geometry.coordinates[0];
  assert.equal(shape.geometry.type, "Polygon");
  assert.deepEqual(ring[0], ring.at(-1));
  assert.ok(ring.length > 100);
  const a = ring[ring.length - 1],
    b = ring[((ring.length - 1) * 3) / 4],
    mid = ring[((ring.length - 1) * 7) / 8];
  assert.ok(Math.abs(mid[1] - (a[1] + b[1]) / 2) > 0.001);
  assert.ok(a[0] < -123 && a[1] > 35);
});

test("preview and optimizer respect masks, NoData, hidden colors and upload limits", async () => {
  const input = raster({
    mask: true,
    validity: new Uint8Array([0, 255, 255, 255, 255, 255]),
    noData: 600,
    epsg: 3857,
    affine: [10, 0, 100, 0, -10, 100],
  });
  const image = preview([input], false);
  assert.deepEqual(image.bounds, footprint(input));
  assert.deepEqual([...image.rgba.slice(0, 4)], [0, 0, 0, 0]);
  const result = await convert([input], options("geotiff-optimizer"));
  const out = await decode(result.blob);
  assert.equal(out.alpha, 3);
  assert.equal(out.mask, false);
  assert.equal(out.bits, 8);
  assert.equal(out.epsg, 3857);
  assert.equal(out.noData, undefined);
  assert.equal(out.premultiplied, false);
  assert.deepEqual([...out.data.slice(-4)], [0, 0, 0, 0]);
  assert.match(result.warnings.join(" "), /16-bit/);
  for (const [width, height] of [
    [1, 10000],
    [4096, 4096],
    [20000, 100],
  ]) {
    const bounded = fit({ ...grid(input), width, height }, 4096, 4194304);
    assert.ok(
      bounded.width * bounded.height <= 4194304 &&
        Math.max(bounded.width, bounded.height) <= 4096,
    );
  }
});

test("manual alignment bakes a rotation into a north-up Web Mercator raster", async () => {
  const input = raster({
    width: 4,
    height: 4,
    epsg: undefined,
    affine: undefined,
    bits: 8,
    data: new Uint8Array(16).fill(90),
  });
  const result = await convert([input], {
    ...options("image-georeferencer"),
    placement: [1, 1, -4, 1, -1, 0],
  });
  const output = await decode(result.blob);
  assert.equal(output.epsg, 3857);
  assert.deepEqual(output.affine, [8 / 6, 0, -4, 0, -8 / 6, 4]);
  assert.deepEqual([...output.data.slice(0, 4)], [0, 0, 0, 0]);
  assert.deepEqual([...output.data.slice(56, 60)], [90, 90, 90, 255]);
});

test("reprojection resamples pixel centers, masking NoData and weighting colors by alpha", async () => {
  const src = raster({ noData: 100 });
  const result = await convert([src], options("geotiff-reprojector"));
  const out = await decode(result.blob);
  assert.equal(out.epsg, 3857);
  assert.deepEqual(out.validity, new Uint8Array([0, 255, 255, 255, 255, 255]));
  assert.deepEqual(out.data, new Uint16Array([0, 200, 300, 400, 500, 600]));
  const bounds = footprint(src);
  for (const [i, value] of footprint(out).entries()) near(value, bounds[i]);
  const color = raster({
    width: 2,
    height: 1,
    bits: 8,
    bands: 4,
    alpha: 3,
    photometric: 2,
    data: new Uint8Array([255, 0, 0, 255, 0, 255, 0, 0]),
  });
  const target: Grid = {
    ...grid(color),
    width: 1,
    affine: [2, 0, -8, 0, -1, 54],
  };
  assert.deepEqual(
    warp(color, target, false).data,
    new Uint8Array([255, 0, 0, 128]),
  );
  assert.deepEqual(
    warp(color, target, true).data,
    new Uint8Array([0, 255, 0, 0]),
  );
});

test("crop preserves the pixel grid, original samples and masks", async () => {
  const src = raster({
    mask: true,
    validity: new Uint8Array([255, 0, 255, 255, 255, 255]),
  });
  const result = await convert([src], {
    ...options("geotiff-cropper"),
    crop: [-6.8, 52.9, -5, 54],
  });
  const out = await decode(result.blob);
  assert.deepEqual(out.affine, [1, 0, -7, 0, -1, 54]);
  assert.deepEqual(out.data, new Uint16Array([200, 300, 500, 600]));
  assert.deepEqual(out.validity, new Uint8Array([0, 255, 255, 255]));
});

test("merger checks grids and memory, honors overlap order and preserves transparent gaps", async () => {
  const a = raster({ noData: 600 });
  const b = raster({ affine: [1, 0, -6, 0, -1, 54] });
  assert.equal(merge([a, b], false).data[2], 300);
  assert.equal(merge([a, b], false).data[7], 400);
  assert.equal(merge([a, b], true).data[2], 100);
  const other = raster({ affine: [1, 0, -4, 0, -1, 54] });
  const out = await decode(
    (await convert([a, other], options("geotiff-merger"))).blob,
  );
  assert.equal(out.width, 7);
  assert.equal(out.validity?.[3], 0);
  assert.throws(() => merge([a, raster({ epsg: 3857 })], false), /CRS/);
  assert.throws(() => merge([a, raster({ bands: 3 })], false), /bands/);
  assert.throws(
    () => merge([a, raster({ affine: [1, 0, 0.2, 0, -1, 54] })], false),
    /grid/,
  );
  assert.throws(
    () => merge([a, raster({ affine: [2, 0, -8, 0, -1, 54] })], false),
    /resolution/,
  );
  assert.throws(
    () => merge([a, raster({ affine: [1, 0, 50_000_000, 0, -1, 54] })], false),
    /20 million/,
  );
});

test("PNG sidecars use pixel-center convention including rotation", async () => {
  const result = await convert(
    [raster({ affine: [1, 2, -8, 3, -4, 54], noData: 100 })],
    { ...options("geotiff-to-png"), sidecars: true },
  );
  const zip = unzipSync(new Uint8Array(await result.blob.arrayBuffer()));
  assert.match(strFromU8(zip["image.prj"]), /WGS_1984/);
  assert.equal(strFromU8(zip["image.pgw"]), "1\n3\n2\n-4\n-6.5\n53.5\n");
  const bytes = zip["image.png"];
  const rows = unzlibSync(bytes.slice(41, -16));
  assert.deepEqual([...rows.slice(0, 5)], [0, 0, 0, 0, 0]);
});

test("self-contained KMZ keeps the San Francisco Ferry Building at the center", async () => {
  const lon = -122.3933,
    lat = 37.7955;
  const x = (lon * 6378137 * Math.PI) / 180,
    y = 6378137 * Math.asinh(Math.tan((lat * Math.PI) / 180));
  const result = await convert(
    [
      raster({
        epsg: 3857,
        affine: [10, 0, x - 15, 0, -10, y + 10],
        noData: 100,
      }),
    ],
    options("geotiff-to-kmz"),
  );
  const zip = unzipSync(new Uint8Array(await result.blob.arrayBuffer()));
  const xml = strFromU8(zip["doc.kml"]);
  assert.match(xml, /<GroundOverlay>/);
  assert.match(xml, /<href>overlay.png<\/href>/);
  const read = (key: string) => Number(xml.split(`<${key}>`)[1].split("<")[0]);
  near((read("west") + read("east")) / 2, lon);
  near((read("north") + read("south")) / 2, lat);
  assert.ok(read("east") > read("west") && read("north") > read("south"));
  assert.equal(unzlibSync(zip["overlay.png"].slice(41, -16))[4], 0);
});
