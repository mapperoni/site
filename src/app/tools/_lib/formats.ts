import { toKML } from "@placemarkio/tokml";
import { gpx, kml, tcx } from "@tmcw/togeojson";
import { DOMParser, type Document, onWarningStopParsing } from "@xmldom/xmldom";
import type { FeatureCollection, Geometry, Position } from "geojson";
import { extractFiles } from "./archives.ts";

export { exampleShapefile, readShapefile } from "./archives.ts";

type Collection = FeatureCollection<Geometry | null>;
type XmlFormat = "kml" | "gpx" | "tcx";
const roots = { kml: "kml", gpx: "gpx", tcx: "TrainingCenterDatabase" };
const xmlHeader = '<?xml version="1.0" encoding="UTF-8"?>\n';

function xmlSource(
  data: string | ArrayBuffer,
  format: XmlFormat,
  warnings: string[],
) {
  if (typeof data === "string") return data;
  let bytes = new Uint8Array(data);
  if (bytes[0] === 80 && bytes[1] === 75) {
    if (format !== "kml")
      throw new Error(`Unzip the archive and choose a .${format} file.`);
    const files = extractFiles(data, /\.kml$/);
    const [first] = files.values();
    if (!first) throw new Error("The KMZ archive contains no KML document.");
    if (files.size > 1) {
      const main = files.get("doc.kml");
      if (!main)
        throw new Error(
          "This KMZ has multiple KML files. Extract the one you want and open it separately.",
        );
      bytes = main;
      warnings.push(
        "Only doc.kml was converted. Other KML documents in this archive were skipped.",
      );
    } else bytes = first;
  }
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    throw new Error("Save the XML document as UTF-8 and try again.");
  }
}

