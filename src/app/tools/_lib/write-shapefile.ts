import { zipSync } from "fflate";
import type { Geometry, Position } from "geojson";
import { type Collection, type Item, validate } from "./geojson.ts";
import { maxBytes } from "./workspace.ts";

// Esri Shapefile Technical Description, tables 1–7 and 17.
// https://www.esri.com/content/dam/esrisites/sitecore-archive/Files/Pdfs/library/whitepapers/pdfs/shapefile.pdf
const encoder = new TextEncoder();
const projection = encoder.encode(
  'GEOGCS["GCS_WGS_1984",DATUM["D_WGS_1984",SPHEROID["WGS_1984",6378137,298.257223563]],PRIMEM["Greenwich",0],UNIT["Degree",0.0174532925199433]]',
);
const encoding = encoder.encode("UTF-8");
const types = {
  Point: 1,
  MultiPoint: 8,
  LineString: 3,
  MultiLineString: 3,
  Polygon: 5,
  MultiPolygon: 5,
} as const;
const labels = { 1: "Point", 8: "MultiPoint", 3: "Polyline", 5: "Polygon" };

function layerType(data: Collection, warnings: Set<string>) {
  const kinds = new Set<keyof typeof labels>();
  for (const { geometry } of data.features) {
    if (!geometry) {
      warnings.add(
        "Features without geometry were kept as null shapes with their attribute rows.",
      );
    } else if (geometry.type === "GeometryCollection") {
      throw new Error(
        "Split GeometryCollections into individual points, lines or polygons first.",
      );
    } else kinds.add(types[geometry.type]);
  }
  if (kinds.has(8) && kinds.delete(1))
    warnings.add(
      "Single points were saved as one-point MultiPoints to match this layer.",
    );
  if (!kinds.size)
    throw new Error("Include at least one feature with a geometry.");
  if (kinds.size > 1)
    throw new Error(
      "A Shapefile can contain only one geometry family. Export points, lines and polygons separately.",
    );
  return [...kinds][0];
}

// Translate the origin before computing area so tiny rings far from (0,0)
// retain their winding. Esri writes exteriors clockwise and holes anticlockwise.
function orient(ring: Position[], index: number) {
  const [x, y] = ring[0];
  let area = 0;
  for (let i = 1; i < ring.length; i++) {
    const [a, b] = ring[i - 1],
      [c, d] = ring[i];
    area += (a - x) * (d - y) - (b - y) * (c - x);
  }
  if (!area)
    throw new Error(
      "A polygon ring has zero area. Check for crossed edges or collinear vertices.",
    );
  const clockwise = area < 0;
  return clockwise === (index === 0) ? ring : ring.slice().reverse();
}

function partsOf(g: Geometry | null): Position[][] {
  if (!g) return [];
  switch (g.type) {
    case "Point":
      return [[g.coordinates]];
    case "MultiPoint":
    case "LineString":
      return [g.coordinates];
    case "MultiLineString":
      return g.coordinates;
    case "Polygon":
      return g.coordinates.map(orient);
    case "MultiPolygon":
      return g.coordinates.flatMap((rings) => rings.map(orient));
    default:
      throw new Error("Unsupported geometry.");
  }
}

function shapePlan(data: Collection, type: number) {
  let length = 100;
  const records = data.features.map(({ geometry }) => {
    const parts = partsOf(geometry);
    if (type === 5 && parts.length > 10_000)
      throw new Error("Simplify polygons to at most 10,000 rings per feature.");
    let count = 0;
    for (const part of parts) {
      if (
        type === 3 &&
        part.every(([x, y]) => x === part[0][0] && y === part[0][1])
      )
        throw new Error("Each line needs at least two distinct points.");
      count += part.length;
    }
    const bytes = !geometry
      ? 4
      : type === 1
        ? 20
        : (type === 8 ? 40 : 44 + 4 * parts.length) + 16 * count;
    length += 8 + bytes;
    return { parts, count, bytes };
  });
  return { length, records, indexLength: 100 + records.length * 8 };
}

