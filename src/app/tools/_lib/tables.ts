import type { Geometry } from "geojson";
import Papa from "papaparse";
import {
  type Collection,
  checkGeometry,
  fieldNames,
  parseJson,
} from "./geojson.ts";

export interface Columns {
  longitude?: string;
  latitude?: string;
  geometry?: string;
  csvMode?: "point" | "geometry";
  left?: string;
  right?: string;
}

type Table = { header: string[]; rows: string[][] };

const numeric = /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/;

export function table(text: string): Table {
  if (!text.trim()) throw new Error("Add a header and at least one data row.");
  const parsed = Papa.parse<string[]>(text.replace(/^\uFEFF/, ""), {
    skipEmptyLines: true,
    delimitersToGuess: [",", ";", "\t", "|"],
  });
  const issue = parsed.errors.find((error) => error.type !== "Delimiter");
  if (issue)
    throw new Error(
      `CSV row ${(issue.row ?? 0) + 1} could not be read. Check the quotation marks.`,
    );
  const [first, ...rows] = parsed.data;
  const header = first?.map((name) => name.trim());
  if (!header?.length || header.some((name) => name === "") || !rows.length)
    throw new Error(
      "Give every CSV column a heading and include at least one data row.",
    );
  if (header.length > 1000 || header.length * rows.length > 2_000_000)
    throw new Error(
      "Use a smaller table with up to 1,000 columns and two million cells.",
    );
  if (new Set(header).size !== header.length)
    throw new Error("Give every column a unique heading.");
  const invalid = rows.findIndex((row) => row.length !== header.length);
  if (invalid >= 0)
    throw new Error(
      `CSV row ${invalid + 2} has ${rows[invalid].length} cells. The header has ${header.length}. Check the delimiter and quote any cells that contain it.`,
    );
  return { header, rows };
}

// Keep numeric negatives usable as coordinates. Protect arbitrary strings and
// header fields that spreadsheet applications can interpret as formulas.
export function writeTable(header: string[], rows: unknown[][]) {
  if (header.length * rows.length > 2_000_000)
    throw new Error(
      "This result is too wide for a CSV. Select fewer columns or split the data.",
    );
  // A single large lookup cell can occur in every row of a join. Bound the
  // result before allocating escaped copies and the final CSV string.
  let remaining = 48 * 1024 * 1024;
  function cell(value: unknown) {
    if (value == null) return "";
    const text =
      typeof value === "object" ? JSON.stringify(value) : String(value);
    remaining -= text.length;
    if (remaining < 0)
      throw new Error(
        "The CSV result is too large. Split the data or select fewer columns.",
      );
    return /^\s*[=+@\-＝＋－＠]/u.test(text) && !numeric.test(text)
      ? `'${text}`
      : text;
  }
  const seen = new Set<string>();
  const fields = header.map((name) =>
    availableKey(seen, cell(name.trim()) || "column"),
  );
  return Papa.unparse(
    { fields, data: rows.map((row) => row.map(cell)) },
    { newline: "\r\n" },
  );
}

export function suggestColumns(headers: string[], other?: string[]): Columns {
  const match = (pattern: RegExp) => headers.find((name) => pattern.test(name));
  if (other) {
    const common =
      headers.find(
        (name) => name === "submission_id" && other.includes(name),
      ) ?? headers.find((name) => other.includes(name));
    return { left: common ?? headers[0], right: common ?? other[0] };
  }
  const longitude =
    match(/^longitude_dd$/i) ?? match(/^(longitude|lng|lon|long|x)$/i);
  const latitude = match(/^latitude_dd$/i) ?? match(/^(latitude|lat|y)$/i);
  const geometry =
    match(/^geometry_geojson$/i) ?? match(/^(geojson|geometry|geom)$/i);
  const csvMode =
    geometry &&
    (geometry.toLowerCase() === "geometry_geojson" || !longitude || !latitude)
      ? "geometry"
      : "point";
  return { longitude, latitude, geometry, csvMode };
}

function column(header: string[], name: string | undefined, label: string) {
  const i = header.indexOf(name ?? "");
  if (i < 0) throw new Error(`Choose a column for ${label}.`);
  return i;
}

