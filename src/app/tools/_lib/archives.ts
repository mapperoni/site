import { strToU8, unzipSync, zipSync } from "fflate";
import type { FeatureCollection, Geometry } from "geojson";

const maxExpanded = 24 * 1024 * 1024;
class ArchiveError extends Error {}

// Only extract files used by the converter. In particular, never give a URL or
// the original ZIP to shpjs, which also supports network requests.
export function extractFiles(buffer: ArrayBuffer, extensions: RegExp) {
  const expected = new Map<string, number>();
  let total = 0;
  let count = 0;
  try {
    const extracted = unzipSync(new Uint8Array(buffer), {
      filter({ name, size, originalSize, compression }) {
        total += originalSize;
        if (
          !Number.isSafeInteger(total) ||
          total > maxExpanded ||
          ++count > 512
        ) {
          throw new ArchiveError(
            "Use a smaller ZIP with at most 512 entries and 24 MB uncompressed.",
          );
        }
        const path = name.replaceAll("\\", "/").toLowerCase();
        if (!extensions.test(path) || /(^|\/)(__macosx\/|\._)/.test(path))
          return false;
        if (
          path.startsWith("/") ||
          path.includes("\0") ||
          path.split("/").includes("..") ||
          expected.has(path)
        ) {
          throw new ArchiveError(
            "Use unique filenames and relative paths inside the ZIP.",
          );
        }
        if (!compression && size !== originalSize)
          throw new ArchiveError("A file in the ZIP has an invalid size.");
        expected.set(path, originalSize);
        return true;
      },
    });
    const files = new Map<string, Uint8Array<ArrayBuffer>>();
    for (const [name, bytes] of Object.entries(extracted)) {
      const path = name.replaceAll("\\", "/").toLowerCase();
      if (bytes.byteLength !== expected.get(path))
        throw new ArchiveError("A file in the ZIP is incomplete.");
      files.set(path, bytes);
    }
    return files;
  } catch (error) {
    if (error instanceof ArchiveError) throw error;
    throw new Error(
      "Could not open this ZIP. Use an intact, unencrypted ZIP archive.",
    );
  }
}

function checkShapes(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (
    bytes.length < 100 ||
    view.getUint32(0) !== 9994 ||
    view.getUint32(24) * 2 !== bytes.length ||
    view.getUint32(28, true) !== 1000
  )
    throw new Error("The .shp header is missing or the file is incomplete.");
  const type = view.getUint32(32, true);
  if (![0, 1, 3, 5, 8, 11, 13, 15, 18, 21, 23, 25, 28].includes(type)) {
    throw new Error("Use a shapefile containing points, lines, or polygons.");
  }

  // The parser can silently stop at a truncated record. Check record lengths
  // and part offsets before allowing any geometry or attribute allocations.
  let rows = 0;
  let rings = 0;
  const multiPointZ: number[] = [];
  const invalid = new Error(
    "The .shp file contains an incomplete or invalid shape.",
  );
  for (let start = 100; start < bytes.length; ) {
    if (start + 12 > bytes.length) throw invalid;
    const length = view.getUint32(start + 4) * 2;
    const offset = start + 8;
    if (length < 4 || offset + length > bytes.length) throw invalid;
    const record = view.getUint32(offset, true);
    if (record && record !== type) throw invalid;
    start = offset + length;
    if (++rows > 100_000)
      throw new Error("Use a shapefile with at most 100,000 records.");
    if (record === 0) continue;
    const shape = record % 10;
    const hasZ = record >= 10 && record < 20;
    if (shape === 1) {
      if (length < (hasZ ? 28 : 20)) throw invalid;
      continue;
    }
    const multiPoint = shape === 8;
    if (length < (multiPoint ? 40 : 44)) throw invalid;
    const points = view.getUint32(offset + (multiPoint ? 36 : 40), true);
    const parts = multiPoint ? 0 : view.getUint32(offset + 36, true);
    const minLength =
      (multiPoint ? 40 : 44 + 4 * parts) +
      16 * points +
      (hasZ ? 16 + 8 * points : 0);
    if (!points || minLength > length || (!multiPoint && !parts)) throw invalid;
    if (record === 18) multiPointZ[rows - 1] = offset + 40 + points * 16 + 16;
    if (shape === 5 && parts > 10_000)
      throw new Error("Simplify polygons to at most 10,000 rings per feature.");
    if (shape === 5) rings += parts;
    let next = points;
    for (let i = parts - 1; i >= 0; i--) {
      const first = view.getUint32(offset + 44 + 4 * i, true);
      if (next - first < (shape === 5 ? 4 : 2) || (i === 0 && first !== 0))
        throw invalid;
      next = first;
    }
  }
  if (!rows) throw new Error("The .shp file has no records to convert.");
  return { rows, type, rings, multiPointZ };
}

