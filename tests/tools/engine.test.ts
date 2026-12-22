import assert from "node:assert/strict";
import { test } from "node:test";
import { catalog, isTool, slugs } from "../../src/app/tools/_lib/catalog.ts";
import { execute } from "../../src/app/tools/_lib/engine.ts";
import { readGeoJson } from "../../src/app/tools/_lib/geojson.ts";
import { table } from "../../src/app/tools/_lib/tables.ts";
import {
  type FileSlug,
  inputDetails,
  type Job,
  maxBytes,
} from "../../src/app/tools/_lib/workspace.ts";

test("tool URLs and related links are unique, present and discoverable", () => {
  const titles = new Set<string>();
  for (const slug of slugs) {
    assert.match(slug, /^[a-z0-9]+(-[a-z0-9]+)*$/);
    const { name, related } = catalog[slug];
    assert.ok(!titles.has(name));
    titles.add(name);
    assert.ok(related.length > 0);
    assert.ok(
      slugs.some((key) =>
        (catalog[key].related as readonly string[]).includes(slug),
      ),
      `No related link points to ${slug}`,
    );
    for (const target of related)
      assert.ok(isTool(target) && target !== slug, `${slug} → ${target}`);
  }
  assert.ok(!isTool("toString"));
});

test("a numeric identifier cannot silently turn into a different integer or null", () => {
  for (const id of ["9223372036854775807", "1e400"]) {
    assert.throws(
      () =>
        readGeoJson(
          `{"type":"Feature","geometry":null,"properties":{"id":${id}}}`,
        ),
      /too large/,
    );
    assert.doesNotThrow(() =>
      readGeoJson(
        `{"type":"Feature","geometry":null,"properties":{"id":"${id}"}}`,
      ),
    );
  }
});

for (const slug of slugs.filter((s): s is FileSlug => "action" in catalog[s])) {
  test(`${slug} processes its example and the equivalent file input`, async () => {
    const response = await execute({
      slug,
      sources: [],
      options: {},
      task: "example",
    });
    assert.ok(
      "result" in response && response.example,
      JSON.stringify(response).slice(0, 300),
    );
    const { example, result, inspection } = response;
    const inputs = inputDetails(slug);
    assert.equal(example.length, inputs.length);
    const files = example.map(
      (source, i) =>
        new File([source], `fixture${inputs[i].accept.split(",")[0]}`),
    );
    const rerun = await execute({
      slug,
      sources: files,
      task: "convert",
      options: inspection?.options ?? {},
    });
    assert.ok("result" in rerun);
    assert.equal(rerun.result.text, result.text);
    assert.ok(result.text.length > 0);
    if (result.extension === "geojson") readGeoJson(result.text);
    if (result.extension === "zip") {
      assert.ok(result.archive && rerun.result.archive);
      const roundTrip = await execute({
        slug: "shapefile-to-geojson",
        sources: [new File([result.archive], "points.zip")],
        task: "convert",
        options: {},
      });
      assert.ok("result" in roundTrip);
      const features = JSON.parse(roundTrip.result.text).features;
      assert.deepEqual(
        features.map(
          (row: { properties: { name: string } }) => row.properties.name,
        ),
        ["Picnic table", "Fountain"],
      );
    }
  });
}

test("KML labels preserve other name columns, markup and leading zeroes through CSV", async () => {
  const file = await execute({
    slug: "csv-to-kml",
    task: "convert",
    sources: [
      "id,name,name_2,place,longitude,latitude\n001,Origin,Extra,Park & field,-123,50",
    ],
    options: { labelColumn: "place" },
  });
  assert.ok("result" in file);
  const result = await execute({
    slug: "kml-to-csv",
    task: "convert",
    sources: [file.result.text],
    options: {},
  });
  assert.ok("result" in result);
  const { header, rows } = table(result.result.text);
  const row = Object.fromEntries(header.map((key, i) => [key, rows[0][i]]));
  assert.equal(row.name, "Park & field");
  assert.equal(row.name_2, "Extra");
  assert.equal(row.name_3, "Origin");
  assert.equal(row.id, "001");
  assert.equal(row.longitude, "-123");
});