function checkXmlCharacters(text: string) {
  if (/[^\t\n\r\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/u.test(text)) {
    throw new Error(
      "Remove unsupported control characters before converting XML.",
    );
  }
}

function parseXml(source: string, format: XmlFormat) {
  if (/<!\s*(?:DOCTYPE|ENTITY)\b/i.test(source)) {
    throw new Error(
      "Remove the XML document type and entity declarations before converting.",
    );
  }
  checkXmlCharacters(source);
  // Bound DOM allocation even when a short document contains many tiny tags.
  let tags = 0;
  for (let i = source.indexOf("<"); i >= 0; i = source.indexOf("<", i + 1)) {
    if (source[i + 1] !== "/" && ++tags > 250_000)
      throw new Error("Split this large XML file into smaller documents.");
  }
  let doc: Document;
  try {
    doc = new DOMParser({
      onError: onWarningStopParsing,
      locator: false,
    }).parseFromString(source.trim(), "application/xml");
  } catch {
    throw new Error(
      `Invalid ${format.toUpperCase()} XML. Check that tags match and attribute values are quoted.`,
    );
  }
  // xmldom accepts stray ampersands and numeric references to control
  // characters. Check text and attributes separately from literal CDATA.
  const markup = source.replace(
    /<!\[CDATA\[[\s\S]*?\]\]>|<!--[\s\S]*?-->|<\?[\s\S]*?\?>/g,
    "",
  );
  if (/]]>|&(?!amp;|lt;|gt;|quot;|apos;|#\d+;|#x[\da-fA-F]+;)/.test(markup)) {
    throw new Error(
      "Invalid XML text. Escape a literal ampersand as &amp; and check CDATA sections.",
    );
  }
  for (const [, code] of markup.matchAll(/&#(x[\da-fA-F]+|\d+);/g)) {
    const point = Number(code[0] === "x" ? `0${code}` : code);
    if (point > 0x10ffff) throw new Error("Invalid XML character reference.");
    checkXmlCharacters(String.fromCodePoint(point));
  }
  const root = doc.documentElement;
  if (root?.localName !== roots[format]) {
    throw new Error(
      `Expected a ${format.toUpperCase()} file with a <${roots[format]}> root element.`,
    );
  }
  return doc;
}

// togeojson accepts numeric prefixes and can skip malformed positions. Catch
// them before conversion so a damaged route doesn't silently change shape.
function checkPositions(doc: Document, format: XmlFormat, warnings: string[]) {
  const numeric = (value?: string | null) =>
    !!value &&
    /^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][-+]?\d+)?$/.test(value.trim()) &&
    Number.isFinite(Number(value));
  const invalid = new Error(
    `Check the ${format.toUpperCase()} coordinates. Each position needs a numeric longitude and latitude.`,
  );
  const extensionNames = new Set<string>();
  let missingGps = 0;
  let trackPoints = 0;
  let shortSegment = false;
  let externalLink = false;
  for (const element of Array.from(doc.getElementsByTagName("*"))) {
    // togeojson matches unqualified tag names. Preserve extension namespaces.
    if (
      element.prefix &&
      element.namespaceURI === doc.documentElement?.namespaceURI
    ) {
      Object.assign(element, {
        prefix: null,
        tagName: element.localName,
        nodeName: element.localName,
      });
    }
    const tag = element.tagName;
    if (format === "kml") {
      if (tag === "NetworkLink") externalLink = true;
      if (
        ["Point", "LineString", "LinearRing"].includes(tag) &&
        !element.getElementsByTagNameNS("*", "coordinates").length
      )
        throw invalid;
      if (tag === "gx:coord") {
        const values = (element.textContent ?? "").trim().split(/\s+/);
        if (values.length < 2 || values.length > 3 || !values.every(numeric))
          throw invalid;
        element.textContent = values.join(" ");
      }
      if (tag !== "coordinates") continue;
      const parent = element.parentNode?.localName;
      const tuples = (element.textContent ?? "").trim().split(/\s+/);
      if (
        (parent === "Point" && tuples.length !== 1) ||
        (parent === "LineString" && tuples.length < 2) ||
        (parent === "LinearRing" && tuples.length < 3)
      )
        throw invalid;
      for (const tuple of tuples) {
        const values = tuple.split(",");
        if (values.length < 2 || values.length > 3 || !values.every(numeric))
          throw invalid;
      }
    } else if (format === "gpx") {
      if (tag === "wpt" || tag === "rtept" || tag === "trkpt") {
        if (
          !numeric(element.getAttribute("lon")) ||
          !numeric(element.getAttribute("lat"))
        )
          throw invalid;
        if (tag !== "wpt") trackPoints++;
      }
      if (tag === "ele" && !numeric(element.textContent)) throw invalid;
      if (
        (tag === "trkseg" &&
          element.getElementsByTagNameNS("*", "trkpt").length < 2) ||
        (tag === "rte" &&
          element.getElementsByTagNameNS("*", "rtept").length < 2)
      )
        shortSegment = true;
      if (
        element.parentNode?.localName === "extensions" ||
        element.parentNode?.localName === "TrackPointExtension"
      ) {
        extensionNames.add(tag);
      }
    } else if (tag === "Track") {
      if (element.getElementsByTagNameNS("*", "LatitudeDegrees").length < 2)
        shortSegment = true;
    } else if (tag === "Trackpoint") {
      const lon = element.getElementsByTagNameNS("*", "LongitudeDegrees")[0];
      const lat = element.getElementsByTagNameNS("*", "LatitudeDegrees")[0];
      if (!lon && !lat) missingGps++;
      else if (!numeric(lon?.textContent) || !numeric(lat?.textContent))
        throw invalid;
    }
  }
  if (trackPoints * extensionNames.size > 2_000_000)
    throw new Error(
      "Reduce the number of GPX extensions or track points and try again.",
    );
  if (externalLink)
    warnings.push(
      "Linked KML documents were not fetched. Only features in this document are available.",
    );
  if (missingGps)
    warnings.push(
      `Skipped ${missingGps} track ${missingGps === 1 ? "point" : "points"} without GPS positions.`,
    );
  if (shortSegment)
    warnings.push(
      "Routes and track segments with fewer than two points were skipped.",
    );
}