function checkTable(bytes: Uint8Array, rows: number) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const invalid = new Error(
    "Check the .dbf file. Its header or records are incomplete.",
  );
  if (bytes.length < 33) throw invalid;
  if (view.getUint32(4, true) !== rows) {
    throw new Error(
      "The .shp and .dbf files have different record counts. Check that both came from the same export.",
    );
  }
  const header = view.getUint16(8, true);
  const rowSize = view.getUint16(10, true);
  if (
    header < 33 ||
    (header - 33) % 32 ||
    bytes[header - 1] !== 13 ||
    header + rowSize * rows > bytes.length
  ) {
    throw invalid;
  }
  if (((header - 33) / 32) * rows > 2_000_000) {
    throw new Error(
      "Reduce the number of records or fields to at most 2 million attribute values.",
    );
  }
  let width = 1;
  const names = new Set<string>();
  const decoder = new TextDecoder();
  for (let field = 32; field < header - 1; field += 32) {
    if (!bytes[field + 16]) throw invalid;
    const name = decoder
      .decode(bytes.subarray(field, field + 11))
      .replaceAll("\0", "")
      .trim();
    if (!name || name === "__proto__" || names.has(name)) {
      throw new Error(
        "Use unique, nonempty .dbf field names before exporting the layer.",
      );
    }
    names.add(name);
    width += bytes[field + 16];
  }
  if (width !== rowSize) throw invalid;
  for (let i = 0; i < rows; i++) {
    if (bytes[header + i * rowSize] === 42)
      throw new Error(
        "The .dbf includes deleted records. Export a fresh copy of the layer in your GIS.",
      );
  }
}

function dbfEncoding(
  cpg: Uint8Array | undefined,
  dbf: Uint8Array,
  warnings: string[],
) {
  if (cpg && cpg.length > 256)
    throw new Error("The .cpg file must contain a text encoding name.");
  let encoding = new TextDecoder().decode(cpg).trim();
  if (encoding === "65001") encoding = "UTF-8";
  encoding = encoding.replace(/^(?:ANSI\s*)?(\d+)$/i, "windows-$1");
  try {
    const decoder = new TextDecoder(encoding || "utf-8", { fatal: true });
    decoder.decode(
      dbf.subarray(new DataView(dbf.buffer, dbf.byteOffset).getUint16(8, true)),
    );
    return strToU8(decoder.encoding);
  } catch {
    if (cpg)
      throw new Error(
        "The .cpg encoding is unsupported or does not match the .dbf text. Export the layer as UTF-8.",
      );
    warnings.push(
      "No .cpg file was included. Attribute text was read as Windows-1252. Check accented characters.",
    );
    return strToU8("windows-1252");
  }
}

