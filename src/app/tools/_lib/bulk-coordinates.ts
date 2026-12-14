import { point, readNumber } from "../_calculators/geo.ts";
import {
  formatDms,
  fromMercator,
  fromUtm,
  parseDms,
  toMercator,
  toUtm,
} from "../_calculators/projections.ts";
import { availableKey, table, writeTable } from "./tables.ts";

export type GridColumns = {
  projection?: "decimal" | "dms" | "utm" | "mercator";
  latitude?: string;
  longitude?: string;
  easting?: string;
  northing?: string;
  zone?: string;
  hemisphere?: string;
};

const fields = [
  "latitude_dd",
  "longitude_dd",
  "latitude_dms",
  "longitude_dms",
  "utm_zone",
  "utm_hemisphere",
  "utm_easting_m",
  "utm_northing_m",
  "utm_epsg",
  "web_mercator_x_m",
  "web_mercator_y_m",
];

export function suggestGrid(headers: string[]): GridColumns {
  const names = headers.map((name) =>
    name.toLowerCase().replace(/[\s_.()-]/g, ""),
  );
  const find = (pattern: RegExp) =>
    headers[names.findIndex((name) => pattern.test(name))];
  const latitude = find(/^lat(?:itude)?dd$/) ?? find(/^lat(?:itude)?$/);
  const longitude =
    find(/^lon(?:gitude)?dd$/) ?? find(/^(?:lon(?:gitude|g)?|lng)$/);
  const dmsLat = find(/^lat(?:itude)?dms$/);
  const dmsLon = find(/^(?:lon(?:gitude|g)?|lng)dms$/);
  const zone = find(/^(?:utm)?zone(?:number)?$/);
  const hemisphere = find(/^(?:utm)?hem(?:i|isphere)?$/);
  const easting = find(/^(?:utm)?east(?:ing)?m?$/);
  const northing = find(/^(?:utm)?north(?:ing)?m?$/);
  const x = find(/^(?:(?:web)?mercator|epsg3857)?xm?$/);
  const y = find(/^(?:(?:web)?mercator|epsg3857)?ym?$/);
  const projection =
    latitude && longitude
      ? "decimal"
      : dmsLat && dmsLon
        ? "dms"
        : (easting && northing) || (zone && x && y)
          ? "utm"
          : x && y
            ? "mercator"
            : "decimal";
  return {
    projection,
    latitude: projection === "dms" ? dmsLat : (latitude ?? dmsLat),
    longitude: projection === "dms" ? dmsLon : (longitude ?? dmsLon),
    easting: easting ?? x,
    northing: northing ?? y,
    zone,
    hemisphere,
  };
}

function inputColumns(header: string[], grid: GridColumns) {
  const used = new Set<number>();
  function column(name: string | undefined, label: string) {
    const index = header.indexOf(name ?? "");
    if (index < 0) throw new Error(`Choose a column for ${label}.`);
    if (used.has(index))
      throw new Error("Use a different column for each coordinate field.");
    used.add(index);
    return index;
  }

  const { projection = "decimal" } = grid;
  const geographic = projection === "decimal" || projection === "dms";
  return {
    projection,
    first: geographic
      ? column(grid.latitude, "latitude")
      : column(grid.easting, projection === "utm" ? "easting" : "X"),
    second: geographic
      ? column(grid.longitude, "longitude")
      : column(grid.northing, projection === "utm" ? "northing" : "Y"),
    zone: projection === "utm" ? column(grid.zone, "the UTM zone") : -1,
    hemisphere:
      projection === "utm" && grid.hemisphere
        ? column(grid.hemisphere, "the hemisphere")
        : -1,
  };
}

function readZone(text: string, separate?: string) {
  const parts = text
    .trim()
    .toUpperCase()
    .match(/^(\d{1,2})\s*([NS])?$/);
  if (!parts)
    throw new Error("Use a UTM zone from 1 to 60 with N or S, such as 10N.");
  const suffix = parts[2];
  const hemisphere = separate?.trim().toUpperCase() || suffix;
  if (hemisphere !== "N" && hemisphere !== "S")
    throw new Error(
      "Add N or S to the UTM zone or select a hemisphere column containing N or S.",
    );
  if (suffix && suffix !== hemisphere)
    throw new Error("The UTM zone suffix and hemisphere column disagree.");
  return { zone: Number(parts[1]), hemisphere } as const;
}

