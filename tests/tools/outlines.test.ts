import assert from "node:assert/strict";
import { test } from "node:test";
import type { Topology } from "topojson-specification";
import countries from "world-atlas/countries-110m.json" with { type: "json" };
import { countryOutlines } from "../../src/app/tools/_lib/outlines.ts";

test("the local map background has closed rings and no strokes across the date line", () => {
  const world = countryOutlines(countries as unknown as Topology);
  assert.ok(world.features.length > 170);
  let wrapped = false;
  for (const { geometry } of world.features) {
    for (const ring of geometry.coordinates) {
      assert.deepEqual(ring[0], ring.at(-1));
      for (let i = 1; i < ring.length; i++) {
        if (Math.abs(ring[i][0]) > 180) wrapped = true;
        assert.ok(Math.abs(ring[i][0] - ring[i - 1][0]) <= 180);
      }
    }
  }
  assert.ok(wrapped);
});
