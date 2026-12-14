import type { Feature, MultiPolygon, Polygon, Position } from "geojson";

export type Point = { lat: number; lon: number };
export type PointFields = { lat: string; lon: string };

export const radians = Math.PI / 180;
export const webLimit = Math.atan(Math.sinh(Math.PI)) / radians;
export const earthRadius = 6_371_008.8;

// The commonly published 8-decimal latitude rounds just beyond the world edge.
export function webLatitude(lat: number) {
  if (Math.abs(lat) > 85.05112878) return null;
  return Math.max(-webLimit, Math.min(webLimit, lat));
}

export function readNumber(input: string, label: string) {
  const value = input.trim().replace("−", "-");
  if (
    !/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value) ||
    !Number.isFinite(Number(value))
  ) {
    throw new Error(
      `Enter a number for ${label} using a decimal point if needed.`,
    );
  }
  return Number(value);
}

export function point(lat: number, lon: number, label = ""): Point {
  if (!Number.isFinite(lat) || Math.abs(lat) > 90) {
    throw new Error(`${label}Latitude must be between −90 and 90 degrees.`);
  }
  if (!Number.isFinite(lon) || Math.abs(lon) > 180) {
    throw new Error(`${label}Longitude must be between −180 and 180 degrees.`);
  }
  return { lat, lon };
}

export function parsePoint(fields: PointFields, name = ""): Point {
  return point(
    readNumber(fields.lat, `${name} latitude`.trim()),
    readNumber(fields.lon, `${name} longitude`.trim()),
    name ? `${name} · ` : "",
  );
}

// Only split a complete lat, lon pair. A lone numeric paste stays in the current input.
export function pastedPoint(text: string) {
  if (text.length > 128) return;
  const pair = text
    .trim()
    .replaceAll("−", "-")
    .split(/\s*[,;]\s*|\s+/);
  if (
    pair.length === 2 &&
    pair.every((value) => /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(value))
  ) {
    return { lat: pair[0], lon: pair[1] };
  }
}

// Local east, north and up components of the destination's unit vector.
function components(from: Point, to: Point) {
  const a = from.lat * radians;
  const b = to.lat * radians;
  const d = (to.lon - from.lon) * radians;
  const east = Math.cos(b) * Math.sin(d);
  const north =
    Math.cos(a) * Math.sin(b) - Math.sin(a) * Math.cos(b) * Math.cos(d);
  const up =
    Math.sin(a) * Math.sin(b) + Math.cos(a) * Math.cos(b) * Math.cos(d);
  return {
    angle: Math.atan2(Math.hypot(east, north), up),
    bearing: Math.atan2(east, north),
  };
}

// The longitude is left unwrapped here so date-line crossings can be split on export.
function destination(center: Point, angle: number, bearing: number): Position {
  const phi = center.lat * radians;
  const east = Math.sin(angle) * Math.sin(bearing);
  const north = Math.sin(angle) * Math.cos(bearing);
  const x = Math.cos(phi) * Math.cos(angle) - Math.sin(phi) * north;
  const z = Math.sin(phi) * Math.cos(angle) + Math.cos(phi) * north;
  return [
    center.lon + Math.atan2(east, x) / radians,
    Math.atan2(z, Math.hypot(x, east)) / radians,
  ];
}

export function greatCircle(from: Point, to: Point) {
  const { angle, bearing } = components(from, to);
  const coincident = angle < 1e-14;
  const antipodal = Math.PI - angle < 1e-14;
  const ambiguous = coincident || antipodal;
  const [lon, lat] = destination(from, angle / 2, bearing);

  return {
    metres: coincident ? 0 : angle * earthRadius,
    initial:
      ambiguous || Math.abs(from.lat) === 90
        ? null
        : (bearing / radians + 360) % 360,
    final:
      ambiguous || Math.abs(to.lat) === 90
        ? null
        : (components(to, from).bearing / radians + 180) % 360,
    midpoint: antipodal
      ? null
      : coincident
        ? from
        : { lat, lon: lon > 180 ? lon - 360 : lon < -180 ? lon + 360 : lon },
  };
}

// A circle short of both poles can cross just one world edge. Intersect its
// straight GeoJSON edges with that meridian, then wrap only the far side.
function splitRing(vertices: Position[]): Polygon | MultiPolygon {
  const crossing = vertices.find(([x]) => Math.abs(x) > 180);
  if (!crossing)
    return { type: "Polygon", coordinates: [[...vertices, vertices[0]]] };
  const direction = Math.sign(crossing[0]);
  const edge = direction * 180;
  const near: Position[] = [];
  const far: Position[] = [];
  let [x0, y0] = vertices[vertices.length - 1];
  for (const [x, y] of vertices) {
    if ((x0 - edge) * (x - edge) < 0) {
      const latitude = y0 + ((y - y0) * (edge - x0)) / (x - x0);
      near.push([edge, latitude]);
      far.push([-edge, latitude]);
    }
    if (direction * x <= 180) near.push([x, y]);
    if (direction * x >= 180) far.push([x - 2 * edge, y]);
    [x0, y0] = [x, y];
  }
  return {
    type: "MultiPolygon",
    coordinates: [[[...near, near[0]]], [[...far, far[0]]]],
  };
}

export function circle(center: Point, metres: number, segments: number) {
  if (!Number.isFinite(metres) || metres < 1)
    throw new Error("Use a radius of at least 1 meter.");
  const angle = metres / earthRadius;
  if (angle >= (90 - Math.abs(center.lat)) * radians) {
    throw new Error(
      "Choose a smaller radius or move the center farther from the pole. The circle must stop short of both poles.",
    );
  }
  if (![64, 128, 256, 512].includes(segments))
    throw new Error("Choose 64, 128, 256 or 512 segments.");
  // Decreasing bearings trace a counterclockwise exterior ring.
  const vertices = Array.from({ length: segments }, (_, i) =>
    destination(center, angle, (-2 * Math.PI * i) / segments),
  );
  const feature: Feature<Polygon | MultiPolygon> = {
    type: "Feature",
    properties: {
      radius_m: metres,
      center_lat: center.lat,
      center_lon: center.lon,
    },
    geometry: splitRing(vertices),
  };
  return {
    feature,
    area: 4 * Math.PI * (earthRadius * Math.sin(angle / 2)) ** 2,
    circumference: 2 * Math.PI * earthRadius * Math.sin(angle),
  };
}
