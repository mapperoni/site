import polyline from "@mapbox/polyline";
import { geojsonToWKT, wktToGeoJSON } from "@terraformer/wkt";
import type { Geometry } from "geojson";
import { feature } from "topojson-client";
import { topology } from "topojson-server";
import type { Topology } from "topojson-specification";
import {
  type Collection,
  checkGeometry,
  collectionOf,
  object,
  parseJson,
  visitPositions,
} from "./geojson.ts";

export function decodeRoute(text: string, precision: number) {
  if (!/^[?-~]+$/.test(text) || text.length > 1_000_000)
    throw new Error(
      "Paste a raw polyline string up to one million characters long.",
    );
  let n = 0,
    bytes = 0;
  for (const char of text) {
    if (++bytes > 6)
      throw new Error(
        "Check the encoded polyline for extra or escaped characters.",
      );
    if (char.charCodeAt(0) < 95) {
      n++;
      bytes = 0;
    }
  }
  if (bytes || n < 4 || n % 2 || n > 500_000)
    throw new Error(
      "Use a complete encoded polyline with 2 to 250,000 positions.",
    );
  const route = polyline.toGeoJSON(text, precision);
  checkGeometry(route);
  if (polyline.fromGeoJSON(route, precision) !== text)
    throw new Error("The encoded route contains an invalid coordinate.");
  return route;
}

export function encodeRoute(data: Collection, precision: number) {
  const geometry = data.features[0]?.geometry;
  if (data.features.length !== 1 || geometry?.type !== "LineString")
    throw new Error("An encoded polyline needs exactly one LineString.");
  const result = polyline.fromGeoJSON(geometry, precision);
  if (
    !result ||
    geometry.coordinates.length > 250_000 ||
    result.length > 1_000_000
  )
    throw new Error("Split this line into shorter routes before encoding.");
  return result;
}

function checkDimensions(shape: Geometry, dimensions?: number) {
  visitPositions(shape, (p) => {
    dimensions ??= p.length;
    if (p.length !== dimensions)
      throw new Error(
        "Use consistent dimensions for every WKT coordinate. Each Z position needs an elevation.",
      );
  });
}

export function parseWkt(text: string): Collection {
  function parseOne(value: string) {
    value = value.trim();
    if (/^SRID=/i.test(value) && !/^SRID=4326;/i.test(value))
      throw new Error("Transform this WKT to SRID 4326 first.");
    if (/\bZ?M\s*\(/i.test(value))
      throw new Error(
        "Remove the WKT measure (M) before conversion. A third GeoJSON coordinate represents elevation.",
      );
    let shape: unknown;
    try {
      shape = wktToGeoJSON(value.replace(/^SRID=4326;/i, "").trim());
    } catch {
      throw new Error(
        "Invalid WKT. Check the geometry type, parentheses and coordinate pairs.",
      );
    }
    checkGeometry(shape);
    checkDimensions(shape, /\bZ\s*\(/i.test(value) ? 3 : undefined);
    return { type: "Feature" as const, geometry: shape, properties: {} };
  }
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
  if (
    lines.length > 1 &&
    lines.every((line) => /^(?:SRID=\d+;)?[a-z]+/i.test(line))
  ) {
    return {
      type: "FeatureCollection",
      features: lines.map((line, i) => {
        try {
          return parseOne(line);
        } catch (error) {
          throw new Error(
            `WKT row ${i + 1}. ${error instanceof Error ? error.message : "Check the geometry."}`,
          );
        }
      }),
    };
  }
  return { type: "FeatureCollection", features: [parseOne(text)] };
}

export function toWkt(data: Collection) {
  return data.features
    .map(({ geometry }, i) => {
      if (!geometry)
        throw new Error(
          `Feature ${i + 1} has no geometry. Remove empty shapes before converting to WKT.`,
        );
      checkDimensions(geometry);
      const text = geojsonToWKT(geometry);
      if (!text || /undefined|NaN/.test(text))
        throw new Error(
          `Unable to write feature ${i + 1}. Check its geometry.`,
        );
      return text;
    })
    .join("\n");
}

export function makeTopology(data: Collection) {
  // TopoJSON shares arcs by XY. Coincident vertices with different elevations
  // would otherwise silently inherit the first feature's Z values.
  const elevations = new Map<string, number | undefined>();
  for (const { geometry } of data.features)
    visitPositions(geometry, ([x, y, z]) => {
      const key = `${x},${y}`;
      if (elevations.has(key) && z !== elevations.get(key))
        throw new Error(
          "Features share a position with different elevations. Use 2D coordinates or keep the original GeoJSON.",
        );
      elevations.set(key, z);
    });
  return topology({ layer: data });
}

// A short file can reference the same long arc thousands of times. Account
// for expanded coordinates before asking topojson-client to allocate them.
export function expandTopology(text: string): Collection {
  const value = parseJson(text);
  if (
    !object(value) ||
    value.type !== "Topology" ||
    !object(value.objects) ||
    !Array.isArray(value.arcs)
  )
    throw new Error(
      "Choose TopoJSON with an objects dictionary and an arcs array.",
    );
  const arcs: unknown[] = value.arcs;
  let expanded = 0;
  const invalid = new Error(
    "This topology contains an invalid geometry or arc reference.",
  );
  // Validate before decoding. Applying a transform would coerce nulls and
  // booleans to numbers, producing a plausible but incorrect location.
  function position(p: unknown, pair = false) {
    if (
      !Array.isArray(p) ||
      (p.length !== 2 && (pair || p.length !== 3)) ||
      !p.every(Number.isFinite)
    )
      throw invalid;
  }
  if (value.transform !== undefined) {
    if (!object(value.transform)) throw invalid;
    position(value.transform.scale, true);
    position(value.transform.translate, true);
  }
  for (const arc of arcs) {
    if (!Array.isArray(arc) || arc.length < 2) throw invalid;
    for (const p of arc) position(p);
  }
  function count(ref: unknown, depth: number) {
    if (depth > 3) throw invalid;
    if (Array.isArray(ref)) {
      for (const index of ref) count(index, depth + 1);
    } else {
      if (typeof ref !== "number" || !Number.isSafeInteger(ref)) throw invalid;
      const arc = arcs[ref < 0 ? -ref - 1 : ref];
      if (!Array.isArray(arc) || arc.length < 2) throw invalid;
      expanded += arc.length;
      if (expanded > 750_000)
        throw new Error(
          "This topology expands to more than 750,000 positions. Split it into smaller files.",
        );
    }
  }
  function inspect(o: unknown, depth = 0) {
    if (!object(o) || depth > 8) throw invalid;
    if (o.type === "GeometryCollection" && Array.isArray(o.geometries)) {
      for (const child of o.geometries) inspect(child, depth + 1);
    } else if (o.type === "Point") {
      position(o.coordinates);
    } else if (o.type === "MultiPoint") {
      if (!Array.isArray(o.coordinates)) throw invalid;
      for (const p of o.coordinates) position(p);
    } else if (
      o.type === "LineString" ||
      o.type === "MultiLineString" ||
      o.type === "Polygon" ||
      o.type === "MultiPolygon"
    ) {
      count(o.arcs, 0);
    } else if (o.type !== null) throw invalid;
  }
  for (const object of Object.values(value.objects)) inspect(object);
  try {
    const topo = value as unknown as Topology;
    const features = Object.values(topo.objects).flatMap(
      (obj) => collectionOf(feature(topo, obj)).features,
    );
    return { type: "FeatureCollection", features };
  } catch {
    throw invalid;
  }
}
