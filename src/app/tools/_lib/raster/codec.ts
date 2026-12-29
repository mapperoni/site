import type { Raster } from "./types.ts";

export { decode, inspect } from "./tiff-read.ts";
export { encode } from "./tiff-write.ts";

// The GDAL_NODATA key applies a single value across all bands. Alpha is
// handled separately so interpolation can weight partially covered pixels.
export function isValid(r: Raster, pixel: number): boolean {
  if (r.validity && !r.validity[pixel]) return false;
  if (r.noData === undefined) return true;
  for (let band = 0; band < r.bands; band++) {
    if (band === r.alpha) continue;
    const sample = r.data[pixel * r.bands + band];
    if (
      sample !== r.noData &&
      !(Number.isNaN(sample) && Number.isNaN(r.noData))
    )
      return true;
  }
  return false;
}

export function display(r: Raster): Uint8ClampedArray<ArrayBuffer> {
  const { width, height, bands, data, palette, alpha, bits, photometric } = r;
  const pixels = width * height;
  const out = new Uint8ClampedArray(pixels * 4);
  const channels = photometric === 2 ? 3 : 1;
  const full = 2 ** bits - 1;
  let low = 0,
    high = full;
  if (!palette && alpha === undefined && (r.sampleFormat !== 1 || bits > 8)) {
    low = Infinity;
    high = -Infinity;
    for (let p = 0; p < pixels; p++) {
      if (!isValid(r, p)) continue;
      for (let i = 0; i < channels; i++) {
        const sample = data[p * bands + i];
        if (Number.isFinite(sample)) {
          low = Math.min(low, sample);
          high = Math.max(high, sample);
        }
      }
    }
    if (high === low) {
      low = Math.min(0, high);
      high = Math.max(1, high);
    }
  }
  for (let p = 0; p < pixels; p++) {
    if (!isValid(r, p)) continue;
    const a = alpha === undefined ? 1 : data[p * bands + alpha] / full;
    out[p * 4 + 3] = a * 255;
    if (!out[p * 4 + 3]) continue;
    for (let i = 0; i < 3; i++) {
      const sample = data[p * bands + (channels === 1 ? 0 : i)];
      if (!Number.isFinite(sample)) {
        out.fill(0, p * 4, p * 4 + 4);
        break;
      }
      const value = palette
        ? palette[i * (full + 1) + sample] / 65535
        : ((r.premultiplied ? sample / a : sample) - low) / (high - low);
      out[p * 4 + i] = 255 * (photometric === 0 ? 1 - value : value);
    }
  }
  return out;
}
