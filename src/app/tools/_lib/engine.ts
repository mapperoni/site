import { convertGrid, suggestGrid } from "./bulk-coordinates.ts";
import { samples } from "./examples.ts";
import { readShapefile, readXml, writeGpx, writeKml } from "./formats.ts";
import {
  bareGeometry,
  collectionOf,
  type Document,
  extent,
  fieldNames,
  readGeoJson,
  validate,
} from "./geojson.ts";
import {
  decodeRoute,
  encodeRoute,
  expandTopology,
  makeTopology,
  parseWkt,
  toWkt,
} from "./interchange.ts";
import {
  aggregate,
  bounds,
  editFields,
  measure,
  reduceGeometry,
} from "./spatial.ts";
import {
  csvToGeoJson,
  geoJsonToCsv,
  joinCsv,
  suggestColumns,
  table,
} from "./tables.ts";
import {
  type FileSlug,
  formatSize,
  type Inspection,
  type Job,
  maxBytes,
  type Options,
  type Response,
  type Result,
  type Source,
  type Stat,
  sourceSize,
} from "./workspace.ts";

// Preserve leading and trailing spaces and empty TSV cells in source tables.
function textOf(input: string | ArrayBuffer) {
  if (typeof input === "string") return input.replace(/^\uFEFF/, "");
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(input);
  } catch {
    throw new Error(
      "This file is not UTF-8 text. Check the format and save it as UTF-8.",
    );
  }
}

function inspect(slug: FileSlug, inputs: (string | ArrayBuffer)[]): Inspection {
  if (slug === "geojson-property-editor") {
    const names = fieldNames(collectionOf(readGeoJson(textOf(inputs[0]))));
    return { columns: [names], options: { fields: names, keepIds: false } };
  }
  if (slug === "bulk-coordinate-converter") {
    const header = table(textOf(inputs[0])).header;
    return { columns: [header], options: suggestGrid(header) };
  }
  if (
    slug === "csv-to-geojson" ||
    slug === "csv-to-kml" ||
    slug === "join-csv-files"
  ) {
    const columns = inputs.map((input) => table(textOf(input)).header);
    const options: Options = suggestColumns(columns[0], columns[1]);
    if (slug === "csv-to-kml") {
      options.labelColumn =
        columns[0].find((name) => name === "name") ??
        columns[0].find((name) =>
          /^(name|place|title|label|site)$/i.test(name),
        ) ??
        "";
    }
    return { columns, options };
  }
  return { columns: [], options: {} };
}

function output(
  text: string,
  extension: Result["extension"],
  stats: Stat[],
  warnings: string[] = [],
): Result {
  if (!text.trim())
    throw new Error("No features to export. Choose a file with data.");
  if (sourceSize(text) > 48 * 1024 * 1024)
    throw new Error(
      "The result exceeds 48 MB. Split the data or try compact output.",
    );
  return { text, extension, stats, warnings };
}

function geo(
  data: Document,
  options: Options,
  stats?: Stat[],
  warnings: string[] = [],
): Result {
  validate(data);
  const layer = collectionOf(data);
  const result = output(
    JSON.stringify(data, null, options.compact ? 0 : 2),
    "geojson",
    stats ?? [
      ["Features", layer.features.length],
      ["Positions", extent(layer).count],
    ],
    warnings,
  );
  // Handoff hint for tools that accept points and polygons in distinct fields.
  const first = layer.features.find((feature) => feature.geometry)?.geometry;
  return {
    ...result,
    polygons: first?.type === "Polygon" || first?.type === "MultiPolygon",
  };
}