export function csvToGeoJson(
  text: string,
  options: Columns,
  labelColumn?: string,
): Collection {
  const { header, rows } = table(text);
  const selected = { ...suggestColumns(header), ...options };
  const geo = selected.csvMode === "geometry";
  const lon = geo ? -1 : column(header, selected.longitude, "longitude");
  const lat = geo ? -1 : column(header, selected.latitude, "latitude");
  const geom = geo ? column(header, selected.geometry, "GeoJSON geometry") : -1;
  const labelIndex = labelColumn
    ? column(header, labelColumn, "the placemark label")
    : -1;
  if (labelIndex >= 0 && [lon, lat, geom].includes(labelIndex))
    throw new Error("Choose a placemark label outside the coordinate columns.");
  // KML reserves the name property. Keep any original name as a separate
  // attribute when a different column is used for the placemark label.
  const names = header.slice();
  const oldName = names.indexOf("name");
  if (labelColumn !== undefined && oldName >= 0 && oldName !== labelIndex)
    names[oldName] = availableKey(new Set(names), "name");
  if (!geo && lon === lat)
    throw new Error("Select different columns for latitude and longitude.");
  return {
    type: "FeatureCollection",
    features: rows.map((row, i) => {
      const label = `CSV row ${i + 2}`;
      let geometry: Geometry | null;
      if (geo) {
        let value: unknown;
        try {
          value = parseJson(row[geom]);
        } catch {
          throw new Error(
            `${label} needs a valid JSON geometry in the selected column. Check how quotes are escaped.`,
          );
        }
        if (value !== null) checkGeometry(value, label);
        geometry = value;
      } else {
        const coords = [row[lon].trim(), row[lat].trim()];
        if (!coords.every((s) => numeric.test(s) && Number.isFinite(Number(s))))
          throw new Error(
            `${label} needs numeric longitude and latitude in decimal degrees.`,
          );
        geometry = { type: "Point", coordinates: coords.map(Number) };
        checkGeometry(geometry, label);
      }
      const properties = Object.fromEntries(
        names.flatMap((name, j) =>
          [lon, lat, geom].includes(j) ? [] : [[name, row[j]]],
        ),
      );
      if (labelIndex >= 0) properties.name = row[labelIndex];
      return { type: "Feature", geometry, properties };
    }),
  };
}

export function availableKey(existing: Set<string>, name: string) {
  let candidate = name;
  for (let suffix = 2; existing.has(candidate); suffix++)
    candidate = `${name}_${suffix}`;
  existing.add(candidate);
  return candidate;
}

export function geoJsonToCsv(data: Collection) {
  const keys = fieldNames(data);
  const used = new Set(["longitude", "latitude", "geometry_geojson"]);
  const ids = data.features.some((feature) => feature.id != null);
  const header = [
    ...(ids ? ["feature_id"] : []),
    "longitude",
    "latitude",
    "geometry_geojson",
  ];
  if (ids) used.add("feature_id");
  header.push(...keys.map((key) => availableKey(used, key)));
  if (data.features.length * header.length > 2_000_000)
    throw new Error(
      "The attribute table would exceed two million cells. Keep fewer properties or split the data.",
    );
  const rows = data.features.map(({ geometry, properties, id }) => [
    ...(ids ? [id] : []),
    ...(geometry?.type === "Point"
      ? geometry.coordinates.slice(0, 2)
      : ["", ""]),
    JSON.stringify(geometry),
    ...keys.map((key) =>
      properties && Object.hasOwn(properties, key) ? properties[key] : null,
    ),
  ]);
  return writeTable(header, rows);
}

export function joinCsv(first: string, second: string, options: Columns) {
  const a = table(first);
  const b = table(second);
  const { left, right } = { ...suggestColumns(a.header, b.header), ...options };
  const i = column(a.header, left, "the first table");
  const j = column(b.header, right, "the lookup table");
  const byKey = new Map<string, string[]>();
  const extras = b.header.filter((_, index) => index !== j);
  if (extras.length === 0)
    throw new Error("The lookup table needs at least one other column to add.");
  for (const [index, row] of b.rows.entries()) {
    const key = row[j].trim();
    if (!key || byKey.has(key))
      throw new Error(
        `Lookup row ${index + 2} has ${key ? "a duplicate" : "an empty"} key. Use one row per identifier.`,
      );
    byKey.set(
      key,
      row.filter((_, index) => index !== j),
    );
  }
  const used = new Set(a.header);
  const header = [...a.header, ...extras.map((key) => availableKey(used, key))];
  if (header.length * a.rows.length > 2_000_000)
    throw new Error(
      "The joined table would exceed two million cells. Choose fewer rows or columns.",
    );
  const blanks = extras.map(() => "");
  let matches = 0;
  const rows = a.rows.map((row) => {
    const extra = byKey.get(row[i].trim());
    if (extra) matches++;
    return [...row, ...(extra ?? blanks)];
  });
  return {
    text: writeTable(header, rows),
    matches,
    unmatched: rows.length - matches,
  };
}
