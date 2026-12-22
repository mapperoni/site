import type { FeatureCollection, Polygon, Position } from "geojson";
import { feature } from "topojson-client";
import type { Topology } from "topojson-specification";

// The atlas stitches islands and coastlines across the 180th meridian for
// spherical projections. MapLibre clips and wraps them from planar coordinates.
// Only normalize the bundled background. A user's wide rectangle is intentional.
function unwrap(ring: Position[]) {
  const first = ring[0];
  let previous = first[0];
  const result: Position[] = ring.map(([x, y]) => {
    previous = x + 360 * Math.round((previous - x) / 360);
    return [previous, y];
  });
  // The Antarctic coast makes a complete circuit around the south pole.
  if (Math.abs(previous - first[0]) > 180)
    result.push([previous, -90], [0, -90], [first[0], -90], first);
  return result;
}

export function countryOutlines(atlas: Topology) {
  const source = feature(atlas, atlas.objects.countries);
  const world: FeatureCollection<Polygon> = {
    type: "FeatureCollection",
    features: [],
  };
  if (source.type !== "FeatureCollection") return world;
  for (const { geometry } of source.features) {
    if (geometry.type !== "MultiPolygon" && geometry.type !== "Polygon")
      continue;
    for (const rings of geometry.type === "Polygon"
      ? [geometry.coordinates]
      : geometry.coordinates) {
      world.features.push({
        type: "Feature",
        properties: {},
        geometry: { type: "Polygon", coordinates: rings.map(unwrap) },
      });
    }
  }
  return world;
}