test("a blank tab-separated final cell is kept when the source file ends", async () => {
  const input = "latitude\tlongitude\tplace\n0\t1\t";
  const run = await execute({
    slug: "csv-to-geojson",
    task: "convert",
    options: {},
    sources: [input],
  });
  assert.ok("result" in run);
  assert.deepEqual(JSON.parse(run.result.text).features[0].properties, {
    place: "",
  });
});

test("an encoded polyline can start with an opening brace", async () => {
  const run = await execute({
    task: "convert",
    slug: "polyline-encoder-decoder",
    sources: ["{@?SS"],
    options: {},
  });
  assert.ok("result" in run);
  assert.deepEqual(JSON.parse(run.result.text), {
    type: "LineString",
    coordinates: [
      [0, 0.0003],
      [0.0001, 0.0004],
    ],
  });
});

test("CSV inference and custom field selection are separate from conversion", async () => {
  const job: Job = {
    slug: "csv-to-geojson",
    sources: ["site,north,east\n001,43,-71"],
    options: {},
    task: "inspect",
  };
  const inspected = await execute(job);
  assert.ok("inspection" in inspected && inspected.inspection);
  assert.deepEqual(inspected.inspection.columns, [["site", "north", "east"]]);
  const run = { ...job, task: "convert" as const };
  assert.ok("error" in (await execute(run)));
  const mapped = await execute({
    ...run,
    options: { latitude: "north", longitude: "east" },
  });
  assert.ok("result" in mapped);
  assert.deepEqual(JSON.parse(mapped.result.text).features, [
    {
      type: "Feature",
      geometry: { type: "Point", coordinates: [-71, 43] },
      properties: { site: "001" },
    },
  ]);
});

test("failed jobs explain invalid, empty or oversized input without partial output", async () => {
  const job: Job = {
    slug: "geojson-validator",
    sources: [],
    options: {},
    task: "convert",
  };
  for (const source of [
    "",
    ' {\n "example": }',
    new File([new Uint8Array([255, 255])], "broken.json"),
    new ArrayBuffer(maxBytes + 1),
  ]) {
    const result = await execute({ ...job, sources: [source] });
    assert.ok("error" in result && result.error.length > 0);
    assert.ok(!("result" in result));
  }
});

test("the bounding box preview gets geometry only, separate from the downloadable result", async () => {
  const line = {
    type: "LineString",
    coordinates: [
      [-84.7, 41],
      [-85, 42],
      [-83.1, 40.8],
    ],
  };
  const point = { type: "Point", coordinates: [-86, 40] };
  const source = JSON.stringify({
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        id: "private",
        properties: { contact: "hidden" },
        geometry: { ...line, bbox: [1, 1, 2, 2], note: "internal" },
      },
      { type: "Feature", properties: null, geometry: null },
      {
        type: "Feature",
        properties: { secret: 12 },
        geometry: {
          type: "GeometryCollection",
          geometries: [{ ...point, note: "internal" }],
        },
      },
    ],
  });
  const response = await execute({
    slug: "geojson-bounding-box",
    task: "convert",
    sources: [source],
    options: {},
  });
  assert.ok("result" in response);
  const { originals, bounds, text } = response.result;
  assert.equal(response.result.polygons, true);
  assert.deepEqual(originals, [
    line,
    { type: "GeometryCollection", geometries: [point] },
  ]);
  assert.equal(bounds, "-86,40,-83.1,42");
  assert.deepEqual(JSON.parse(text), {
    type: "Polygon",
    coordinates: [
      [
        [-86, 40],
        [-83.1, 40],
        [-83.1, 42],
        [-86, 42],
        [-86, 40],
      ],
    ],
  });
});

test("history can reuse identical files but retains a changed formatting result", async () => {
  const text = '{"type":"Point","coordinates":[1,2]}';
  const sources = [new File([text], "point.geojson")];
  for (const compact of [true, false]) {
    const response = await execute({
      slug: "geojson-validator",
      task: "convert",
      sources,
      options: { compact },
    });
    assert.ok("result" in response);
    assert.equal(!!response.result.unchanged, compact);
  }
});