export function readXml(
  data: string | ArrayBuffer,
  format: XmlFormat,
): {
  collection: Collection;
  warnings: string[];
} {
  const warnings: string[] = [];
  const doc = parseXml(xmlSource(data, format, warnings), format);
  checkPositions(doc, format, warnings);
  let collection: Collection;
  try {
    collection = { kml, gpx, tcx }[format](doc);
  } catch {
    throw new Error(
      `Could not convert the ${format.toUpperCase()} document. Check the coordinates and attributes.`,
    );
  }
  if (!collection.features.length) {
    throw new Error(
      {
        kml: "No placemarks or map features were found in this KML file.",
        gpx: "No waypoints or usable routes or tracks were found. Each line needs at least two points.",
        tcx: "No track with at least two GPS positions was found. Choose an outdoor activity recorded with location enabled.",
      }[format],
    );
  }
  if (collection.features.some((feature) => !feature.geometry))
    warnings.push(
      "Some features have no geometry. Their attributes have been kept.",
    );
  return { collection, warnings };
}

export function writeKml(collection: Collection): string {
  const text = toKML(collection).replace(
    /<!\[CDATA\[[\s\S]*?\]\]>|]]>/g,
    (token) => (token === "]]>" ? "]]&gt;" : token),
  );
  checkXmlCharacters(text);
  return xmlHeader + text;
}

function xmlName(value: unknown) {
  if (typeof value !== "string" && typeof value !== "number") return "";
  const name = String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
  return `<name>${name}</name>`;
}

// GPX coordinates and elevation are XML decimals, which exclude exponents.
function decimal(value: number) {
  if (!Number.isFinite(value))
    throw new Error("A GPX coordinate is missing or invalid.");
  if (Math.abs(value) < 1e-6) return value.toFixed(15).replace(/\.?0+$/, "");
  return String(value);
}

function gpxPoint(tag: "wpt" | "trkpt", [lon, lat, z]: Position, name = "") {
  const elevation = z === undefined ? "" : `<ele>${decimal(z)}</ele>`;
  // GPX 1.1 uses the half-open longitude interval [-180, 180).
  return `<${tag} lat="${decimal(lat)}" lon="${decimal(lon === 180 ? -180 : lon)}">${elevation}${name}</${tag}>`;
}

export function writeGpx(collection: Collection): string {
  const waypoints: string[] = [];
  const tracks: string[] = [];
  let repeatedText = 0;
  for (const { geometry, properties } of collection.features) {
    const name = xmlName(properties?.name);
    if (geometry?.type === "Point" || geometry?.type === "MultiPoint") {
      const points =
        geometry.type === "Point"
          ? [geometry.coordinates]
          : geometry.coordinates;
      repeatedText += name.length * points.length;
      if (repeatedText > 24 * 1024 * 1024)
        throw new Error(
          "Use shorter waypoint names or split the file into smaller parts.",
        );
      for (const point of points) waypoints.push(gpxPoint("wpt", point, name));
    } else if (
      geometry?.type === "LineString" ||
      geometry?.type === "MultiLineString"
    ) {
      const lines =
        geometry.type === "LineString"
          ? [geometry.coordinates]
          : geometry.coordinates;
      const segments = lines.map(
        (line) =>
          `<trkseg>${line.map((p) => gpxPoint("trkpt", p)).join("")}</trkseg>`,
      );
      tracks.push(`<trk>${name}${segments.join("")}</trk>`);
    } else {
      throw new Error(
        `GPX cannot represent ${geometry?.type ?? "a feature with no geometry"}. Supply only points and lines.`,
      );
    }
  }
  // GPX 1.1 requires all waypoints to precede all tracks.
  const text = `<gpx xmlns="http://www.topografix.com/GPX/1/1" version="1.1" creator="Mapperoni">\n${waypoints.join("\n")}\n${tracks.join("\n")}\n</gpx>`;
  checkXmlCharacters(text);
  return xmlHeader + text;
}
