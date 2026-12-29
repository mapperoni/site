import assert from "node:assert/strict";
import { test } from "node:test";

import {
  groups,
  guide,
  isTool,
  slugs,
} from "../../src/app/tools/_lib/catalog.ts";
import {
  destinations,
  routeFor,
  routeHref,
  routeTitle,
  sources,
} from "../../src/app/tools/_lib/conversions.ts";
import { discover } from "../../src/app/tools/_lib/discovery.ts";
import { execute } from "../../src/app/tools/_lib/engine.ts";
import { faqs } from "../../src/app/tools/_lib/faqs.ts";
import { destinations as handoffs } from "../../src/app/tools/_lib/handoff.ts";
import { inputDetails } from "../../src/app/tools/_lib/workspace.ts";

const tools = slugs.map((slug) => ({ slug, ...guide(slug) }));
const search = (query: string, category = "") =>
  discover(tools, groups, query, category);

test("each tool has distinct questions and a complete FAQ", () => {
  assert.deepEqual(Object.keys(faqs).sort(), [...slugs].sort());
  for (const slug of slugs) {
    const entries = faqs[slug];
    assert.ok(entries.length >= 3, slug);
    assert.equal(
      new Set(entries.map((entry) => entry.question)).size,
      entries.length,
      slug,
    );
    for (const entry of entries) {
      assert.match(entry.question, /\?$/, slug);
      const parts = [entry.answer].flat();
      const text = parts
        .map((part) => {
          if (typeof part === "string") return part;
          assert.ok(isTool(part.slug), slug);
          assert.notEqual(part.slug, slug);
          assert.ok(part.label.trim(), slug);
          return part.label;
        })
        .join("");
      assert.ok(text.trim(), slug);
    }
  }
});
test("each tool is findable by title", () => {
  for (const tool of tools)
    assert.equal(search(tool.name).matches[0]?.slug, tool.slug);
});

test("direction, punctuation, aliases and category filters", () => {
  for (const [query, slug] of [
    ["CSV → KML", "csv-to-kml"],
    ["CSV from KML", "kml-to-csv"],
    ["Convert .kmz to csv", "kml-to-csv"],
    [".SHP to geo json", "shapefile-to-geojson"],
    ["GeoJSON to shape file", "geojson-to-shapefile"],
    ["bbox", "geojson-bounding-box"],
    ["Open .kmz", "kml-viewer"],
    ["Open .tiff", "geotiff-viewer"],
    ["geo tif metadata", "geotiff-metadata-viewer"],
    ["tif to png", "geotiff-to-png"],
    ["geo json viewer", "geojson-viewer"],
    ["distance calculator", "distance-calculator"],
    ["lat/lng", "coordinate-converter"],
    ["utm", "coordinate-converter"],
    ["merge json", "merge-geojson"],
    ["map", "geojson-viewer"],
    ["survey sample size", "sample-size-calculator"],
  ])
    assert.equal(search(query).matches[0]?.slug, slug, query);
  assert.equal(search("CSV to KML", "measure").matches.length, 0);
  assert.equal(search("KML to CSV").matches.length, 1);
  assert.match(search("CSV to KMZ").notice ?? "", /input formats/);
  assert.match(search("KMZ to KML").notice ?? "", /archive/);
  assert.equal(search("GeoJSON to TCX").matches.length, 0);
  assert.equal(
    search("", "surveys").matches.length,
    tools.filter((t) => t.group === "surveys").length,
  );
});

test("picker routes resolve to existing tools, use the shortest path and match search", () => {
  for (const input of sources)
    for (const output of destinations) {
      const route = routeFor(input, output);
      if (input === output) {
        assert.equal(route, undefined);
        continue;
      }
      assert.ok(route);
      assert.ok(isTool(route.first));
      const { matches, route: found } = search(routeTitle(route));
      const direct =
        input === "geojson" ||
        (input === "kml" && output === "viewer") ||
        output === "geojson" ||
        isTool(`${input}-to-${output}`);
      assert.equal(!route.next, direct, routeTitle(route));
      if (route.next) {
        assert.ok(isTool(route.next));
        assert.ok(inputDetails(route.next)[0].accept.includes(".geojson"));
        assert.ok(
          handoffs("geojson").some((step) => step.slug === route.next),
          routeTitle(route),
        );
        assert.deepEqual(found, route);
      } else assert.equal(matches[0]?.slug, route.first);
    }
  const view = search("view zipped .shp").route;
  assert.ok(view);
  assert.equal(
    routeHref(view),
    "/tools/shapefile-to-geojson#next=geojson-viewer",
  );
  const convert = search(".tsv to .shp").route;
  assert.ok(convert);
  assert.equal(
    routeHref(convert),
    "/tools/csv-to-geojson#next=geojson-to-shapefile",
  );
});

test("two-step examples in the guides work with the real converter outputs", async () => {
  for (const [from, to] of [
    ["csv", "shapefile"],
    ["kml", "wkt"],
    ["shapefile", "csv"],
    ["gpx", "kml"],
    ["tcx", "gpx"],
    ["wkt", "viewer"],
    ["topojson", "kml"],
  ] as const) {
    const route = routeFor(from, to);
    assert.ok(route?.next);
    const first = await execute({
      task: "example",
      slug: route.first,
      sources: [],
      options: {},
    });
    assert.ok("result" in first);
    const second = await execute({
      task: "convert",
      slug: route.next,
      sources: [new File([first.result.text], "features.geojson")],
      options: {},
    });
    assert.ok("result" in second, routeTitle(route));
    const ext = to === "shapefile" ? "zip" : to === "viewer" ? "geojson" : to;
    assert.equal(second.result.extension, ext);
  }
});
