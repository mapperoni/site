import { display, isValid } from "./codec.ts";
import {
  type Grid,
  grid,
  inverse,
  pixelLookup,
  transform,
  windowFor,
} from "./grid.ts";
import type { Affine, Bounds, Raster } from "./types.ts";

function allocate(
  source: Raster,
  width: number,
  height: number,
  mask: boolean,
): Raster {
  const pixels = width * height;
  const bytes =
    pixels * (source.bands * source.data.BYTES_PER_ELEMENT + Number(mask));
  if (
    !Number.isSafeInteger(pixels) ||
    pixels < 1 ||
    pixels > 20_000_000 ||
    bytes > 128 * 1024 * 1024
  ) {
    throw new Error(
      "The output would exceed 20 million pixels or 128 MiB of sample data. Crop the inputs or reduce their resolution first.",
    );
  }
  const Samples = source.data.constructor as typeof Uint8Array;
  return {
    ...source,
    width,
    height,
    mask,
    validity: mask ? new Uint8Array(pixels) : undefined,
    data: new Samples(pixels * source.bands),
  };
}

export function rgba(source: Raster): Raster {
  const { width, height, epsg, affine } = source;
  const pixels = display(source);
  return {
    width,
    height,
    epsg,
    affine,
    geographic: epsg === 4326,
    bands: 4,
    bits: 8,
    sampleFormat: 1,
    alpha: 3,
    compression: "Deflate",
    photometric: 2,
    mask: false,
    warnings: [],
    data: new Uint8Array(pixels.buffer, pixels.byteOffset, pixels.byteLength),
  };
}

function copyPixel(source: Raster, i: number, target: Raster, j: number) {
  for (let k = 0; k < source.bands; k++)
    target.data[j * source.bands + k] = source.data[i * source.bands + k];
}
function sampleValue(source: Raster, value: number) {
  return source.sampleFormat === 3 ? value : Math.round(value);
}

// Bilinear interpolation uses premultiplied color so invisible neighbors never bleed in.
function interpolator(source: Raster, target: Raster) {
  const { data, width, height, bands, alpha, premultiplied } = source;
  const maxAlpha = 2 ** source.bits - 1;
  const sums = new Float64Array(bands);
  return (x: number, y: number, j: number) => {
    sums.fill(0);
    const left = Math.floor(x - 0.5),
      top = Math.floor(y - 0.5);
    const dx = x - 0.5 - left,
      dy = y - 0.5 - top;
    let total = 0,
      coverage = 0;
    for (let v = 0; v < 2; v++) {
      for (let u = 0; u < 2; u++) {
        const px = left + u,
          py = top + v,
          i = py * width + px;
        const weight = (u ? dx : 1 - dx) * (v ? dy : 1 - dy);
        if (
          !weight ||
          px < 0 ||
          py < 0 ||
          px >= width ||
          py >= height ||
          !isValid(source, i)
        )
          continue;
        const a = alpha === undefined ? 1 : data[i * bands + alpha] / maxAlpha;
        total += weight;
        coverage += weight * a;
        if (a === 0) continue;
        for (let b = 0; b < bands; b++)
          sums[b] += data[i * bands + b] * weight * (premultiplied ? 1 : a);
      }
    }
    if (!coverage) return;
    for (let b = 0; b < bands; b++) {
      const value =
        b === alpha
          ? (maxAlpha * coverage) / total
          : sums[b] / (premultiplied ? total : coverage);
      target.data[j * bands + b] = sampleValue(source, value);
    }
    if (alpha !== undefined && target.data[j * bands + alpha] === 0)
      target.data.fill(0, j * bands, (j + 1) * bands);
  };
}

function finishMask(output: Raster) {
  if (output.validity && !output.validity.includes(0)) {
    output.validity = undefined;
    output.mask = false;
  }
  return output;
}

