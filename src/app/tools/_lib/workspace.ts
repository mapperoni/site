import type { Geometry } from "geojson";
import type { GridColumns } from "./bulk-coordinates.ts";
import type { catalog, Slug } from "./catalog.ts";
import type { Columns } from "./tables.ts";

export type FileSlug = {
  [S in Slug]: (typeof catalog)[S]["group"] extends
    | "coordinates"
    | "surveys"
    | "raster"
    ? never
    : S;
}[Slug];
export type Source = File | string | ArrayBuffer;
export type Options = Columns &
  GridColumns & {
    labelColumn?: string;
    compact?: boolean;
    fields?: string[];
    keepIds?: boolean;
    digits?: number;
    tolerance?: number;
    precision?: 5 | 6;
    imperial?: boolean;
    excludeEdge?: boolean;
  };

export type Stat = [string, string | number];
export type Result = {
  text: string;
  extension: "csv" | "geojson" | "json" | "kml" | "gpx" | "wkt" | "txt" | "zip";
  // For archives, text describes the files and field mapping.
  archive?: Uint8Array<ArrayBuffer>;
  stats: Stat[];
  warnings: string[];
  unchanged?: boolean;
  bounds?: string;
  polygons?: boolean;
  // Context for the current preview only. Excluded from downloads and history.
  originals?: Geometry[];
};
export type Inspection = { columns: string[][]; options: Options };
export type Job = {
  slug: FileSlug;
  sources: Source[];
  options: Options;
  task: "convert" | "inspect" | "example";
};
export type Response =
  | { error: string }
  | { inspection: Inspection }
  | { result: Result; example?: Source[]; inspection?: Inspection };

export const maxBytes = 12 * 1024 * 1024;

export function inputDetails(slug: FileSlug) {
  const csv = { label: "CSV", accept: ".csv,.tsv,.txt" };
  const geojson = { label: "GeoJSON", accept: ".geojson,.json" };
  switch (slug) {
    case "csv-to-geojson":
    case "csv-to-kml":
    case "bulk-coordinate-converter":
      return [csv];
    case "join-csv-files":
      return [
        { ...csv, label: "Main CSV" },
        { ...csv, label: "Lookup CSV" },
      ];
    case "merge-geojson":
      return [geojson, geojson];
    case "count-points-in-polygons":
      return [
        { ...geojson, label: "Points" },
        { ...geojson, label: "Polygons" },
      ];
    case "shapefile-to-geojson":
      return [{ label: "Zipped Shapefile", accept: ".zip" }];
    case "kml-viewer":
    case "kml-to-geojson":
    case "kml-to-csv":
      return [{ label: "KML or KMZ", accept: ".kml,.kmz,.xml" }];
    case "gpx-to-geojson":
      return [{ label: "GPX", accept: ".gpx,.xml" }];
    case "tcx-to-geojson":
      return [{ label: "TCX", accept: ".tcx,.xml" }];
    case "wkt-to-geojson":
      return [{ label: "WKT", accept: ".wkt,.txt" }];
    case "polyline-encoder-decoder":
      return [{ label: "Polyline or GeoJSON", accept: ".geojson,.json,.txt" }];
    case "topojson-to-geojson":
      return [{ label: "TopoJSON", accept: ".topojson,.json" }];
    default:
      return [geojson];
  }
}

export function sourceSize(input: Source) {
  if (typeof input === "string")
    return new TextEncoder().encode(input).byteLength;
  return input instanceof ArrayBuffer ? input.byteLength : input.size;
}

export function formatSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${Number((bytes / 1024).toFixed(1))} KB`;
  return `${Number((bytes / 1024 ** 2).toFixed(2))} MB`;
}