function writeBox(view: DataView, offset: number, box: number[]) {
  box.forEach((value, i) => {
    view.setFloat64(offset + 8 * i, value, true);
  });
}

function writeShapes(plan: ReturnType<typeof shapePlan>, type: number) {
  const shp = new DataView(new ArrayBuffer(plan.length));
  const shx = new DataView(new ArrayBuffer(plan.indexLength));
  const all = [Infinity, Infinity, -Infinity, -Infinity];
  let offset = 100;
  plan.records.forEach(({ parts, count, bytes }, i) => {
    // Both index offsets and content lengths are measured in 16-bit words.
    shx.setUint32(100 + 8 * i, offset / 2);
    shx.setUint32(104 + 8 * i, bytes / 2);
    shp.setUint32(offset, i + 1);
    shp.setUint32(offset + 4, bytes / 2);
    const start = offset + 8;
    offset = start + bytes;
    if (!count) return; // Four zero bytes encode a null shape.
    shp.setUint32(start, type, true);
    const box = [Infinity, Infinity, -Infinity, -Infinity];
    let cursor = start + 4;
    if (type === 8) {
      shp.setUint32(start + 36, count, true);
      cursor = start + 40;
    } else if (type !== 1) {
      shp.setUint32(start + 36, parts.length, true);
      shp.setUint32(start + 40, count, true);
      cursor = start + 44 + 4 * parts.length;
    }
    let point = 0;
    for (const [index, part] of parts.entries()) {
      if (type === 3 || type === 5)
        shp.setUint32(start + 44 + 4 * index, point, true);
      for (const position of part) {
        if (position.length !== 2)
          throw new Error(
            "This export supports 2D positions only. Remove elevations before converting.",
          );
        const [x, y] = position;
        shp.setFloat64(cursor, x, true);
        shp.setFloat64(cursor + 8, y, true);
        cursor += 16;
        point++;
        box[0] = Math.min(box[0], x);
        box[1] = Math.min(box[1], y);
        box[2] = Math.max(box[2], x);
        box[3] = Math.max(box[3], y);
      }
    }
    if (type !== 1) writeBox(shp, start + 4, box);
    box.forEach((v, i) => {
      all[i] = i < 2 ? Math.min(all[i], v) : Math.max(all[i], v);
    });
  });
  for (const file of [shp, shx]) {
    file.setUint32(0, 9994);
    file.setUint32(24, file.byteLength / 2);
    file.setUint32(28, 1000, true);
    file.setUint32(32, type, true);
    writeBox(file, 36, all);
  }
  return {
    "layer.shp": new Uint8Array(shp.buffer),
    "layer.shx": new Uint8Array(shx.buffer),
  };
}

// dBASE III PLUS layout per OGC 16-070r4, Annex C.
// https://docs.ogc.org/bp/16-070r4.html
// Property names are always strings. The two other keys represent the
// original feature ID (null) and an auto-generated row number (undefined).
type Key = string | null | undefined;
function cell(row: Item, key: Key, index: number): unknown {
  if (key === null) return row.id;
  if (key === undefined) return index + 1;
  return row.properties && Object.hasOwn(row.properties, key)
    ? row.properties[key]
    : undefined;
}

function fieldName(key: Key, used: Set<string>, reserved: Set<string>) {
  const raw = key ?? (key === null ? "geojson_id" : "row");
  if (raw.length > 1024)
    throw new Error("Shorten property names to 1,024 characters or fewer.");
  const base =
    raw
      .normalize("NFKD")
      .replace(/\p{M}/gu, "")
      .replace(/[^a-zA-Z0-9_]+/g, "_")
      .replace(/^[^a-zA-Z]/, "f_$&")
      .slice(0, 10) || "field";
  let name = base;
  for (
    let i = 2;
    used.has(name.toUpperCase()) ||
    (key !== name && reserved.has(name.toUpperCase()));
    i++
  ) {
    const suffix = `_${i}`;
    name = base.slice(0, 10 - suffix.length) + suffix;
  }
  used.add(name.toUpperCase());
  return name;
}

