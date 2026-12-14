import assert from "node:assert/strict";
import test from "node:test";
import type { Collection } from "../../src/app/tools/_lib/geojson.ts";
import {
  csvToGeoJson,
  geoJsonToCsv,
  joinCsv,
  suggestColumns,
  table,
  writeTable,
} from "../../src/app/tools/_lib/tables.ts";

test("CSV points use longitude first and keep quoted and numeric-looking attributes as text", () => {
  const csv = '\ufeffCode;LAT;lng;note\r\n001;1.2e1;-.5;"A; ""B""\r\nnext"';
  assert.deepEqual(csvToGeoJson(csv, {}).features, [
    {
      type: "Feature",
      properties: { Code: "001", note: 'A; "B"\r\nnext' },
      geometry: { type: "Point", coordinates: [-0.5, 12] },
    },
  ]);
  const custom = csvToGeoJson("north\teast\tid\n-20\t0\t1", {
    latitude: "north",
    longitude: "east",
  });
  assert.deepEqual(custom.features[0].geometry, {
    type: "Point",
    coordinates: [0, -20],
  });
});

test("full geometry columns preserve altitude, null geometry and non-point shapes through CSV", () => {
  const data: Collection = {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        id: 0,
        geometry: { type: "Point", coordinates: [-73.2, 42, 12] },
        properties: {
          feature_id: "local",
          longitude: "west",
          nested: [true, 2],
        },
      },
      {
        type: "Feature",
        id: "003",
        geometry: {
          type: "LineString",
          coordinates: [
            [1, 2],
            [3, 4],
          ],
        },
        properties: { geometry_geojson: "original", longitude_2: "x" },
      },
      { type: "Feature", geometry: null, properties: null },
    ],
  };
  const csv = geoJsonToCsv(data);
  const { header, rows } = table(csv);
  assert.equal(suggestColumns(header).csvMode, "geometry");
  assert.deepEqual(
    rows.map((row) => row.slice(0, 3)),
    [
      ["0", "-73.2", "42"],
      ["003", "", ""],
      ["", "", ""],
    ],
  );
  const back = csvToGeoJson(csv, {});
  assert.deepEqual(
    back.features.map((f) => f.geometry),
    data.features.map((f) => f.geometry),
  );
  const [point, line] = back.features;
  assert.equal(point.properties?.feature_id_2, "local");
  assert.equal(point.properties?.longitude_2, "west");
  assert.equal(point.properties?.nested, "[true,2]");
  assert.equal(line.properties?.geometry_geojson_2, "original");
  assert.equal(line.properties?.longitude_2_2, "x");
});

test("geometry_geojson takes precedence over a generic geometry field and point columns", () => {
  const csv = writeTable(
    ["geometry", "longitude", "latitude", "geometry_geojson"],
    [["survey area", "1", "0", { type: "Point", coordinates: [3, 4, 5] }]],
  );
  const [point] = csvToGeoJson(csv, {}).features;
  assert.deepEqual(point.geometry, { type: "Point", coordinates: [3, 4, 5] });
  assert.equal(point.properties?.geometry, "survey area");
});

test("invalid rows and selections report errors without silently dropping data", () => {
  assert.throws(() => table("a, a\n1,2"), /unique/i);
  assert.throws(() => table("a,b\n1,2\n3"), /row 3/i);
  assert.throws(() => table('a,b\n1,"open'), /quotation/i);
  assert.throws(
    () => csvToGeoJson("x,y\n0,1", { latitude: "x" }),
    /different/i,
  );
  assert.throws(
    () => csvToGeoJson("longitude,latitude\n,0", {}),
    /row 2.*numeric/i,
  );
  assert.throws(() => csvToGeoJson("x,y\n0,1\n12,91", {}), /row 3.*WGS/i);
  assert.throws(
    () => csvToGeoJson("geometry_geojson\nbad", {}),
    /row 2.*JSON/i,
  );
  assert.throws(() => csvToGeoJson("geometry_geojson\n{}", {}), /row 2.*type/i);
});

test("spreadsheet export protects formulas in both headings and values while keeping negative coordinates numeric", () => {
  const csv = writeTable(
    ["=A", "@B", "c", "d", "e", "f"],
    [["+A1", "\t =sum(A:A)", "-x", "＠name", -73.2, "+2.5e-3"]],
  );
  const { header, rows } = table(csv);
  assert.deepEqual(header.slice(0, 2), ["'=A", "'@B"]);
  assert.deepEqual(rows[0], [
    "'+A1",
    "'\t =sum(A:A)",
    "'-x",
    "'＠name",
    "-73.2",
    "+2.5e-3",
  ]);
});

test("header normalization leaves blank and colliding fields separately readable", () => {
  const names = ["=name", "'=name", " lon ", "lon", "  ", ""];
  const values = names.map((_, i) => String(i));
  const { header, rows } = table(writeTable(names, [values]));
  assert.equal(new Set(header).size, names.length);
  assert.ok(header.every((name) => !!name && !name.startsWith("=")));
  assert.deepEqual(rows, [values]);
});

test("left joins prefer submission_id over other common fields and preserve order and leading zeros", () => {
  const first = "name,submission_id,name_2\nA,001,a\nB,1,b\nC,001,c\nD,,d";
  const lookup = "name,submission_id\nDistrict, 001 \nOther,02";
  const { text, matches, unmatched } = joinCsv(first, lookup, {});
  assert.deepEqual([matches, unmatched], [2, 2]);
  assert.deepEqual(table(text), {
    header: ["name", "submission_id", "name_2", "name_3"],
    rows: [
      ["A", "001", "a", "District"],
      ["B", "1", "b", ""],
      ["C", "001", "c", "District"],
      ["D", "", "d", ""],
    ],
  });
});

test("custom join columns require one nonempty lookup key per record", () => {
  const first = "place,code\nBeach,S";
  const lookup = "district|key\nSouth|S";
  const options = { left: "code", right: "key" };
  assert.deepEqual(table(joinCsv(first, lookup, options).text).rows, [
    ["Beach", "S", "South"],
  ]);
  assert.throws(
    () => joinCsv(first, `${lookup}\nWest| S`, options),
    /row 3.*duplicate/i,
  );
  assert.throws(
    () => joinCsv(first, `${lookup}\nNorth|`, options),
    /row 3.*empty/i,
  );
  assert.throws(() => joinCsv(first, "key\nS", options), /other column/i);
});

test("a small lookup cannot multiply into an oversized CSV result", () => {
  const first = `id,row\n${"1,a\n".repeat(800)}`;
  const second = `id,description\n1,${"x".repeat(65536)}`;
  assert.throws(
    () => joinCsv(first, second, {}),
    /48|large|size|exceed|split/i,
  );
});
