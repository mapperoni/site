import assert from "node:assert/strict";
import test from "node:test";
import type { LineString } from "geojson";
import {
  type Collection,
  collectionOf,
} from "../../src/app/tools/_lib/geojson.ts";
import {
  decodeRoute,
  encodeRoute,
  expandTopology,
  makeTopology,
  parseWkt,
  toWkt,
} from "../../src/app/tools/_lib/interchange.ts";

test("encoded routes are 2D, use latitude deltas first and support both precision settings", () => {
  // Two zeroes, followed by signed deltas of -1 for latitude and +1 for longitude.
  const code = "??@A";
  for (const [precision, step] of [
    [5, 0.00001],
    [6, 0.000001],
  ]) {
    const coordinates = [
      [0, 0],
      [step, -step],
    ];
    assert.deepEqual(decodeRoute(code, precision), {
      type: "LineString",
      coordinates,
    });
    const source = collectionOf({
      type: "LineString",
      coordinates: coordinates.map((p) => [...p, 100]),
    });
    assert.equal(encodeRoute(source, precision), code);
  }
  const crossing: LineString = {
    type: "LineString",
    coordinates: [
      [179.123456, 0],
      [-179.111113, -30.111115],
    ],
  };
  const encoded = encodeRoute(collectionOf(crossing), 6);
  assert.deepEqual(decodeRoute(encoded, 6), crossing);
  assert.throws(() => decodeRoute(encoded, 5), /WGS/);
});

test("polyline conversion rejects incomplete, noncanonical and multi-route input", () => {
  for (const bad of ["??", "?????", "????_", "_????", "~~~~~~~????", " ?!?"]) {
    assert.throws(() => decodeRoute(bad, 5));
  }
  assert.throws(
    () => encodeRoute(parseWkt("POINT (1 2)"), 5),
    /one LineString/,
  );
  const segment = "LINESTRING (1 1,2 2)";
  assert.throws(
    () => encodeRoute(parseWkt(`${segment}\n${segment}`), 5),
    /one LineString/,
  );
});

test("WKT supports SRID 4326, multiline shapes, altitude and ordered batches without attributes", () => {
  const one = parseWkt("  SRID=4326;POINT Z (1 2 3) ");
  one.features[0].id = "private";
  one.features[0].properties = { name: "Title" };
  assert.equal(toWkt(one), "POINT Z (1 2 3)");
  const multi = parseWkt("LINESTRING (\n3 4,\n5 6\n)");
  const batch = parseWkt("POINT Z (1 2 3)\n\nLINESTRING (3 4, 5 6)");
  assert.deepEqual(batch.features[1], multi.features[0]);
  assert.deepEqual(parseWkt(toWkt(batch)), batch);
});

test("WKT rejects unsupported projections, missing or measured coordinates and partial conversions", () => {
  assert.throws(() => parseWkt("POINT (1 2"), /invalid WKT/i);
  assert.throws(() => parseWkt("SRID=3857;POINT (1 2)"), /4326/);
  assert.throws(() => parseWkt("POINT (1 2)\nPOINT (1 91)"), /row 2.*WGS/i);
  assert.throws(() => parseWkt("POINT M (1 2 3)"), /measure/i);
  assert.throws(() => parseWkt("POINT Z (1 2)"), /elevation/i);
  assert.throws(() => parseWkt("LINESTRING (1 2 3,4 5)"), /dimension/i);
  assert.throws(
    () =>
      toWkt(
        collectionOf({
          type: "LineString",
          coordinates: [
            [1, 2],
            [3, 4, 5],
          ],
        }),
      ),
    /dimension/i,
  );
  const mixed = parseWkt("POINT (1 2)\nPOINT (4 5)");
  mixed.features[1].geometry = null;
  assert.throws(() => toWkt(mixed), /Feature 2.*no geometry/i);
});

test("TopoJSON expands signed arc indexes, delta coordinates and distinct named layers", () => {
  const topology = {
    type: "Topology",
    transform: { scale: [0.5, 2], translate: [-1, 4] },
    objects: {
      route: { type: "LineString", arcs: [-1] },
      marker: { type: "Point", coordinates: [3, 1] },
    },
    arcs: [
      [
        [4, 0],
        [2, -1],
        [0, -1],
      ],
    ],
  };
  const { features } = expandTopology(JSON.stringify(topology));
  assert.deepEqual(
    features.map((f) => f.geometry),
    [
      {
        type: "LineString",
        coordinates: [
          [2, 0],
          [2, 2],
          [1, 4],
        ],
      },
      { type: "Point", coordinates: [0.5, 6] },
    ],
  );
});

test("TopoJSON transforms cannot coerce invalid positions into numeric coordinates", () => {
  const source = {
    type: "Topology",
    transform: { scale: [1, 1], translate: [0, 0] },
  };
  const cases = [
    { objects: { q: { type: "Point", coordinates: [null, false] } }, arcs: [] },
    {
      objects: {
        q: {
          type: "MultiPoint",
          coordinates: [
            [0, 0],
            ["1", 2],
          ],
        },
      },
      arcs: [],
    },
    {
      objects: { q: { type: "LineString", arcs: [0] } },
      arcs: [
        [
          [0, 0],
          [null, 1],
        ],
      ],
    },
  ];
  for (const item of cases) {
    assert.throws(() => expandTopology(JSON.stringify({ ...source, ...item })));
  }
});

test("TopoJSON shares coincident lines while preserving order, IDs, elevation and attributes", () => {
  const data: Collection = {
    type: "FeatureCollection",
    features: [0, 1].map((id) => ({
      type: "Feature",
      id,
      properties: { route: String(id) },
      geometry: {
        type: "LineString",
        coordinates: [
          [1, 2, 3],
          [4, 5, 6],
        ],
      },
    })),
  };
  const topo = makeTopology(data);
  assert.equal(topo.arcs.length, 1);
  assert.deepEqual(expandTopology(JSON.stringify(topo)), data);
  data.features[1].geometry = {
    type: "LineString",
    coordinates: [
      [1, 2, 4],
      [4, 5, 6],
    ],
  };
  assert.throws(() => makeTopology(data), /elevation/i);
});

test("invalid arcs and oversized expansions are rejected before expanding geometry", () => {
  function expand(refs: number[]) {
    return expandTopology(
      JSON.stringify({
        type: "Topology",
        objects: { route: { type: "LineString", arcs: refs } },
        arcs: [Array(1000).fill([0, 0])],
      }),
    );
  }
  assert.throws(() => expand([-2]), /arc/i);
  assert.throws(() => expand([0.5]), /arc/i);
  assert.throws(() => expand(Array(751).fill(0)), /750,000/);
});