export async function readShapefile(buffer: ArrayBuffer): Promise<{
  collection: FeatureCollection<Geometry | null>;
  warnings: string[];
}> {
  const files = extractFiles(buffer, /\.(shp|dbf|prj|cpg)$/);
  const layers = [...files.keys()].filter((path) => path.endsWith(".shp"));
  if (layers.length !== 1)
    throw new Error("Include exactly one .shp layer in the ZIP.");
  const base = layers[0].slice(0, -4);
  if ([...files.keys()].some((path) => path.slice(0, -4) !== base)) {
    throw new Error(
      "The .shp, .dbf, .prj, and .cpg files must share a filename and folder.",
    );
  }
  const shp = files.get(layers[0]);
  if (!shp) throw new Error("The ZIP is missing a .shp file.");
  const dbf = files.get(`${base}.dbf`);
  const prj = files.get(`${base}.prj`);
  const warnings: string[] = [];
  const { rows, type, rings, multiPointZ } = checkShapes(shp);
  if (dbf) checkTable(dbf, rows);
  else warnings.push("No .dbf file was included. Features have no attributes.");
  const [{ parseShp, parseDbf }, { default: proj4 }] = await Promise.all([
    import("shpjs"),
    import("proj4"),
  ]);
  let projection: string | undefined;
  if (prj) {
    // shpjs otherwise falls back to unprojected coordinates on a bad .prj.
    try {
      if (prj.byteLength > 65_536) throw new Error();
      projection = new TextDecoder("utf-8", { fatal: true }).decode(prj).trim();
      const parsed = new proj4.Proj(projection);
      if ("projName" in parsed && parsed.projName === "identity")
        throw new Error();
    } catch {
      throw new Error(
        "Unrecognized .prj coordinate system. Export the layer in WGS 84 (EPSG:4326) and try again.",
      );
    }
  } else {
    warnings.push(
      "No .prj file was included. Coordinates are assumed to be WGS 84 longitude and latitude.",
    );
  }
  const encoding = dbf && dbfEncoding(files.get(`${base}.cpg`), dbf, warnings);
  try {
    // shpjs 6 reads the wrong Z offset for a single-point MultiPointZ.
    // Use its XY parser on our extracted bytes and restore the Z values below.
    const view = new DataView(shp.buffer, shp.byteOffset, shp.byteLength);
    if (type === 18) view.setUint32(32, 8, true);
    const shapes: (Geometry | null)[] =
      type === 0 ? Array(rows).fill(null) : parseShp(shp, projection);
    const table = dbf && encoding ? parseDbf(dbf, encoding) : undefined;
    if (shapes.length !== rows || (table && table.length !== rows))
      throw new Error();
    let convertedRings = 0;
    for (let [i, shape] of shapes.entries()) {
      if (!shape) continue;
      // A projected envelope's two corners need not bound the transformed data.
      delete shape.bbox;
      if (type % 10 === 8 && shape.type === "Point") {
        shape = { type: "MultiPoint", coordinates: [shape.coordinates] };
        shapes[i] = shape;
      }
      if (type === 18 && shape.type === "MultiPoint") {
        shape.coordinates.forEach((point, j) => {
          point.push(view.getFloat64(multiPointZ[i] + 8 * j, true));
        });
      }
      // Esri stores clockwise outer rings. GeoJSON uses the opposite winding.
      const polygons =
        shape?.type === "Polygon"
          ? [shape.coordinates]
          : shape?.type === "MultiPolygon"
            ? shape.coordinates
            : [];
      for (const polygon of polygons) {
        convertedRings += polygon.length;
        for (const ring of polygon) ring.reverse();
      }
    }
    if (convertedRings !== rings) throw new Error();
    // A dBASE date has no timezone. Preserve its calendar day in all browsers.
    for (const record of table ?? []) {
      if (!record) continue;
      for (const [key, value] of Object.entries(record)) {
        if (value instanceof Date) {
          record[key] = Number.isNaN(value.getTime())
            ? null
            : [value.getFullYear(), value.getMonth() + 1, value.getDate()]
                .map((x) => String(x).padStart(2, "0"))
                .join("-");
        } else if (typeof value === "number" && !Number.isFinite(value))
          record[key] = null;
      }
    }
    return {
      collection: {
        type: "FeatureCollection",
        features: shapes.map((geometry, i) => ({
          type: "Feature",
          geometry,
          properties: table?.[i] ?? {},
        })),
      },
      warnings,
    };
  } catch {
    throw new Error(
      "The shapefile could not be converted. Check the layer geometry, attributes, and projection.",
    );
  }
}

// A tiny, complete point layer with a matching index and dBASE name field.
export function exampleShapefile(): ArrayBuffer {
  const places = [
    { name: "Ferry Building", x: -122.3933, y: 37.7955 },
    { name: "Coit Tower", x: -122.4058, y: 37.8024 },
  ];
  const shp = new Uint8Array(100 + places.length * 28);
  const shx = new Uint8Array(100 + places.length * 8);
  const dbf = new Uint8Array(65 + places.length * 17 + 1).fill(32, 65);
  const shape = new DataView(shp.buffer);
  const index = new DataView(shx.buffer);
  const table = new DataView(dbf.buffer);
  for (const file of [shape, index]) {
    file.setUint32(0, 9994);
    file.setUint32(24, file.byteLength / 2);
    file.setUint32(28, 1000, true);
    file.setUint32(32, 1, true);
    file.setFloat64(36, places[1].x, true);
    file.setFloat64(44, places[0].y, true);
    file.setFloat64(52, places[0].x, true);
    file.setFloat64(60, places[1].y, true);
  }
  dbf.set([3, 126, 1, 1]);
  table.setUint32(4, places.length, true);
  table.setUint16(8, 65, true);
  table.setUint16(10, 17, true);
  dbf.set(strToU8("name"), 32);
  dbf[43] = 67;
  dbf[48] = 16;
  dbf[64] = 13;
  dbf[dbf.length - 1] = 26;
  for (const [i, place] of places.entries()) {
    const offset = 100 + i * 28;
    shape.setUint32(offset, i + 1);
    shape.setUint32(offset + 4, 10);
    shape.setUint32(offset + 8, 1, true);
    shape.setFloat64(offset + 12, place.x, true);
    shape.setFloat64(offset + 20, place.y, true);
    index.setUint32(100 + i * 8, offset / 2);
    index.setUint32(104 + i * 8, 10);
    dbf.set(strToU8(place.name), 66 + i * 17);
  }
  return zipSync({
    "places.shp": shp,
    "places.shx": shx,
    "places.dbf": dbf,
    "places.cpg": strToU8("UTF-8"),
    "places.prj": strToU8(
      'GEOGCS["WGS 84",DATUM["WGS_1984",SPHEROID["WGS 84",6378137,298.257223563]],PRIMEM["Greenwich",0],UNIT["degree",0.0174532925199433]]',
    ),
  }).buffer;
}
