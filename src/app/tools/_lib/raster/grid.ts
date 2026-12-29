import proj4 from "proj4";
import { targets } from "./targets.ts";
import type { Affine, Bounds, Header } from "./types.ts";

export type Grid = {
  width: number;
  height: number;
  affine: Affine;
  epsg: number;
};
type XY = [number, number];
type Transform = (point: XY) => XY;
const british =
  "+proj=tmerc +lat_0=49 +lon_0=-2 +k=0.9996012717 +x_0=400000 +y_0=-100000 +datum=OSGB36 +units=m";
const irish =
  "+proj=tmerc +lat_0=53.5 +lon_0=-8 +k=0.99982 +x_0=600000 +y_0=750000 +ellps=GRS80 +towgs84=0,0,0 +units=m";
export function definition(code: number) {
  if (code === 27700) return british;
  if (code === 2157) return irish;
  if (targets.some((target) => target.value === code)) return `EPSG:${code}`;
  throw new Error(
    `EPSG:${code} is unavailable here. Use a desktop GIS with the required datum grids to reproject into WGS 84 first.`,
  );
}

function project(from: number, to: number): Transform {
  if (from === to) return (point) => point;
  return proj4(definition(from), definition(to)).forward;
}

export function transform(
  [a, b, c, d, e, f]: Affine,
  x: number,
  y: number,
): XY {
  return [a * x + b * y + c, d * x + e * y + f];
}

export function inverse([a, b, c, d, e, f]: Affine): Affine {
  const det = a * e - b * d;
  if (!Number.isFinite(det) || !det)
    throw new Error(
      "Invalid pixel transform. Check the georeferencing in a desktop GIS.",
    );
  return [
    e / det,
    -b / det,
    (b * f - c * e) / det,
    -d / det,
    a / det,
    (c * d - a * f) / det,
  ];
}

export function grid({ width, height, affine, epsg }: Header): Grid {
  if (!epsg || !affine)
    throw new Error(
      "To place this image, the tool needs both a coordinate reference system (CRS) and the location of the pixels. Check the source file’s georeferencing.",
    );
  inverse(affine);
  return { width, height, affine, epsg };
}

// Densify each edge before transforming. The corners alone miss extrema on curved edges.
function ring(width: number, height: number, fn: (x: number, y: number) => XY) {
  const points: XY[] = [];
  const corners = [
    [0, 0],
    [0, height],
    [width, height],
    [width, 0],
    [0, 0],
  ];
  for (let edge = 0; edge < 4; edge++) {
    const [x, y] = corners[edge],
      [u, v] = corners[edge + 1];
    for (let i = 0; i < 128; i++) {
      const point = fn(x + ((u - x) * i) / 128, y + ((v - y) * i) / 128);
      if (!point.every(Number.isFinite))
        throw new Error(
          "The image lies outside this projection. Check the source and target CRS.",
        );
      points.push(point);
    }
  }
  points.push(points[0]);
  return points;
}
export function boundary({ width, height, affine, epsg }: Grid) {
  const toDegrees = project(epsg, 4326);
  const points = ring(width, height, (x, y) => {
    const point = transform(affine, x, y);
    // Proj4 normally wraps longitudes. A wrapped footprint would no longer
    // agree with an unchanged Web Mercator origin in the output GeoTIFF.
    if (epsg === 3857 && Math.abs(point[0]) > Math.PI * 6378137 + 0.01)
      throw new Error(
        "This image extends outside the Web Mercator world. Check the origin or split the image at the date line.",
      );
    return toDegrees(point);
  });
  let area = 0;
  for (let i = 0; i < points.length - 1; i++) {
    const [x, y] = points[i],
      [u, v] = points[i + 1];
    if (Math.abs(x) > 180.0000001 || Math.abs(y) > 90 || Math.abs(x - u) > 180)
      throw new Error(
        "This footprint crosses the date line or falls outside longitude and latitude limits. Split it or check its CRS in a GIS.",
      );
    area +=
      (x - points[0][0]) * (v - points[0][1]) -
      (y - points[0][1]) * (u - points[0][0]);
  }
  if (!area)
    throw new Error(
      "The geographic footprint has no area. Check the image georeferencing.",
    );
  return area > 0 ? points : points.reverse();
}
export function extent(points: XY[]): Bounds {
  const xs = points.map((p) => p[0]),
    ys = points.map((p) => p[1]);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}