function asText(value: unknown) {
  if (typeof value !== "object") return String(value);
  try {
    return JSON.stringify(value);
  } catch {
    throw new Error("Flatten deeply nested attributes before exporting.");
  }
}

function infer(
  data: Collection,
  key: Key,
  name: string,
  warnings: Set<string>,
) {
  let kind = "",
    width = 1,
    whole = 1,
    decimals = 0,
    blanks = false;
  for (const [index, row] of data.features.entries()) {
    const value = cell(row, key, index);
    if (value == null) {
      blanks = true;
      continue;
    }
    if (
      typeof value === "number" &&
      (!Number.isFinite(value) || Math.abs(value) > Number.MAX_SAFE_INTEGER)
    )
      throw new Error(
        `Field "${name}" in row ${index + 1} has an unsafe number. Quote large IDs as strings before exporting.`,
      );
    const text = asText(value);
    const size = text.length > 254 ? text.length : encoder.encode(text).length;
    if (size > 254)
      throw new Error(
        `Field "${name}" in row ${index + 1} exceeds 254 UTF-8 bytes. Shorten the value before exporting.`,
      );
    if (
      text.includes("\0") ||
      text.includes("\x1a") ||
      /[\uD800-\uDFFF]/u.test(text)
    )
      throw new Error(
        `Remove unsupported characters from field "${name}" in row ${index + 1}.`,
      );
    if (text !== text.trim())
      warnings.add("Some GIS readers trim spaces at the edges of text fields.");
    width = Math.max(width, size);
    if (!kind) kind = typeof value;
    if (kind !== typeof value) kind = "mixed";
    if (typeof value === "number") {
      const [integer, fraction = ""] = text.split(".");
      if (text.includes("e")) kind = "mixed";
      whole = Math.max(whole, integer.length);
      decimals = Math.max(decimals, fraction.length);
    }
  }
  if (blanks)
    warnings.add(
      "Missing and null attributes are blank in dBASE. Some GIS readers show blanks as empty text or zero.",
    );
  if (kind === "boolean" && !blanks)
    return { key, name, type: "L", width: 1, decimals: 0 };
  const numericWidth = whole + (decimals ? decimals + 1 : 0);
  if (kind === "number" && numericWidth <= 18 && decimals <= 15)
    return { key, name, type: "N", width: numericWidth, decimals };
  if (kind && kind !== "string")
    warnings.add(
      "Mixed, nested or high-precision values and nullable booleans are stored as text.",
    );
  return { key, name, type: "C", width, decimals: 0 };
}

function tablePlan(data: Collection, warnings: Set<string>) {
  const keys = new Set<Key>();
  for (const row of data.features) {
    for (const key in row.properties) {
      if (Object.hasOwn(row.properties, key)) keys.add(key);
      if (keys.size > 255)
        throw new Error("Reduce the number of fields to 255 or fewer.");
    }
  }
  if (data.features.some((row) => row.id !== undefined)) keys.add(null);
  if (!keys.size) {
    keys.add(undefined);
    warnings.add(
      "No attributes were provided. Added a row number for the required dBASE table.",
    );
  }
  if (keys.size > 255)
    throw new Error(
      "Reduce the number of fields, including the feature ID, to 255 or fewer.",
    );
  if (keys.size * data.features.length > 2_000_000)
    throw new Error(
      "Reduce the number of records or fields to at most 2 million attribute values.",
    );
  const used = new Set<string>();
  // A shortened name must not take a valid name that occurs later in the file.
  const reserved = new Set<string>();
  for (const key of keys) {
    if (key && /^[a-z][a-z0-9_]{0,9}$/i.test(key))
      reserved.add(key.toUpperCase());
  }
  const fields = Array.from(keys, (key) =>
    infer(data, key, fieldName(key, used, reserved), warnings),
  );
  const stride = 1 + fields.reduce((sum, field) => sum + field.width, 0);
  if (stride > 4000)
    throw new Error(
      "A dBASE row cannot exceed 4,000 bytes. Remove fields or shorten values.",
    );
  const header = 33 + 32 * fields.length;
  return {
    fields,
    header,
    stride,
    length: header + stride * data.features.length + 1,
  };
}

