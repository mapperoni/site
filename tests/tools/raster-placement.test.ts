import assert from "node:assert/strict";
import { test } from "node:test";
import proj4 from "proj4";
import { transform } from "../../src/app/tools/_lib/raster/grid.ts";
import {
  mercator,
  placementAffine,
  placementBounds,
} from "../../src/app/tools/_lib/raster/placement.ts";

function near(actual: number[], expected: number[]) {
  actual.forEach((n, i) => {
    assert.ok(
      Math.abs(n - expected[i]) < 1e-7,
      `${n} differs from ${expected[i]}`,
    );
  });
}

test("manual alignment keeps the chosen landmark at the image centre after rotation", () => {
  const lng = -122.3933,
    lat = 37.7955;
  const center = mercator(lng, lat);
  const [x, y] = proj4("EPSG:4326", "EPSG:3857", [lng, lat]);
  near([center.x, center.y], [x, y]);
  const placement = { ...center, angle: 90, scale: 2 };
  const affine = placementAffine(placement, 200, 100);
  near(transform(affine, 100, 50), [x, y]);
  near(transform(affine, 0, 0), [x + 100, y + 200]);
  near(transform(affine, 200, 100), [x - 100, y - 200]);
  const [west, south, east, north] = placementBounds(placement, 200, 100);
  near(proj4("EPSG:4326", "EPSG:3857", [west, south]), [x - 100, y - 200]);
  near(proj4("EPSG:4326", "EPSG:3857", [east, north]), [x + 100, y + 200]);
});
