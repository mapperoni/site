import type { FileSlug } from "./workspace.ts";

// The second step always accepts the first result as-is via ContinueWith.
// KML and CSV also accept KMZ and TSV respectively as inputs.
export const formats = {
  geojson: "GeoJSON",
  csv: "CSV",
  kml: "KML",
  gpx: "GPX",
  shapefile: "Shapefile",
  wkt: "WKT",
  topojson: "TopoJSON",
  tcx: "TCX",
};
export type SourceFormat = keyof typeof formats;
export type Destination = Exclude<SourceFormat, "tcx"> | "viewer";
export const sources = Object.keys(formats) as SourceFormat[];
export const destinations: Destination[] = [
  ...sources.filter((source) => source !== "tcx"),
  "viewer",
];

export function inputLabel(source: SourceFormat) {
  if (source === "kml") return "KML or KMZ";
  if (source === "shapefile") return "Shapefile ZIP";
  if (source === "csv") return "CSV or TSV";
  return formats[source];
}

export const labels = { ...formats, viewer: "Map preview" };

export type Route = {
  first: FileSlug;
  next?: FileSlug;
  source: SourceFormat;
  destination: Destination;
};

export function routeFor(
  source: SourceFormat,
  destination: Destination,
): Route | undefined {
  if (source === destination) return;
  let first: FileSlug;
  let next: FileSlug | undefined;
  if (source === "csv" && destination === "kml") first = "csv-to-kml";
  else if (source === "kml" && destination === "csv") first = "kml-to-csv";
  else if (source === "kml" && destination === "viewer") first = "kml-viewer";
  else if (destination === "geojson") {
    if (source === "geojson") return;
    first = `${source}-to-geojson`;
  } else {
    const target =
      destination === "viewer"
        ? "geojson-viewer"
        : (`geojson-to-${destination}` as const);
    if (source === "geojson") first = target;
    else {
      first = `${source}-to-geojson`;
      next = target;
    }
  }
  return { first, next, source, destination };
}

export function routeHref({ first, next }: Route) {
  // Never include the user's query, filename or coordinates.
  return `/tools/${first}${next ? `#next=${next}` : ""}`;
}

export function routeTitle({ source, destination }: Route) {
  return destination === "viewer"
    ? `View ${formats[source]} on a map`
    : `${formats[source]} to ${formats[destination]}`;
}

export function routeAdvice({ source, destination }: Route) {
  if (destination === "shapefile")
    return "Use 2D features of a single type. Export points, lines and polygons separately.";
  if (destination === "gpx")
    return "Points become waypoints and lines become tracks. Remove polygons first.";
  if (destination === "wkt")
    return "Each line contains one geometry. Save a separate copy to keep the attributes.";
  if (source === "shapefile")
    return "Zip the .shp with its matching attribute and projection files.";
  if (source === "csv")
    return "Include latitude and longitude in decimal degrees or a GeoJSON geometry column.";
  if (source === "tcx")
    return "Choose an outdoor activity with recorded GPS positions.";
  if (source === "kml") return "You can also open a compressed KMZ file.";
  if (destination === "csv")
    return "Each feature gets a row. Line and polygon coordinates stay together in a geometry column.";
}