export function warp(source: Raster, target: Grid, nearest: boolean) {
  if (source.palette && !nearest)
    throw new Error("Choose nearest neighbour to preserve palette indices.");
  const lookup = pixelLookup(grid(source), target);
  const { width, height, epsg, affine } = target;
  const output = allocate(
    source,
    width,
    height,
    source.alpha === undefined || !!source.validity,
  );
  output.affine = affine;
  output.epsg = epsg;
  output.geographic = epsg === 4326;
  output.units = epsg === 4326 ? "degrees" : "metres";
  // After interpolation a valid sample may equal the former NoData sentinel.
  // Preserve the distinction via a separate validity plane or an alpha channel.
  output.noData = undefined;
  const interpolate = interpolator(source, output);
  for (let row = 0; row < height; row++)
    for (let col = 0; col < width; col++) {
      const [x, y] = lookup(col, row);
      if (!(x >= 0 && x < source.width && y >= 0 && y < source.height))
        continue;
      const i = Math.floor(y) * source.width + Math.floor(x),
        j = row * width + col;
      if (!isValid(source, i)) continue;
      if (output.validity) output.validity[j] = 255;
      if (nearest) copyPixel(source, i, output, j);
      else interpolate(x, y, j);
    }
  return finishMask(output);
}

function shifted(affine: Affine, x: number, y: number): Affine {
  const [a, b, , d, e] = affine;
  const [c, f] = transform(affine, x, y);
  return [a, b, c, d, e, f];
}

export function crop(source: Raster, bounds: Bounds) {
  const g = grid(source);
  const { x, y, width, height } = windowFor(g, bounds);
  const output = allocate(source, width, height, !!source.validity);
  output.affine = shifted(g.affine, x, y);
  for (let j = 0; j < height; j++) {
    const i = (y + j) * source.width + x;
    output.data.set(
      source.data.subarray(i * source.bands, (i + width) * source.bands),
      j * width * source.bands,
    );
    if (source.validity)
      output.validity?.set(source.validity.subarray(i, i + width), j * width);
  }
  return output;
}

function aligned(a: number, b: number) {
  return Math.abs(a - b) <= 1e-6;
}
function offset(first: Raster, next: Raster) {
  const { epsg, affine } = grid(first);
  const other = grid(next);
  if (epsg !== other.epsg)
    throw new Error(
      "The images need the same coordinate reference system (CRS). Reproject them to a common grid first.",
    );
  if (
    first.bands !== next.bands ||
    first.bits !== next.bits ||
    first.sampleFormat !== next.sampleFormat ||
    first.photometric !== next.photometric ||
    first.alpha !== next.alpha ||
    !!first.premultiplied !== !!next.premultiplied ||
    first.palette?.length !== next.palette?.length ||
    first.palette?.some((value, i) => value !== next.palette?.[i])
  )
    throw new Error(
      "Match the bands, sample type, color model, palette and alpha encoding of all inputs first.",
    );
  const toPixels = inverse(affine);
  const [x, y] = transform(toPixels, ...transform(other.affine, 0, 0));
  // Test across the full raster, as small differences in resolution accumulate.
  for (const [u, v] of [
    [next.width, 0],
    [0, next.height],
  ]) {
    const [px, py] = transform(toPixels, ...transform(other.affine, u, v));
    if (!aligned(px, x + u) || !aligned(py, y + v))
      throw new Error(
        "Match the pixel resolution and rotation of all images first.",
      );
  }
  if (!aligned(x, Math.round(x)) || !aligned(y, Math.round(y)))
    throw new Error(
      "The pixel edges don’t line up. Use your GIS to align the images to the same grid.",
    );
  return { x: Math.round(x), y: Math.round(y), next };
}

export function merge(inputs: Raster[], reverse: boolean) {
  const first = inputs[0];
  const offsets = inputs.map((next) => offset(first, next));
  const left = Math.min(...offsets.map((o) => o.x)),
    top = Math.min(...offsets.map((o) => o.y));
  const width = Math.max(...offsets.map((o) => o.x + o.next.width)) - left;
  const height = Math.max(...offsets.map((o) => o.y + o.next.height)) - top;
  const output = allocate(first, width, height, first.alpha === undefined);
  output.affine = shifted(grid(first).affine, left, top);
  output.noData = undefined;
  for (const { x, y, next } of reverse ? offsets : offsets.reverse()) {
    for (let row = 0; row < next.height; row++)
      for (let col = 0; col < next.width; col++) {
        const i = row * next.width + col;
        if (
          !isValid(next, i) ||
          (next.alpha !== undefined && !next.data[i * next.bands + next.alpha])
        )
          continue;
        const j = (y - top + row) * width + x - left + col;
        if (output.validity) output.validity[j] = 255;
        copyPixel(next, i, output, j);
      }
  }
  return finishMask(output);
}
