import { area } from "@turf/area";
import { booleanPointInPolygon } from "@turf/boolean-point-in-polygon";
import { length } from "@turf/length";
import { simplify } from "@turf/simplify";
import type { Geometry, Position } from "geojson";
import {
  bareGeometry,
  type Collection,
  extent,
  fieldNames,
  visitPositions,
} from "./geojson.ts";
import { availableKey, writeTable } from "./tables.ts";

export function bounds(data: Collection) {
  const { count, west, south, east, north } = extent(data);
  if (!count) throw new Error("The layer has no positions to bound.");
  const ll = [west, south],
    ur = [east, north];
  const geometry: Geometry =
    west !== east && north !== south
      ? {
          type: "Polygon",
          coordinates: [[ll, [east, south], ur, [west, north], ll]],
        }
      : west === east && north === south
        ? { type: "Point", coordinates: ll }
        : { type: "LineString", coordinates: [ll, ur] };
  return {
    box: [west, south, east, north],
    center: [(east + west) / 2, (north + south) / 2],
    geometry,
  };
}

function checkDateLine(
  shape: Extract<Geometry, { type: "Polygon" | "MultiPolygon" }>,
) {
  const polygons =
    shape.type === "Polygon" ? [shape.coordinates] : shape.coordinates;
  for (const polygon of polygons)
    for (const ring of polygon) {
      if (
        ring.some(
          (p, index) => index > 0 && Math.abs(p[0] - ring[index - 1][0]) > 180,
        )
      ) {
        throw new Error(
          "Split polygons at the international date line before analysis.",
        );
      }
    }
}

function eachShape(
  geometry: Geometry | null,
  visit: (shape: Exclude<Geometry, { type: "GeometryCollection" }>) => void,
) {
  if (geometry?.type === "GeometryCollection") {
    for (const child of geometry.geometries) eachShape(child, visit);
  } else if (geometry) visit(geometry);
}

export function measure(data: Collection, imperial: boolean) {
  const fields = imperial
    ? ["length_mi", "perimeter_mi", "area_acres"]
    : ["length_m", "perimeter_m", "area_m2"];
  const linear = imperial ? 1609.344 : 1;
  const square = imperial ? 4046.8564224 : 1;
  const totals = [0, 0, 0];
  const rows = data.features.map(({ geometry, id, properties }, i) => {
    let line = 0,
      perimeter = 0,
      size = 0;
    eachShape(geometry, (shape) => {
      if (shape.type === "LineString" || shape.type === "MultiLineString") {
        line +=
          length(
            { type: "Feature", properties: {}, geometry: shape },
            { units: "meters" },
          ) / linear;
      } else if (shape.type === "Polygon" || shape.type === "MultiPolygon") {
        checkDateLine(shape);
        const value = area(shape);
        if (value < 0)
          throw new Error(
            `Feature ${i + 1} has holes larger than its shell. Check the rings.`,
          );
        size += value / square;
        perimeter +=
          length(
            { type: "Feature", properties: {}, geometry: shape },
            { units: "meters" },
          ) / linear;
      }
    });
    const values = [line, perimeter, size];
    values.forEach((v, j) => {
      totals[j] += v;
    });
    return [
      id ?? i + 1,
      properties?.name ?? "",
      geometry?.type ?? "",
      ...values.map((v) => Number(v.toPrecision(10))),
    ];
  });
  return {
    totals,
    text: writeTable(["id", "name", "geometry_type", ...fields], rows),
  };
}

export function aggregate(
  points: Collection,
  areas: Collection,
  ignoreBoundary: boolean,
) {
  const positions: Position[] = [];
  for (const { geometry } of points.features) {
    if (geometry?.type === "Point") positions.push(geometry.coordinates);
    else if (geometry?.type === "MultiPoint") {
      for (const p of geometry.coordinates) positions.push(p);
    } else
      throw new Error(
        "The first layer must contain only Point and MultiPoint features.",
      );
  }
  if (!positions.length || !areas.features.length)
    throw new Error("Supply at least one point and one polygon.");
  if (positions.length * areas.features.length > 10_000_000)
    throw new Error("Split these layers into smaller batches before counting.");
  const field = availableKey(new Set(fieldNames(areas)), "point_count");
  const matched = new Set<number>();
  let work = 0;
  const features = areas.features.map((feature) => {
    const geometry = bareGeometry(feature.geometry);
    if (geometry?.type !== "Polygon" && geometry?.type !== "MultiPolygon")
      throw new Error(
        "The second layer must contain only Polygon and MultiPolygon features.",
      );
    checkDateLine(geometry);
    const { west, south, east, north, count } = extent({
      type: "FeatureCollection",
      features: [feature],
    });
    let sum = 0;
    positions.forEach((p, i) => {
      if (p[0] < west || p[1] < south || p[0] > east || p[1] > north) return;
      work += count;
      if (work > 50_000_000)
        throw new Error(
          "These boundaries require too many checks. Simplify them or split the points into batches.",
        );
      if (booleanPointInPolygon(p, geometry, { ignoreBoundary })) {
        sum++;
        matched.add(i);
      }
    });
    return { ...feature, properties: { ...feature.properties, [field]: sum } };
  });
  return {
    field,
    matched: matched.size,
    unmatched: positions.length - matched.size,
    layer: { ...areas, features },
  };
}

export function editFields(
  data: Collection,
  fields: string[],
  keepId: boolean,
): Collection {
  const keep = new Set(fields);
  return {
    type: "FeatureCollection",
    features: data.features.map(({ geometry, id, properties }) => ({
      type: "Feature",
      ...(keepId && id != null ? { id } : {}),
      geometry: bareGeometry(geometry),
      properties: Object.fromEntries(
        Object.entries(properties ?? {}).filter(([key]) => keep.has(key)),
      ),
    })),
  };
}

export function reduceGeometry(
  data: Collection,
  action: "round" | "simplify",
  value: number,
): Collection {
  if (
    action === "round" &&
    (!Number.isInteger(value) || value < 0 || value > 10)
  )
    throw new Error(
      "Choose a whole number of decimal places from 0 through 10.",
    );
  if (
    action === "simplify" &&
    (!Number.isFinite(value) || value <= 0 || value > 5)
  )
    throw new Error("Enter a tolerance greater than 0 and up to 5 degrees.");
  // This runs only inside a fresh worker. Reuse coordinates and drop old bboxes.
  return {
    type: "FeatureCollection",
    features: data.features.map((feature) => {
      const { bbox, geometry: original, ...rest } = feature;
      const geometry = bareGeometry(original);
      if (action === "round") {
        visitPositions(geometry, (position) => {
          position[0] = Number(position[0].toFixed(value));
          position[1] = Number(position[1].toFixed(value));
        });
      } else {
        eachShape(geometry, (shape) => {
          if (shape.type === "Point" || shape.type === "MultiPoint") return;
          simplify(shape, {
            tolerance: value,
            highQuality: true,
            mutate: true,
          });
        });
      }
      return { ...rest, geometry };
    }),
  };
}
