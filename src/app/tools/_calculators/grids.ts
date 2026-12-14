import type { Feature, Polygon } from "geojson";
import { earthRadius, type Point, radians, webLatitude } from "./geo.ts";

type Bounds = { west: number; south: number; east: number; north: number };

export function boundsFeature(
  { west, south, east, north }: Bounds,
  properties: Record<string, string | number>,
): Feature<Polygon> {
  return {
    type: "Feature",
    bbox: [west, south, east, north],
    properties,
    geometry: {
      type: "Polygon",
      coordinates: [
        [
          [west, south],
          [east, south],
          [east, north],
          [west, north],
          [west, south],
        ],
      ],
    },
  };
}

const alphabet = "0123456789bcdefghjkmnpqrstuvwxyz";

// A geohash alternately bisects longitude and latitude, beginning with longitude.
// Each base32 symbol stores five successive choices of half-interval.
function bisect(bounds: Bounds, longitude: boolean, choice: boolean | Point) {
  const low = longitude ? "west" : "south";
  const high = longitude ? "east" : "north";
  const middle = (bounds[low] + bounds[high]) / 2;
  const upper =
    typeof choice === "boolean"
      ? choice
      : (longitude ? choice.lon : choice.lat) >= middle;
  bounds[upper ? low : high] = middle;
  return upper;
}

export function encodeGeohash(location: Point, precision: number) {
  if (!Number.isInteger(precision) || precision < 1 || precision > 12)
    throw new Error("Choose a geohash length from 1 to 12.");
  const bounds = { west: -180, south: -90, east: 180, north: 90 };
  let hash = "";
  let value = 0;
  for (let i = 0; i < precision * 5; i++) {
    value = value * 2 + Number(bisect(bounds, i % 2 === 0, location));
    if (i % 5 === 4) {
      hash += alphabet[value];
      value = 0;
    }
  }
  return hash;
}

export function decodeGeohash(text: string) {
  const hash = text.trim().toLowerCase();
  if (hash.length < 1 || hash.length > 12)
    throw new Error("Enter a geohash with 1 to 12 characters.");
  const bounds = { west: -180, south: -90, east: 180, north: 90 };
  let longitude = true;
  for (const letter of hash) {
    const value = alphabet.indexOf(letter);
    if (value < 0)
      throw new Error(
        "Use digits and letters except A, I, L and O. Remove spaces and punctuation.",
      );
    for (let bit = 16; bit >= 1; bit /= 2) {
      bisect(bounds, longitude, Boolean(value & bit));
      longitude = !longitude;
    }
  }
  const center = {
    lat: (bounds.south + bounds.north) / 2,
    lon: (bounds.west + bounds.east) / 2,
  };
  const width =
    (bounds.east - bounds.west) *
    radians *
    earthRadius *
    Math.cos(center.lat * radians);
  const height = (bounds.north - bounds.south) * radians * earthRadius;
  return { hash, bounds, center, width, height };
}

function tileCount(zoom: number) {
  if (!Number.isInteger(zoom) || zoom < 0 || zoom > 30)
    throw new Error("Enter a whole zoom level from 0 to 30.");
  return 2 ** zoom;
}

export function tileAt({ lat, lon }: Point, zoom: number) {
  const count = tileCount(zoom);
  const latitude = webLatitude(lat);
  if (latitude === null) {
    throw new Error(
      "Web Mercator tiles cover latitudes from −85.05112878 to 85.05112878 degrees.",
    );
  }
  // On the eastern and southern outer edges, the last tile owns the boundary.
  const index = (fraction: number) =>
    Math.min(count - 1, Math.max(0, Math.floor(fraction * count)));
  return tileInfo(
    zoom,
    index((lon + 180) / 360),
    index((1 - Math.asinh(Math.tan(latitude * radians)) / Math.PI) / 2),
  );
}

export function tileInfo(
  zoom: number,
  x: number,
  row: number,
  scheme: "xyz" | "tms" = "xyz",
) {
  const count = tileCount(zoom);
  if (![x, row].every((n) => Number.isInteger(n) && n >= 0 && n < count)) {
    throw new Error(
      `At zoom ${zoom}, X and Y must be whole numbers from 0 to ${count - 1}.`,
    );
  }
  const y = scheme === "xyz" ? row : count - 1 - row;
  const longitude = (column: number) => (column / count) * 360 - 180;
  const latitude = (line: number) =>
    Math.atan(Math.sinh(Math.PI * (1 - (2 * line) / count))) / radians;
  const bounds = {
    west: longitude(x),
    east: longitude(x + 1),
    north: latitude(y),
    south: latitude(y + 1),
  };
  // The tile center is halfway in projected space, not halfway in degrees.
  const center = { lat: latitude(y + 0.5), lon: longitude(x + 0.5) };
  return { zoom, x, y, tmsY: count - 1 - y, bounds, center };
}