export function footprint(header: Header): Bounds {
  return extent(boundary(grid(header)));
}

function checkTarget(epsg: number, [west, south, east, north]: Bounds) {
  if (epsg === 3857 && (north > 85.051129 || south < -85.051129))
    throw new Error(
      "Web Mercator ends at ±85.051129°. Clip the image to that latitude range first.",
    );
  if (epsg === 4326 || epsg === 3857) return;
  // Leave room for datasets that overlap adjacent zones slightly.
  if (epsg === 27700 && west >= -10 && east <= 4 && north <= 62 && south >= 49)
    return;
  if (epsg === 2157 && west >= -12 && east <= -5 && north <= 56 && south >= 50)
    return;
  if (epsg >= 32601) {
    const central = 6 * (epsg % 100) - 183;
    if (
      west >= central - 9 &&
      east <= central + 9 &&
      (epsg >= 32701 ? south >= -80 && north <= 1 : south >= -1 && north <= 84)
    )
      return;
  }
  throw new Error(
    "The image is outside the target CRS area. Choose a projection or UTM zone that covers the image.",
  );
}

export function northUp(source: Grid, epsg: number): Grid {
  const perimeter = boundary(source);
  checkTarget(epsg, extent(perimeter));
  const { width, height, affine } = source;
  const forward = project(source.epsg, epsg);
  const at = (x: number, y: number) => forward(transform(affine, x, y));
  const [west, south, east, north] = extent(ring(width, height, at));
  // Estimate a target pixel from the two source axes. A quarter turn swaps width and height.
  const [x0, y0] = at(0, height / 2),
    [x1, y1] = at(width, height / 2);
  const [x2, y2] = at(width / 2, 0),
    [x3, y3] = at(width / 2, height);
  const w = Math.max(
    1,
    Math.round(
      (east - west) / Math.hypot((x1 - x0) / width, (x3 - x2) / height),
    ),
  );
  const h = Math.max(
    1,
    Math.round(
      (north - south) / Math.hypot((y1 - y0) / width, (y3 - y2) / height),
    ),
  );
  if (!Number.isSafeInteger(w * h) || !(east > west && north > south))
    throw new Error(
      "Cannot calculate a valid pixel size. Check the target projection and image bounds.",
    );
  return {
    width: w,
    height: h,
    epsg,
    affine: [(east - west) / w, 0, west, 0, (south - north) / h, north],
  };
}

export function fit(source: Grid, side: number, pixels: number): Grid {
  const {
    width,
    height,
    affine: [a, , c, , , f],
  } = source;
  const factor = Math.min(
    1,
    side / Math.max(width, height),
    Math.sqrt(pixels / (width * height)),
  );
  const w = Math.max(1, Math.floor(width * factor)),
    h = Math.max(1, Math.floor(height * factor));
  return {
    ...source,
    width: w,
    height: h,
    affine: [(a * width) / w, 0, c, 0, (source.affine[4] * height) / h, f],
  };
}

export function pixelLookup(source: Grid, target: Grid) {
  const convert = project(target.epsg, source.epsg);
  const toPixels = inverse(source.affine);
  return (x: number, y: number) => {
    const [u, v] = convert(transform(target.affine, x + 0.5, y + 0.5));
    return transform(toPixels, u, v);
  };
}

export function windowFor(source: Grid, [west, south, east, north]: Bounds) {
  const convert = project(4326, source.epsg);
  const toPixels = inverse(source.affine);
  const [x0, y0, x1, y1] = extent(
    ring(1, 1, (x, y) =>
      transform(
        toPixels,
        ...convert([west + x * (east - west), north + y * (south - north)]),
      ),
    ),
  );
  // Allow a small transform round-trip error at exact pixel boundaries.
  const x = Math.max(0, Math.floor(x0 + 1e-7)),
    y = Math.max(0, Math.floor(y0 + 1e-7));
  const width = Math.min(source.width, Math.ceil(x1 - 1e-7)) - x,
    height = Math.min(source.height, Math.ceil(y1 - 1e-7)) - y;
  if (width <= 0 || height <= 0)
    throw new Error(
      "Draw a rectangle over the image to select at least one pixel.",
    );
  return { x, y, width, height };
}
