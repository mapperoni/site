import assert from "node:assert/strict";
import test from "node:test";
import { strFromU8, unzipSync } from "fflate";
import type { GeoJsonProperties, Geometry } from "geojson";
import shp from "shpjs";
import { readShapefile as readArchive } from "../../src/app/tools/_lib/archives.ts";
import {
  type Collection,
  type Item,
  visitPositions,
} from "../../src/app/tools/_lib/geojson.ts";
import { writeShapefile } from "../../src/app/tools/_lib/write-shapefile.ts";

const point: Geometry = { type: "Point", coordinates: [9, 48] };
function row(
  geometry: Geometry | null = point,
  properties: GeoJsonProperties = {},
): Item {
  return { type: "Feature", geometry, properties };
}
function layer(...features: Item[]): Collection {
  return { type: "FeatureCollection", features };
}

// proj4 converts WGS84 degrees to radians and back. Allow its last-bit noise
// in reader comparisons while checking the original binary values exactly.
function normalizeCoordinates(rows: Item[]) {
  const round = (n: number) => Number(n.toFixed(12));
  for (const { geometry } of rows) {
    visitPositions(geometry, (p) => {
      p[0] = round(p[0]);
      p[1] = round(p[1]);
    });
    if (geometry?.bbox)
      geometry.bbox = geometry.bbox.map(round) as typeof geometry.bbox;
  }
}

async function readShapefile(bytes: ArrayBuffer) {
  const data = await readArchive(bytes);
  normalizeCoordinates(data.collection.features);
  return data;
}

async function independentReader(bytes: Uint8Array<ArrayBuffer>) {
  // Feed the entire archive to shpjs, independently of our own import checks.
  const result = await shp(bytes.buffer);
  assert.ok(!Array.isArray(result));
  normalizeCoordinates(result.features);
  return result.features;
}

test("point ZIP has aligned table and index entries, including a null shape", async () => {
  const data = layer(
    row(point, { name: "Café 🍕", count: 0, open: false, area: -42.375 }),
    row(null, { name: "Empty", count: 10, open: true, area: 0 }),
    row(
      { type: "Point", coordinates: [-123, 12] },
      { name: "東京", count: -3, open: false, area: 1.2 },
    ),
  );
  const result = writeShapefile(data);
  assert.equal(result.fields, 4);
  assert.match(result.warnings.join(" "), /null shapes/);
  assert.match(result.preview, /Point · WGS 84/);
  const files = unzipSync(result.bytes);
  assert.deepEqual(Object.keys(files).sort(), [
    "layer.cpg",
    "layer.dbf",
    "layer.prj",
    "layer.shp",
    "layer.shx",
  ]);
  assert.equal(strFromU8(files["layer.cpg"]), "UTF-8");
  assert.match(strFromU8(files["layer.prj"]), /GCS_WGS_1984/);
  const main = new DataView(files["layer.shp"].buffer);
  const index = new DataView(files["layer.shx"].buffer);
  for (const view of [main, index]) {
    assert.equal(view.getUint32(0), 9994);
    assert.equal(view.getUint32(24) * 2, view.byteLength);
    assert.equal(view.getUint32(28, true), 1000);
    assert.equal(view.getUint32(32, true), 1);
    assert.deepEqual(
      [36, 44, 52, 60].map((i) => view.getFloat64(i, true)),
      [-123, 12, 9, 48],
    );
  }
  assert.equal(main.byteLength, 168);
  assert.equal(index.byteLength, 124);
  assert.deepEqual(
    [112, 120, 152, 160].map((i) => main.getFloat64(i, true)),
    [9, 48, -123, 12],
  );
  for (const [i, offset, words] of [
    [0, 100, 10],
    [1, 128, 2],
    [2, 140, 10],
  ]) {
    assert.equal(index.getUint32(100 + 8 * i) * 2, offset);
    assert.equal(index.getUint32(104 + 8 * i), words);
    assert.equal(main.getUint32(offset), i + 1);
    assert.equal(main.getUint32(offset + 4), words);
  }
  const dbf = files["layer.dbf"];
  assert.equal(dbf[0], 3);
  assert.equal(dbf[32 * 5], 13);
  assert.equal(dbf.at(-1), 26);
  assert.deepEqual(await independentReader(result.bytes), data.features);
  assert.deepEqual((await readShapefile(result.bytes.buffer)).collection, data);
});

