import proj4 from "proj4";
import { type Point, point, webLatitude } from "./geo.ts";

const worldMetres = Math.PI * 6_378_137;
type Axis = "lat" | "lon";
const directions = { lat: "NS", lon: "EW" };

export function formatDms(value: number, axis: Axis) {
  // Round the full angle first so a carry never produces 60 seconds or minutes.
  const units = Math.round(Math.abs(value) * 36_000_000);
  const degrees = Math.floor(units / 36_000_000);
  const minutes = Math.floor(units / 600_000) % 60;
  const seconds = (units % 600_000) / 10_000;
  const hemisphere = directions[axis][value < 0 ? 1 : 0];
  return `${degrees}° ${minutes}′ ${seconds}″ ${hemisphere}`;
}

export function parseDms(input: string, axis: Axis) {
  const label = axis === "lat" ? "latitude" : "longitude";
  const parts = input
    .trim()
    .replace("−", "-")
    .match(
      /^([+-]?)(\d{1,3})(?:\s*[°:]\s*|\s+)(\d{1,2})(?:\s*['′:]\s*|\s+)(\d{1,2}(?:\.\d+)?)\s*(?:["″]|'')?\s*([NSEW]?)$/i,
    );
  if (!parts)
    throw new Error(
      `Enter ${label} as degrees, minutes and seconds, separated by spaces or symbols.`,
    );
  const [, sign, deg, min, sec, suffix] = parts;
  const direction = suffix.toUpperCase();
  if (!directions[axis].includes(direction)) {
    throw new Error(
      `Use ${directions[axis][0]} or ${directions[axis][1]} for ${label}.`,
    );
  }
  if (Number(min) >= 60 || Number(sec) >= 60) {
    throw new Error(
      `Minutes and seconds for ${label} must each be less than 60.`,
    );
  }
  const negative = direction === "S" || direction === "W";
  if (direction && sign && negative !== (sign === "-")) {
    throw new Error(
      `Check the sign and hemisphere for ${label}. They disagree.`,
    );
  }
  const value = Number(deg) + Number(min) / 60 + Number(sec) / 3600;
  if (value > (axis === "lat" ? 90 : 180))
    throw new Error(`Check the degrees for ${label}. They are out of range.`);
  return negative || sign === "-" ? -value : value;
}

export function utmZone({ lat, lon }: Point) {
  if (lat < -80 || lat > 84) return null;
  // Special UTM zones in southwest Norway and Svalbard.
  if (lat >= 56 && lat < 64 && lon >= 3 && lon < 12) return 32;
  if (lat >= 72 && lon >= 0 && lon < 42) {
    if (lon < 9) return 31;
    if (lon < 21) return 33;
    if (lon < 33) return 35;
    return 37;
  }
  return Math.min(60, Math.floor((lon + 180) / 6) + 1);
}

type Hemisphere = "N" | "S";
type Utm = {
  zone: number;
  hemisphere: Hemisphere;
  easting: number;
  northing: number;
};
function utmCrs(zone: number, hemisphere: Hemisphere) {
  return `EPSG:${(hemisphere === "S" ? 32700 : 32600) + zone}`;
}

export function fromUtm({ zone, hemisphere, easting, northing }: Utm) {
  if (!Number.isInteger(zone) || zone < 1 || zone > 60)
    throw new Error("Enter a whole UTM zone number from 1 to 60.");
  if (!(easting >= 100_000 && easting <= 900_000))
    throw new Error("Easting must be between 100000 and 900000 meters.");
  if (!(northing >= 0 && northing <= 10_000_000))
    throw new Error("Northing must be between 0 and 10000000 meters.");
  const [lon, lat] = proj4(utmCrs(zone, hemisphere), "EPSG:4326", [
    easting,
    northing,
  ]);
  // Sub-centimeter tolerance keeps rounded coordinates at the limits usable.
  if (lat < -80.0000001 || lat > 84.0000001)
    throw new Error(
      "Check the northing and hemisphere. This point is outside the UTM latitude range.",
    );
  return point(Math.min(84, Math.max(-80, lat)), lon);
}

export function toUtm(
  location: Point,
  source?: { zone: number; hemisphere: Hemisphere },
) {
  const zone = source?.zone ?? utmZone(location);
  if (!zone) return null;
  const hemisphere = source?.hemisphere ?? (location.lat < 0 ? "S" : "N");
  const epsg = utmCrs(zone, hemisphere);
  const [easting, northing] = proj4("EPSG:4326", epsg, [
    location.lon,
    location.lat,
  ]);
  return { zone, hemisphere, easting, northing, epsg };
}

export function fromMercator(x: number, y: number) {
  if (![x, y].every((n) => Math.abs(n) <= worldMetres + 0.001)) {
    throw new Error(
      "Web Mercator X and Y must be within ±20037508.343 meters.",
    );
  }
  const clamp = (n: number) => Math.min(worldMetres, Math.max(-worldMetres, n));
  const [lon, lat] = proj4("EPSG:3857", "EPSG:4326", [clamp(x), clamp(y)]);
  return point(lat, Math.min(180, Math.max(-180, lon)));
}

export function toMercator({ lat, lon }: Point) {
  const latitude = webLatitude(lat);
  if (latitude === null) return null;
  const [x, y] = proj4("EPSG:4326", "EPSG:3857", [lon, latitude]);
  return { x, y };
}
