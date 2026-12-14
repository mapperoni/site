import assert from "node:assert/strict";
import test from "node:test";
import type { Geometry, Polygon } from "geojson";
import { circle } from "../../src/app/tools/_calculators/geo.ts";
import {
  type Collection,
  cameraExtent,
  collectionOf,
  extent,
  readGeoJson,
  validate,
} from "../../src/app/tools/_lib/geojson.ts";
import {
  aggregate,
  bounds,
  editFields,
  measure,
  reduceGeometry,
} from "../../src/app/tools/_lib/spatial.ts";
import { table } from "../../src/app/tools/_lib/tables.ts";

function layer(...shapes: (Geometry | null)[]): Collection {
  return {
    type: "FeatureCollection",
    features: shapes.map((geometry, id) => ({
      type: "Feature",
      id,
      geometry,
      properties: {},
    })),
  };
}

test("map framing keeps split circles together without changing analysis bounds", () => {
  for (const lon of [-179.99, 179.99]) {
    const data = layer(circle({ lat: 37, lon }, 5000, 128).feature.geometry);
    const frame = cameraExtent(data);
    assert.ok(
      frame.west < 180 && frame.east > 180 && frame.east - frame.west < 0.12,
    );
    assert.equal(extent(data).west, -180);
    assert.equal(extent(data).east, 180);
  }
});

test("map framing distinguishes points on either side of 180 from an uncut path", () => {
  const coordinates = [
    [-179, 1],
    [179, 2],
  ];
  const points = layer({ type: "MultiPoint", coordinates });
  assert.deepEqual(cameraExtent(points), {
    ...extent(points),
    west: 179,
    east: 181,
  });
  const path = layer({
    type: "GeometryCollection",
    geometries: [{ type: "LineString", coordinates }],
  });
  assert.deepEqual(cameraExtent(path), extent(path));
  const global = layer({
    type: "MultiPoint",
    coordinates: [...coordinates, [0, 1], [-1, 0]],
  });
  assert.deepEqual(cameraExtent(global), extent(global));
});

function square(d: number) {
  return [
    [-d, -d],
    [d, -d],
    [d, d],
    [-d, d],
    [-d, -d],
  ];
}

function courtyard(): Polygon {
  return { type: "Polygon", coordinates: [square(2), square(1).reverse()] };
}

test("GeoJSON validation identifies format, projection, nested coordinate and ring errors", () => {
  assert.throws(() => readGeoJson('{"type": "Point",}'), /invalid JSON/i);
  const empty = { type: "Feature", geometry: null, properties: null };
  assert.throws(() => validate({ ...empty, id: false }), /Feature\.id/);
  assert.throws(() => validate({ ...empty, bbox: [0, 1] }), /bbox/);
  assert.throws(
    () =>
      validate({
        type: "Point",
        coordinates: [0, 0],
        crs: { properties: { name: "EPSG:3857" } },
      }),
    /WGS/,
  );
  assert.throws(
    () =>
      validate(
        layer(null, {
          type: "MultiPoint",
          coordinates: [
            [0, 1],
            [2, 91],
          ],
        }),
      ),
    /features\[1\].*coordinates\[1\].*WGS/,
  );
  assert.throws(
    () => validate({ type: "Point", coordinates: ["90", 1] }),
    /numeric/,
  );
  assert.throws(
    () => validate({ type: "LineString", coordinates: [[0, 0]] }),
    /at least 2/,
  );
  assert.throws(
    () => validate({ type: "Polygon", coordinates: [square(1).slice(0, 4)] }),
    /open ring/i,
  );
  assert.throws(
    () => validate({ type: "Feature", geometry: null, properties: [] }),
    /properties/,
  );
});

test("extents traverse nested geometry, ignore stale metadata and preserve degenerate bounds", () => {
  const data = layer(null, {
    type: "GeometryCollection",
    geometries: [
      courtyard(),
      {
        type: "MultiPoint",
        coordinates: [
          [-7, -3, 100],
          [3, 5],
        ],
      },
    ],
  });
  data.bbox = [1, 2, 3, 4];
  assert.deepEqual(extent(data), {
    count: 12,
    west: -7,
    south: -3,
    east: 3,
    north: 5,
  });
  const result = bounds(data);
  assert.deepEqual(result.box, [-7, -3, 3, 5]);
  assert.deepEqual(result.center, [-2, 1]);
  assert.equal(result.geometry.type, "Polygon");
  validate(result.geometry);
  const point = collectionOf(
    readGeoJson('{"type":"Point","coordinates":[1,2]}'),
  );
  assert.deepEqual(bounds(point).geometry, point.features[0].geometry);
  const coordinates = [
    [0, 1],
    [0, 3],
  ];
  assert.deepEqual(
    bounds(layer({ type: "MultiPoint", coordinates })).geometry,
    { type: "LineString", coordinates },
  );
  assert.throws(() => bounds(layer(null)), /no positions/);
});