test("Point and MultiPoint share one MultiPoint layer and retain one attribute record per input", async () => {
  const points: Geometry = {
    type: "MultiPoint",
    coordinates: [
      [1, 1],
      [2, 3],
      [3, 4],
    ],
  };
  const result = writeShapefile(layer(row(point), row(points, null)));
  assert.match(result.warnings.join(" "), /one-point MultiPoints/);
  assert.match(result.warnings.join(" "), /row number/);
  const { collection } = await readShapefile(result.bytes.buffer);
  assert.deepEqual(
    collection,
    layer(
      row({ type: "MultiPoint", coordinates: [[9, 48]] }, { row: 1 }),
      row(points, { row: 2 }),
    ),
  );
});

test("single and multipart lines keep part offsets and independent bounds", async () => {
  const path: Geometry = {
    type: "MultiLineString",
    coordinates: [
      [
        [1, 1],
        [5, 7],
        [8, 5],
      ],
      [
        [10, 10],
        [12, 8],
      ],
    ],
  };
  const data = layer(
    row(
      {
        type: "LineString",
        coordinates: [
          [-20, -8],
          [1, 2],
        ],
      },
      { name: "A" },
    ),
    row(path, { name: "B" }),
  );
  const result = writeShapefile(data);
  const rows = await independentReader(result.bytes);
  assert.deepEqual(rows[1].geometry, { ...path, bbox: [1, 1, 12, 10] });
  assert.deepEqual((await readShapefile(result.bytes.buffer)).collection, data);
});

test("Esri exterior and hole winding is independent of input order and the source remains unchanged", async () => {
  const exterior = [
    [0, 0],
    [0, 6],
    [6, 6],
    [6, 0],
    [0, 0],
  ];
  const hole = [
    [2, 2],
    [2, 4],
    [4, 4],
    [4, 2],
    [2, 2],
  ];
  const island = [
    [9, 1],
    [10, 1],
    [10, 2],
    [9, 2],
    [9, 1],
  ];
  const data = layer(
    row({ type: "Polygon", coordinates: [island] }, { name: "Single" }),
    row(
      { type: "MultiPolygon", coordinates: [[exterior, hole], [island]] },
      { name: "Multipart" },
    ),
  );
  const source = structuredClone(data);
  const result = writeShapefile(data);
  assert.deepEqual(data, source);
  const rows = await independentReader(result.bytes);
  const g = rows[1].geometry;
  assert.ok(g.type === "MultiPolygon");
  assert.deepEqual(g.coordinates, [
    [exterior, hole.toReversed()],
    [island.toReversed()],
  ]);
  const restored = await readShapefile(result.bytes.buffer);
  assert.deepEqual(restored.collection.features[1].geometry, {
    type: "MultiPolygon",
    coordinates: [[exterior.toReversed(), hole], [island]],
  });
});

test("dBASE names stay unique after shortening, normalization, case folding and feature ID export", async () => {
  const properties = {
    "survey notes": 1,
    survey_notes: 2,
    survey_not: 3,
    SURVEY_NOT: 4,
    geojson_id: 5,
    ["__proto__"]: 6,
    éCOLE: 7,
    東京: 8,
  };
  const result = writeShapefile(
    layer({ ...row(point, properties), id: "site-001" }),
  );
  const [first] = await independentReader(result.bytes);
  const keys = Object.keys(first.properties ?? {});
  assert.equal(result.fields, 9);
  assert.equal(first.properties?.survey_not, 3);
  assert.equal(first.properties?.geojson_id, 5);
  assert.equal(new Set(keys.map((key) => key.toUpperCase())).size, 9);
  assert.ok(keys.every((key) => /^[A-Za-z][A-Za-z0-9_]{0,9}$/.test(key)));
  assert.deepEqual(Object.values(first.properties ?? {}), [
    1,
    2,
    3,
    4,
    5,
    6,
    7,
    8,
    "site-001",
  ]);
  const mapping = strFromU8(unzipSync(result.bytes)["fields.txt"]);
  assert.match(result.warnings.join(" "), /fields\.txt/);
  assert.match(mapping, /"survey notes" →/);
  assert.match(mapping, /Feature ID →/);
  assert.match(mapping, /"東京" →/);
});

