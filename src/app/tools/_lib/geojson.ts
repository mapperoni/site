import type {
  Feature,
  FeatureCollection,
  GeoJSON,
  Geometry,
  Position,
} from "geojson";

export type Collection = FeatureCollection<Geometry | null>;
export type Document = NonNullable<GeoJSON<Geometry | null>>;
export type Item = Feature<Geometry | null>;

export function object(value: unknown): value is Record<string, unknown> {
  return !!value && typeof value === "object" && !Array.isArray(value);
}

export function parseJson(text: string): unknown {
  try {
    return JSON.parse(text, (_key, value) => {
      if (
        typeof value === "number" &&
        (!Number.isFinite(value) ||
          (Number.isInteger(value) && !Number.isSafeInteger(value)))
      ) {
        throw new Error(
          "A number is too large to preserve accurately. Put long identifiers in double quotes.",
        );
      }
      return value;
    });
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    const at = error instanceof Error && /position (\d+)/.exec(error.message);
    const location = at
      ? ` near line ${text.slice(0, Number(at[1])).split("\n").length}`
      : "";
    throw new Error(
      `Invalid JSON${location}. Check for missing quotes, trailing commas and unmatched brackets.`,
    );
  }
}

function array(
  value: unknown,
  path: string,
  min: number,
): asserts value is unknown[] {
  if (!Array.isArray(value) || value.length < min) {
    throw new Error(
      `${path} needs an array${min ? ` of at least ${min} item${min === 1 ? "" : "s"}` : ""}.`,
    );
  }
}

function position(value: unknown, path: string): asserts value is Position {
  if (
    !Array.isArray(value) ||
    value.length < 2 ||
    value.length > 3 ||
    !value.every(Number.isFinite)
  ) {
    throw new Error(
      `${path} needs numeric longitude and latitude, with optional elevation.`,
    );
  }
  if (Math.abs(value[0]) > 180 || Math.abs(value[1]) > 90) {
    throw new Error(
      `${path} falls outside WGS 84. Use longitude from −180 to 180 first, then latitude from −90 to 90.`,
    );
  }
}

function coordinates(value: unknown, path: string, kind: string) {
  if (kind === "Point") return position(value, path);
  if (kind === "Ring" || kind === "LineString") {
    array(value, path, kind === "Ring" ? 4 : 2);
    value.forEach((p, i) => {
      position(p, `${path}[${i}]`);
    });
    if (kind === "Ring") {
      const first = value[0] as Position;
      const last = value.at(-1) as Position;
      if (
        first.length !== last.length ||
        !first.every((c, i) => c === last[i])
      ) {
        throw new Error(
          `${path} is an open ring. Repeat its first position at the end.`,
        );
      }
      let second: Position | undefined;
      for (const p of value as Position[]) {
        if (p[0] === first[0] && p[1] === first[1]) continue;
        if (!second) second = p;
        else if (second[0] !== p[0] || second[1] !== p[1]) return;
      }
      throw new Error(
        `${path} needs three distinct corners. Check your precision or tolerance.`,
      );
    }
    return;
  }
  array(value, path, 1);
  const child = kind === "Polygon" ? "Ring" : kind.slice(5);
  value.forEach((item, i) => {
    coordinates(item, `${path}[${i}]`, child);
  });
}

function checkMetadata(value: Record<string, unknown>, path: string) {
  if ("bbox" in value) {
    const box = value.bbox;
    if (
      !Array.isArray(box) ||
      ![4, 6].includes(box.length) ||
      !box.every(Number.isFinite)
    ) {
      throw new Error(`${path}.bbox must contain four or six finite numbers.`);
    }
  }
  if ("crs" in value && value.crs != null) {
    const crs = value.crs;
    if (
      !object(crs) ||
      !object(crs.properties) ||
      typeof crs.properties.name !== "string" ||
      !/(?:CRS84|EPSG(?::|::|\/0\/)4326)$/i.test(crs.properties.name)
    ) {
      throw new Error(
        `${path} declares a different coordinate system. Reproject to WGS 84 longitude and latitude first.`,
      );
    }
  }
}

export function checkGeometry(
  value: unknown,
  path = "Geometry",
  depth = 0,
): asserts value is Geometry {
  if (!object(value))
    throw new Error(`${path} must be a GeoJSON geometry object.`);
  checkMetadata(value, path);
  if (value.type === "GeometryCollection") {
    if (depth >= 8)
      throw new Error("Flatten nested GeometryCollections first.");
    array(value.geometries, `${path}.geometries`, 0);
    value.geometries.forEach((item, i) => {
      checkGeometry(item, `${path}.geometries[${i}]`, depth + 1);
    });
    return;
  }
  if (
    typeof value.type !== "string" ||
    !/^(?:Multi)?(?:Point|LineString|Polygon)$/.test(value.type)
  ) {
    throw new Error(
      `${path} has an unknown geometry type. Use a GeoJSON Point, LineString, Polygon, multi-geometry or GeometryCollection.`,
    );
  }
  coordinates(value.coordinates, `${path}.coordinates`, value.type);
}