test("measurement separates routes from shell and hole edges, subtracts hole area and converts units", () => {
  const data = layer(
    {
      type: "GeometryCollection",
      geometries: [
        courtyard(),
        {
          type: "LineString",
          coordinates: [
            [179, 0, 10],
            [-179, 0, 30],
          ],
        },
      ],
    },
    null,
  );
  const metric = measure(data, false);
  const imperial = measure(data, true);
  // For a square spanning ±d radians, latitude bands give the spherical
  // area. Each horizontal great-circle edge subtends 2 asin(cos d sin d).
  const radius = 6371008.8;
  const d = Math.PI / 180;
  const area = (a: number) => 4 * radius ** 2 * a * Math.sin(a);
  const perimeter = (a: number) =>
    4 * radius * (a + Math.asin(Math.cos(a) * Math.sin(a)));
  const expected = [
    2 * d * radius,
    perimeter(2 * d) + perimeter(d),
    area(2 * d) - area(d),
  ];
  expected.forEach((value, i) => {
    assert.ok(Math.abs(metric.totals[i] / value - 1) < 1e-10);
    const factor = i === 2 ? 4046.8564224 : 1609.344;
    assert.ok(Math.abs((imperial.totals[i] * factor) / value - 1) < 1e-10);
  });
  const { header, rows } = table(imperial.text);
  assert.deepEqual(header.slice(3), [
    "length_mi",
    "perimeter_mi",
    "area_acres",
  ]);
  assert.equal(rows[0][0], "0");
  assert.deepEqual(rows[1].slice(3), ["0", "0", "0"]);
  assert.throws(
    () =>
      measure(
        layer({ type: "Polygon", coordinates: [square(1), square(2)] }),
        false,
      ),
    /holes/i,
  );
});

test("date-line polygons require splitting for both area and containment, while bounds show the raw extent", () => {
  const region = layer({
    type: "Polygon",
    coordinates: [
      [
        [179, 1],
        [-179, 1],
        [-179, 2],
        [179, 2],
        [179, 1],
      ],
    ],
  });
  const point = layer({ type: "Point", coordinates: [0, 1.5] });
  assert.deepEqual(bounds(region).box, [-179, 1, 179, 2]);
  assert.throws(() => measure(region, false), /date line/i);
  assert.throws(() => aggregate(point, region, false), /date line/i);
});

test("point counts respect holes, shared edges, overlapping areas and existing count fields", () => {
  const areas = layer(
    { ...courtyard(), bbox: [10, 10, 11, 11] },
    { type: "MultiPolygon", coordinates: [[square(2)]] },
  );
  areas.features[0].properties = { point_count: 99 };
  const points = layer(
    {
      type: "MultiPoint",
      coordinates: [
        [0, 0],
        [1.5, 0],
        [2, 0],
      ],
    },
    { type: "Point", coordinates: [3, 0] },
  );
  for (const exclude of [true, false]) {
    const result = aggregate(points, areas, exclude);
    assert.equal(result.field, "point_count_2");
    assert.deepEqual(
      result.layer.features.map((f) => f.properties?.point_count_2),
      exclude ? [1, 2] : [2, 3],
    );
    assert.deepEqual(
      [result.matched, result.unmatched],
      exclude ? [2, 2] : [3, 1],
    );
    assert.equal(result.layer.features[0].properties?.point_count, 99);
  }
  assert.throws(() => aggregate(areas, areas, false), /Point/);
  assert.throws(() => aggregate(points, points, false), /Polygon/);
});

test("field selection strips IDs and foreign members, including nested geometry metadata", () => {
  const source = collectionOf(
    readGeoJson(`{
      "type":"Feature", "id":0, "internal":"private",
      "properties":{"keep":{"code":0},"drop":"private"},
      "geometry": {
        "type":"GeometryCollection",
        "geometries":[{"type":"Point","coordinates":[0,1],"note":"private"}]
      }
    }`),
  );
  const clean = editFields(source, ["keep"], false);
  assert.deepEqual(clean.features[0].properties, { keep: { code: 0 } });
  assert.equal(JSON.stringify(clean).includes("private"), false);
  assert.ok(!("id" in clean.features[0]));
  assert.equal(editFields(source, [], true).features[0].id, 0);
});

test("rounding retains elevation and attributes, drops old bounds and exposes collapsed polygons to validation", () => {
  const data = layer({
    type: "Point",
    coordinates: [-4.1234, 6.789, 8.7654],
    bbox: [0, 0, 1, 1],
  });
  data.features[0].bbox = [0, 0, 1, 1];
  data.features[0].properties = { n: 1.23456 };
  const rounded = reduceGeometry(data, "round", 2);
  assert.deepEqual(rounded.features[0], {
    type: "Feature",
    id: 0,
    geometry: { type: "Point", coordinates: [-4.12, 6.79, 8.7654] },
    properties: { n: 1.23456 },
  });
  const small = layer({ type: "Polygon", coordinates: [square(0.01)] });
  assert.throws(
    () => validate(reduceGeometry(small, "round", 0)),
    /distinct corners/i,
  );
  assert.throws(() => reduceGeometry(data, "round", 1.5), /whole number/i);
});

test("simplification removes a small deviation while retaining corners and route endpoints", () => {
  const data = layer({
    type: "LineString",
    coordinates: [
      [0, 0],
      [1, 0.001],
      [2, 0],
      [2, 1],
    ],
  });
  assert.throws(() => reduceGeometry(data, "simplify", 0), /tolerance/i);
  const result = reduceGeometry(data, "simplify", 0.01);
  assert.deepEqual(result.features[0].geometry, {
    type: "LineString",
    coordinates: [
      [0, 0],
      [2, 0],
      [2, 1],
    ],
  });
});