test("unsupported attribute types have explicit fallbacks and numeric nulls import as null", async () => {
  const data = layer(
    row(point, {
      exact: 1e-12,
      nested: { z: [1, 2] },
      unknown: 0,
      flag: true,
      amount: 1.25,
    }),
    row(point, {
      exact: 2,
      nested: "text",
      unknown: "zero",
      flag: null,
      amount: null,
    }),
  );
  const result = writeShapefile(data);
  assert.match(result.warnings.join(" "), /stored as text/);
  assert.match(result.warnings.join(" "), /blank/);
  const { collection } = await readShapefile(result.bytes.buffer);
  assert.deepEqual(
    collection.features.map((row) => row.properties),
    [
      {
        exact: "1e-12",
        nested: '{"z":[1,2]}',
        unknown: "0",
        flag: "true",
        amount: 1.25,
      },
      { exact: "2", nested: "text", unknown: "zero", flag: "", amount: null },
    ],
  );
});

test("text limits count UTF-8 bytes without truncating multibyte values", async () => {
  const text = "ü".repeat(127);
  const result = writeShapefile(layer(row(point, { text })));
  assert.equal(
    (await independentReader(result.bytes))[0].properties?.text,
    text,
  );
  assert.throws(
    () => writeShapefile(layer(row(point, { text: `${text}!` }))),
    /254 UTF-8 bytes/,
  );
  assert.throws(
    () => writeShapefile(layer(row(point, { text: "a\0b" }))),
    /unsupported characters/,
  );
});

test("mixed geometry families, unsupported dimensions and degenerate parts fail visibly", () => {
  const line: Geometry = {
    type: "LineString",
    coordinates: [
      [0, 0],
      [1, 1],
    ],
  };
  assert.throws(() => writeShapefile(layer()), /100,000/);
  assert.throws(() => writeShapefile(layer(row(null))), /at least one/);
  assert.throws(
    () => writeShapefile(layer(row(point), row(line))),
    /one geometry family/,
  );
  assert.throws(
    () =>
      writeShapefile(
        layer(row({ type: "GeometryCollection", geometries: [line] })),
      ),
    /GeometryCollection/,
  );
  assert.throws(
    () => writeShapefile(layer(row({ type: "Point", coordinates: [1, 1, 0] }))),
    /2D/,
  );
  assert.throws(
    () => writeShapefile(layer(row({ type: "Point", coordinates: [181, 1] }))),
    /WGS 84/,
  );
  assert.throws(
    () =>
      writeShapefile(
        layer(
          row({
            type: "LineString",
            coordinates: [
              [1, 1],
              [1, 1],
            ],
          }),
        ),
      ),
    /distinct points/,
  );
  assert.throws(
    () =>
      writeShapefile(
        layer(
          row({
            type: "Polygon",
            coordinates: [
              [
                [0, 0],
                [1, 1],
                [2, 2],
                [0, 0],
              ],
            ],
          }),
        ),
      ),
    /zero area/,
  );
});

test("preflight rejects wide or sparse tables before allocating large fixed-width files", () => {
  function fields(count: number, width: number) {
    return Object.fromEntries(
      Array.from({ length: count }, (_, i) => [`f${i}`, "x".repeat(width)]),
    );
  }
  assert.throws(() => writeShapefile(layer(row(point, fields(256, 1)))), /255/);
  assert.throws(
    () => writeShapefile(layer(row(point, fields(16, 254)))),
    /4,000/,
  );
  const sparse = (columns: number): Collection => ({
    type: "FeatureCollection",
    features: [row(point, fields(columns, 254)), ...Array(9999).fill(row())],
  });
  assert.throws(() => writeShapefile(sparse(201)), /2 million/);
  assert.throws(() => writeShapefile(sparse(10)), /24 MB/);
});
