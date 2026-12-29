import type { Group, Slug } from "./catalog.ts";
import { destinations, type Route, routeFor, sources } from "./conversions.ts";

type Entry = {
  slug: Slug;
  name: string;
  group: Group;
  keywords?: string;
  description: string;
};

function words(text: string): string[] {
  return (
    text
      .toLowerCase()
      .replace(/\b(?:geo[ -]?)?tiff?\b/g, "geotiff")
      .replace(/\b(geo|topo)[ -]+json\b/g, "$1json")
      .replace(/\b(shp|shape[ -]*files?)\b/g, "shapefile")
      .replace(/\blat\b/g, "latitude")
      .replace(/\b(lon|lng|long)\b/g, "longitude")
      .replace(/\b(bbox|bounding[ -]*box)\b/g, "bounding box")
      .replace(/\bmeasuring\b/g, "measure")
      .match(/[a-z0-9]+/g) ?? []
  );
}

const ignored = new Set(
  "a an and as by for free from in into on online the to".split(" "),
);
const view = new Set(
  "view viewer map open preview plot render visualize".split(" "),
);
const conversion = new Set(
  "convert converter file files zip zipped".split(" "),
);

// Recognize requests like ".kmz → csv", "GPX to KML" and "view a shapefile".
// Never recommend the reverse conversion for an unsupported output format.
function requestedRoute(terms: string[]) {
  const parts = terms.filter(
    (word) => !conversion.has(word) && !view.has(word),
  );
  if (terms.some((word) => view.has(word))) parts.push("viewer");
  if (parts.length !== 2) return;
  const [input, output] = parts;
  const from = input === "kmz" ? "kml" : input === "tsv" ? "csv" : input;
  const source = sources.find((format) => format === from);
  if (!source) return;
  if (input === "kmz" && output === "kml")
    return "A KMZ is a ZIP archive. Extract the archive to recover the original KML and any images linked inside it.";
  if (source === output)
    return "Choose two different file formats or select Map preview.";
  const destination = destinations.find((format) => format === output);
  if (destination) return routeFor(source, destination);
  if (["kmz", "tcx", "tsv"].includes(output))
    return "For this conversion, KMZ, TCX and TSV are input formats only. Choose another output format.";
}

// For a broad query, show the general-purpose tool before specialized matches.
const preferred = new Map<string, Slug>([
  ["map", "geojson-viewer"],
  ["geotiff", "geotiff-viewer"],
  ["kml", "kml-viewer"],
  ["kmz", "kml-viewer"],
  ["geojson", "geojson-viewer"],
  ["utm", "coordinate-converter"],
  ["dms", "coordinate-converter"],
  ["latitude longitude", "coordinate-converter"],
  ["utm latitude longitude", "coordinate-converter"],
  ["latitude longitude utm", "coordinate-converter"],
  ["distance calculator", "distance-calculator"],
]);

export function discover<T extends Entry>(
  tools: T[],
  groups: Record<Group, string>,
  query: string,
  category: string,
): { matches: T[]; route?: Route; notice?: string } {
  const entries = tools.filter((tool) => !category || category === tool.group);
  const terms = words(query);
  if (!terms.length) return { matches: query.trim() ? [] : entries };
  const useful = terms.filter((term) => !ignored.has(term));
  const search = useful.length ? useful : terms;
  if (search.includes("geotiff")) {
    for (const [i, word] of search.entries()) {
      if (view.has(word)) search[i] = "viewer";
    }
  }
  const reverse = terms.indexOf("from") > 0 && !terms.includes("to");
  const route = requestedRoute(reverse ? [...search].reverse() : search);
  if (typeof route === "string") return { matches: [], notice: route };
  if (route) {
    const matches = entries.filter(
      (tool) => tool.slug === route.first || tool.slug === route.next,
    );
    return matches.length && route.next ? { matches: [], route } : { matches };
  }
  const first = preferred.get(search.join(" "));
  const matches = entries.flatMap((tool) => {
    const title = words(tool.name);
    const rest = words(
      `${tool.keywords ?? ""} ${tool.description} ${groups[tool.group]}`,
    );
    let score =
      tool.slug === first
        ? 25
        : title.join(" ").includes(terms.join(" "))
          ? 10
          : 0;
    for (const term of search) {
      if (title.includes(term)) score += 4;
      else if (title.some((word) => word.startsWith(term))) score += 3;
      else if (rest.includes(term)) score += 2;
      else if (rest.some((word) => word.startsWith(term))) score += 1;
      else return [];
    }
    return [{ tool, score }];
  });
  matches.sort((a, b) => b.score - a.score);
  return { matches: matches.map(({ tool }) => tool) };
}