function numeric(text: string, label: string) {
  // Spreadsheets sometimes export small coordinates in scientific notation.
  if (
    /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)[eE][+-]?\d+$/.test(text) &&
    Number.isFinite(Number(text))
  )
    return Number(text);
  return readNumber(text, label);
}

function readRow(row: string[], columns: ReturnType<typeof inputColumns>) {
  const a = row[columns.first].trim();
  const b = row[columns.second].trim();
  if (!a && !b) return null;
  if (!a || !b)
    throw new Error("Fill both coordinate cells or leave both blank.");

  switch (columns.projection) {
    case "decimal":
      return {
        location: point(numeric(a, "latitude"), numeric(b, "longitude")),
      };
    case "dms":
      return {
        location: point(
          parseDms(a.replace(/\s+/g, " "), "lat"),
          parseDms(b.replace(/\s+/g, " "), "lon"),
        ),
      };
    case "mercator":
      return { location: fromMercator(numeric(a, "X"), numeric(b, "Y")) };
    case "utm": {
      const source = {
        ...readZone(row[columns.zone], row[columns.hemisphere]),
        easting: numeric(a, "easting"),
        northing: numeric(b, "northing"),
      };
      return { location: fromUtm(source), source };
    }
  }
}

function decimal(value: number | undefined, digits = 3) {
  if (value === undefined) return "";
  return value
    .toFixed(digits)
    .replace(/\.?0+$/, "")
    .replace(/^-0$/, "0");
}

export function convertGrid(text: string, options: GridColumns) {
  const { header, rows } = table(text);
  if (rows.length > 50_000)
    throw new Error("Split the CSV into files of up to 50,000 data rows.");
  if (rows.length * (header.length + fields.length) > 2_000_000)
    throw new Error(
      "The converted table would exceed two million cells. Remove columns or split the file.",
    );

  const columns = inputColumns(header, { ...suggestGrid(header), ...options });
  // Keep canonical converted headings even when the input is a previous export.
  const used = new Set([...header, ...fields]);
  const original = header.map((name) =>
    fields.includes(name.toLowerCase()) ? availableKey(used, name) : name,
  );
  let empty = 0;
  let outsideUtm = 0;
  let outsideMercator = 0;

  const converted = rows.map((row, i) => {
    try {
      const input = readRow(row, columns);
      if (!input) {
        empty++;
        return [...row, ...fields.map(() => "")];
      }
      const { location, source } = input;
      const utm = toUtm(location, source);
      const web = toMercator(location);
      if (!utm) outsideUtm++;
      if (!web) outsideMercator++;
      return [
        ...row,
        decimal(location.lat, 9),
        decimal(location.lon, 9),
        formatDms(location.lat, "lat"),
        formatDms(location.lon, "lon"),
        utm?.zone,
        utm?.hemisphere,
        decimal(utm?.easting),
        decimal(utm?.northing),
        utm?.epsg,
        decimal(web?.x),
        decimal(web?.y),
      ];
    } catch (error) {
      throw new Error(
        `Check CSV row ${i + 2}. ${error instanceof Error ? error.message : "Check the coordinate values."}`,
      );
    }
  });
  const warnings: string[] = [];
  function warn(n: number, reason: string) {
    if (n)
      warnings.push(
        `${n.toLocaleString("en-US")} ${n === 1 ? "row has" : "rows have"} ${reason}.`,
      );
  }
  warn(empty, "blank coordinates and no converted values");
  warn(outsideUtm, "blank UTM fields outside 80° S to 84° N");
  warn(
    outsideMercator,
    "blank Web Mercator fields beyond 85.0511° north or south",
  );
  return {
    text: writeTable([...original, ...fields], converted),
    rows: rows.length,
    warnings,
  };
}