function checkFeature(value: unknown, path: string): asserts value is Item {
  if (!object(value) || value.type !== "Feature")
    throw new Error(`${path} must be a Feature.`);
  checkMetadata(value, path);
  if (value.properties !== null && !object(value.properties)) {
    throw new Error(
      `${path}.properties must be an object or null. Use {} for an empty set of properties.`,
    );
  }
  if (
    "id" in value &&
    typeof value.id !== "string" &&
    !Number.isFinite(value.id)
  ) {
    throw new Error(`${path}.id must be a string or a number.`);
  }
  if (value.geometry !== null)
    checkGeometry(value.geometry, `${path}.geometry`);
}

export function validate(value: unknown): asserts value is Document {
  if (!object(value))
    throw new Error(
      "Expected a GeoJSON geometry, Feature or FeatureCollection.",
    );
  if (value.type === "FeatureCollection") {
    checkMetadata(value, "FeatureCollection");
    array(value.features, "features", 0);
    value.features.forEach((feature, i) => {
      checkFeature(feature, `features[${i}]`);
    });
  } else if (value.type === "Feature") {
    checkFeature(value, "Feature");
  } else {
    checkGeometry(value);
  }
}

export function collectionOf(value: Document): Collection {
  if (value.type === "FeatureCollection") return value;
  return {
    type: "FeatureCollection",
    features: [
      value.type === "Feature"
        ? value
        : { type: "Feature", properties: {}, geometry: value },
    ],
  };
}

export function readGeoJson(text: string): Document {
  const data = parseJson(text);
  validate(data);
  return data;
}

export function visitPositions(
  geometry: Geometry | null,
  visit: (position: Position) => void,
) {
  if (!geometry) return;
  if (geometry.type === "GeometryCollection") {
    for (const child of geometry.geometries) visitPositions(child, visit);
    return;
  }
  function walk(coords: Position | Position[] | Position[][] | Position[][][]) {
    if (typeof coords[0] === "number") visit(coords as Position);
    else
      for (const part of coords as Position[] | Position[][] | Position[][][])
        walk(part);
  }
  walk(geometry.coordinates);
}

export function extent(data: Collection) {
  let count = 0;
  let west = Infinity,
    south = Infinity,
    east = -Infinity,
    north = -Infinity;
  for (const { geometry } of data.features) {
    visitPositions(geometry, ([x, y]) => {
      count++;
      west = Math.min(west, x);
      east = Math.max(east, x);
      south = Math.min(south, y);
      north = Math.max(north, y);
    });
  }
  return { count, west, south, east, north };
}

// Only the camera can wrap. A continuous line or ring connecting the two
// hemispheres still needs to fit in the original longitude range.
function crossesZero(geometry: Geometry | null): boolean {
  const crosses = (line: Position[]) =>
    line.some(([x]) => x < 0 !== line[0][0] < 0);
  switch (geometry?.type) {
    case "LineString":
      return crosses(geometry.coordinates);
    case "MultiLineString":
    case "Polygon":
      return geometry.coordinates.some(crosses);
    case "MultiPolygon":
      return geometry.coordinates.some((polygon) => polygon.some(crosses));
    case "GeometryCollection":
      return geometry.geometries.some(crossesZero);
    default:
      return false;
  }
}

export function cameraExtent(data: Collection) {
  const box = extent(data);
  if (box.east - box.west <= 180) return box;
  let west = 360;
  let east = 0;
  for (const { geometry } of data.features) {
    if (crossesZero(geometry)) return box;
    visitPositions(geometry, ([x]) => {
      const longitude = x < 0 ? x + 360 : x;
      west = Math.min(west, longitude);
      east = Math.max(east, longitude);
    });
    if (east - west >= 180) return box;
  }
  return { ...box, west, east };
}

// Rebuild geometry rather than changing the source. This also removes obsolete
// bounding boxes and any foreign metadata embedded in geometry objects.
export function bareGeometry(geometry: Geometry | null): Geometry | null {
  if (!geometry) return null;
  if (geometry.type === "GeometryCollection")
    return {
      type: geometry.type,
      geometries: geometry.geometries.map((g) => bareGeometry(g) as Geometry),
    };
  return { type: geometry.type, coordinates: geometry.coordinates } as Geometry;
}

export function fieldNames(data: Collection) {
  const keys = new Set<string>();
  for (const feature of data.features) {
    for (const field of Object.keys(feature.properties ?? {})) {
      keys.add(field);
      if (keys.size > 1000)
        throw new Error(
          "Reduce the number of distinct fields to 1,000 or fewer.",
        );
    }
  }
  return Array.from(keys);
}