async function convert(
  slug: FileSlug,
  inputs: (string | ArrayBuffer)[],
  options: Options,
): Promise<Result> {
  const [first, second] = inputs;
  const inputBytes = inputs.reduce<number>(
    (n, input) => n + sourceSize(input),
    0,
  );
  switch (slug) {
    case "bulk-coordinate-converter": {
      const grid = convertGrid(textOf(first), options);
      return output(grid.text, "csv", [["Rows", grid.rows]], grid.warnings);
    }
    case "kml-to-csv": {
      const { collection, warnings } = readXml(first, "kml");
      validate(collection);
      return output(
        geoJsonToCsv(collection),
        "csv",
        [["Rows", collection.features.length]],
        warnings,
      );
    }
    case "csv-to-kml": {
      const collection = csvToGeoJson(
        textOf(first),
        options,
        options.labelColumn ?? "",
      );
      return output(writeKml(collection), "kml", [
        ["Placemarks", collection.features.length],
      ]);
    }
    case "kml-viewer":
    case "kml-to-geojson":
    case "gpx-to-geojson":
    case "tcx-to-geojson": {
      const format =
        slug === "kml-to-geojson" || slug === "kml-viewer"
          ? "kml"
          : slug === "tcx-to-geojson"
            ? "tcx"
            : "gpx";
      const { collection, warnings } = readXml(first, format);
      return geo(collection, options, undefined, warnings);
    }
    case "shapefile-to-geojson": {
      if (!(first instanceof ArrayBuffer))
        throw new Error("Choose a zipped Shapefile.");
      const { collection, warnings } = await readShapefile(first);
      return geo(collection, options, undefined, warnings);
    }
    case "csv-to-geojson":
      return geo(csvToGeoJson(textOf(first), options), options);
    case "join-csv-files": {
      const { text, matches, unmatched } = joinCsv(
        textOf(first),
        textOf(second),
        options,
      );
      return output(
        text,
        "csv",
        [
          ["Matched", matches],
          ["Unmatched", unmatched],
        ],
        matches === 0
          ? ["No keys matched. Check that you selected the right columns."]
          : [],
      );
    }
    case "topojson-to-geojson":
      return geo(expandTopology(textOf(first)), options);
    case "wkt-to-geojson":
      return geo(parseWkt(textOf(first)), options);
    case "merge-geojson": {
      const features = inputs.flatMap((input, i) => {
        try {
          return collectionOf(readGeoJson(textOf(input))).features;
        } catch (error) {
          throw new Error(
            `Input ${i + 1}. ${error instanceof Error ? error.message : "Check the data."}`,
          );
        }
      });
      return geo({ type: "FeatureCollection", features }, options, [
        ["Files", inputs.length],
        ["Features", features.length],
      ]);
    }
    case "polyline-encoder-decoder": {
      const text = textOf(first).trim();
      const precision = options.precision ?? 5;
      // "{" is a valid polyline character. A quoted JSON key is unambiguous.
      if (!/^\{\s*"/.test(text))
        return geo(decodeRoute(text, precision), options);
      const collection = collectionOf(readGeoJson(text));
      return output(encodeRoute(collection, precision), "txt", [
        ["Positions", extent(collection).count],
        ["Precision", precision],
      ]);
    }
  }

  const doc = readGeoJson(textOf(first));
  const data = collectionOf(doc);
  const features = data.features.length;
  const stats: Stat[] = [["Features", features]];
  if (slug === "geojson-validator") {
    return geo(doc, options, [
      ["Structure", "Valid"],
      ...stats,
      ["Positions", extent(data).count],
    ]);
  }
  if (!features)
    throw new Error("The collection is empty. Add features first.");
  switch (slug) {
    case "geojson-viewer":
      return geo(doc, options);
    case "geojson-to-kml":
      return output(writeKml(data), "kml", stats);
    case "geojson-to-gpx":
      return output(writeGpx(data), "gpx", stats);
    case "geojson-to-wkt":
      return output(toWkt(data), "wkt", stats);
    case "geojson-to-csv":
      return output(geoJsonToCsv(data), "csv", [["Rows", features]]);
    case "geojson-to-shapefile": {
      const { writeShapefile } = await import("./write-shapefile.ts");
      const { bytes, warnings, fields, preview } = writeShapefile(data);
      return {
        ...output(preview, "zip", [...stats, ["Fields", fields]], warnings),
        archive: bytes,
      };
    }
    case "geojson-to-topojson": {
      const topo = makeTopology(data);
      return output(JSON.stringify(topo), "json", [
        ...stats,
        ["Arcs", topo.arcs.length],
      ]);
    }
    case "geojson-bounding-box": {
      const { geometry, box, center } = bounds(data);
      const result = geo(geometry, options, [
        ["West", box[0]],
        ["South", box[1]],
        ["East", box[2]],
        ["North", box[3]],
        [
          "Center (lon, lat)",
          center.map((x) => Number(x.toFixed(8))).join(", "),
        ],
      ]);
      const originals = data.features.flatMap(
        ({ geometry }) => bareGeometry(geometry) ?? [],
      );
      return { ...result, bounds: box.join(","), originals };
    }
    case "geojson-measurements": {
      const { text, totals } = measure(data, !!options.imperial);
      const units = options.imperial ? ["mi", "acres"] : ["m", "m²"];
      const metrics = totals.map(
        (n, i): Stat => [
          ["Length", "Perimeter", "Area"][i],
          `${n.toLocaleString("en-US", { maximumSignificantDigits: 7 })} ${units[i === 2 ? 1 : 0]}`,
        ],
      );
      return output(
        text,
        "csv",
        metrics,
        totals.every((n) => !n)
          ? ["No measurable lines or polygons were found."]
          : [],
      );
    }
    case "geojson-property-editor": {
      const fields = options.fields ?? [];
      return geo(editFields(data, fields, !!options.keepIds), options, [
        ...stats,
        ["Fields kept", fields.length],
      ]);
    }
    case "geojson-precision":
    case "geojson-simplifier": {
      const before = extent(data).count;
      const changed =
        slug === "geojson-precision"
          ? reduceGeometry(data, "round", options.digits ?? 5)
          : reduceGeometry(data, "simplify", options.tolerance ?? 0.0002);
      const after = extent(changed).count;
      const result = geo(changed, { compact: true }, [
        ["Original", formatSize(inputBytes)],
        ["Positions before", before],
        ["Positions after", after],
      ]);
      const change = (1 - sourceSize(result.text) / inputBytes) * 100;
      result.stats.push([
        "File size",
        `${Math.abs(change).toFixed(1)}% ${change >= 0 ? "smaller" : "larger"}`,
      ]);
      return result;
    }
    case "count-points-in-polygons": {
      const { layer, matched, unmatched, field } = aggregate(
        data,
        collectionOf(readGeoJson(textOf(second))),
        !!options.excludeEdge,
      );
      return geo(layer, options, [
        ["Inside", matched],
        ["Outside", unmatched],
        ["Count field", field],
      ]);
    }
  }
}

export async function execute(job: Job): Promise<Response> {
  try {
    const example = job.task === "example" ? samples(job.slug) : undefined;
    const sources: Source[] = example ?? job.sources;
    if (
      !sources.length ||
      sources.length > 30 ||
      sources.some(
        (source) =>
          sourceSize(source) === 0 ||
          (typeof source === "string" && !source.trim()),
      )
    )
      throw new Error("Add data to each input before running this tool.");
    if (
      sources.reduce<number>((n, source) => n + sourceSize(source), 0) >
      maxBytes
    )
      throw new Error("Choose up to 12 MB of data in total.");
    const inputs = await Promise.all(
      sources.map((source) =>
        source instanceof Blob ? source.arrayBuffer() : source,
      ),
    );
    const inspection =
      job.task !== "convert" ? inspect(job.slug, inputs) : undefined;
    if (job.task === "inspect" && inspection) return { inspection };
    const result = await convert(
      job.slug,
      inputs,
      inspection?.options ?? job.options,
    );
    // Compare in the worker while the original bytes are already available.
    const input = inputs[0];
    const source = sources[0];
    if (
      inputs.length === 1 &&
      source instanceof File &&
      source.name.endsWith(`.${result.extension}`) &&
      input instanceof ArrayBuffer &&
      !result.archive &&
      input.byteLength === sourceSize(result.text) &&
      textOf(input) === result.text
    ) {
      result.unchanged = true;
    }
    return { example, inspection, result };
  } catch (error) {
    if (error instanceof RangeError)
      return {
        error:
          "This layer is too complex. Split it into smaller files or reduce the number of vertices.",
      };
    return {
      error:
        error instanceof Error
          ? error.message
          : "Unable to process this data. Check the format and try again.",
    };
  }
}