function writeTable(data: Collection, plan: ReturnType<typeof tablePlan>) {
  const { header, stride, fields } = plan;
  const table = new Uint8Array(plan.length).fill(32, header);
  const view = new DataView(table.buffer);
  const now = new Date();
  table.set([
    3,
    now.getUTCFullYear() - 1900,
    now.getUTCMonth() + 1,
    now.getUTCDate(),
  ]);
  view.setUint32(4, data.features.length, true);
  view.setUint16(8, header, true);
  view.setUint16(10, stride, true);
  fields.forEach(({ name, type, width, decimals }, i) => {
    const at = 32 + 32 * i;
    table.set(encoder.encode(name), at);
    table[at + 11] = type.charCodeAt(0);
    table[at + 16] = width;
    table[at + 17] = decimals;
  });
  table[header - 1] = 13;
  table[table.length - 1] = 26;
  data.features.forEach((row, i) => {
    let at = header + stride * i + 1;
    for (const { key, type, width, decimals } of fields) {
      const value = cell(row, key, i);
      if (value != null) {
        let text = asText(value);
        if (type === "L") text = value ? "T" : "F";
        if (type === "N" && decimals) {
          const [whole, fraction = ""] = text.split(".");
          text = `${whole}.${fraction.padEnd(decimals, "0")}`;
        }
        const bytes = encoder.encode(text);
        if (bytes.length > width)
          throw new Error("An attribute cannot fit in its dBASE field.");
        table.set(bytes, at + (type === "N" ? width - bytes.length : 0));
      }
      at += width;
    }
  });
  return table;
}

export function writeShapefile(data: Collection) {
  if (!data.features.length || data.features.length > 100_000)
    throw new Error("Provide between 1 and 100,000 features per Shapefile.");
  validate(data);
  const notices = new Set<string>();
  const type = layerType(data, notices);
  const plan = shapePlan(data, type);
  const table = tablePlan(data, notices);
  const mapping = table.fields.map(({ key, name, type, width, decimals }) => {
    const source =
      typeof key === "string"
        ? JSON.stringify(key)
        : key === null
          ? "Feature ID"
          : "Row number";
    const format =
      type === "N"
        ? `number, ${decimals} decimal places`
        : type === "L"
          ? "boolean"
          : `text, ${width} bytes`;
    return `${source} → ${name} (${format})`;
  });
  const renamed = table.fields.some(
    (field) => field.key !== undefined && field.key !== field.name,
  );
  const details = renamed ? encoder.encode(mapping.join("\n")) : undefined;
  if (details)
    notices.add(
      "See fields.txt for the original names and their unique dBASE field names (up to 10 characters).",
    );
  // Bound fixed-width table expansion before allocating any binary files.
  const total =
    plan.length +
    plan.indexLength +
    table.length +
    projection.length +
    encoding.length +
    (details?.length ?? 0);
  if (total > 24 * 1024 * 1024)
    throw new Error(
      "The expanded Shapefile would exceed 24 MB. Split it or reduce field widths.",
    );
  const files = {
    ...writeShapes(plan, type),
    "layer.dbf": writeTable(data, table),
    "layer.prj": projection,
    "layer.cpg": encoding,
    ...(details ? { "fields.txt": details } : {}),
  };
  const bytes = zipSync(files, { level: 4 });
  if (bytes.length > maxBytes)
    throw new Error(
      "The compressed Shapefile exceeds 12 MB. Split this layer into smaller files.",
    );
  const preview = [
    `${labels[type]} · WGS 84 · UTF-8`,
    Object.keys(files).join(", "),
    "",
    ...mapping
      .slice(0, 12)
      .map((line) =>
        line.length > 140 ? `${line.slice(0, 75)}…${line.slice(-64)}` : line,
      ),
  ];
  if (mapping.length > 12)
    preview.push(`… and ${mapping.length - 12} more fields`);
  return {
    bytes,
    warnings: [...notices],
    fields: table.fields.length,
    preview: preview.join("\n"),
  };
}
