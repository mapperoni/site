import type { SavedResult } from "./history.ts";
import { type FileSlug, maxBytes, type Result } from "./workspace.ts";

type Step = { slug: FileSlug; name: string };
const steps: Partial<Record<Result["extension"], Step[]>> = {
  geojson: [
    { slug: "geojson-viewer", name: "Open in GeoJSON viewer" },
    { slug: "geojson-validator", name: "Validate and format" },
    { slug: "count-points-in-polygons", name: "Count points in polygons" },
    { slug: "geojson-property-editor", name: "Edit properties" },
    { slug: "geojson-simplifier", name: "Simplify geometry" },
    { slug: "geojson-precision", name: "Round coordinates" },
    { slug: "merge-geojson", name: "Merge with another file" },
    { slug: "geojson-measurements", name: "Measure areas and lengths" },
    { slug: "geojson-bounding-box", name: "Find the bounding box" },
    { slug: "geojson-to-csv", name: "Convert to CSV" },
    { slug: "geojson-to-kml", name: "Convert to KML" },
    { slug: "geojson-to-shapefile", name: "Convert to Shapefile" },
    { slug: "geojson-to-gpx", name: "Convert to GPX" },
    { slug: "polyline-encoder-decoder", name: "Encode a polyline" },
    { slug: "geojson-to-wkt", name: "Convert to WKT" },
    { slug: "geojson-to-topojson", name: "Convert to TopoJSON" },
  ],
  csv: [
    { slug: "csv-to-geojson", name: "Convert to GeoJSON" },
    { slug: "csv-to-kml", name: "Convert to KML" },
    { slug: "bulk-coordinate-converter", name: "Convert coordinates" },
    { slug: "join-csv-files", name: "Join with another table" },
  ],
  zip: [{ slug: "shapefile-to-geojson", name: "Convert Shapefile to GeoJSON" }],
  wkt: [{ slug: "wkt-to-geojson", name: "Convert WKT to GeoJSON" }],
  json: [{ slug: "topojson-to-geojson", name: "Convert TopoJSON to GeoJSON" }],
  gpx: [{ slug: "gpx-to-geojson", name: "Convert GPX to GeoJSON" }],
  kml: [
    { slug: "kml-viewer", name: "Open in KML viewer" },
    { slug: "kml-to-geojson", name: "Convert KML to GeoJSON" },
    { slug: "kml-to-csv", name: "Convert KML to CSV" },
  ],
  txt: [{ slug: "polyline-encoder-decoder", name: "Decode polyline" }],
};

export function destinations(extension: string) {
  return Object.hasOwn(steps, extension)
    ? (steps[extension as Result["extension"]] ?? [])
    : [];
}

export function nextTools({ file }: SavedResult) {
  if (file.size > maxBytes) return [];
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  // A world-file bundle is not a zipped Shapefile.
  if (file.name === "geotiff-to-png.zip") return [];
  // Plain calculator summaries are not encoded polylines.
  if (
    extension === "txt" &&
    !file.name.endsWith("polyline-encoder-decoder.txt")
  )
    return [];
  return destinations(extension);
}
