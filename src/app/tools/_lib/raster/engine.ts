import { encode } from "./codec.ts";
import { boundary, fit, footprint, grid, northUp } from "./grid.ts";
import { imageFile, kmz } from "./image-output.ts";
import { crop, merge, rgba, warp } from "./samples.ts";
import type { Options, Preview, Raster, Result } from "./types.ts";

export { footprint } from "./grid.ts";
export { targets } from "./targets.ts";

export function preview(inputs: Raster[], reverse: boolean): Preview {
  const source = inputs.length === 1 ? inputs[0] : merge(inputs, reverse);
  const target = fit(northUp(grid(source), 3857), 1536, 1536 ** 2);
  const { width, height, data } = warp(rgba(source), target, false);
  return {
    width,
    height,
    rgba: new Uint8ClampedArray(data.buffer, data.byteOffset, data.byteLength),
    bounds: footprint(source),
  };
}

function tiff(output: Raster, warnings: string[] = []): Result {
  grid(output);
  return {
    blob: encode(output),
    extension: "tif",
    width: output.width,
    height: output.height,
    warnings,
  };
}

function optimize(source: Raster) {
  const full = northUp(grid(source), 3857);
  const pixels = rgba(source);
  let target = fit(full, 4096, 4194304);
  const warnings: string[] = [];
  if (source.bits > 8)
    warnings.push(
      `Converted ${source.bits}-bit samples to 8-bit display colors.`,
    );
  // Actual compressed size varies with the imagery. Always resample from the
  // original, including when a high-entropy result needs another reduction.
  while (true) {
    const result = tiff(warp(pixels, target, false), warnings);
    if (result.blob.size <= 10_000_000) {
      if (target.width < full.width || target.height < full.height)
        warnings.push(
          `Reduced the north-up image from ${full.width} × ${full.height} to ${target.width} × ${target.height} to fit upload limits.`,
        );
      return result;
    }
    const count = target.width * target.height;
    const limit = Math.floor((count * 9_500_000) / result.blob.size);
    target = fit(target, 4096, limit);
  }
}

export async function convert(
  inputs: Raster[],
  options: Options,
): Promise<Result> {
  const source = inputs[0];
  switch (options.slug) {
    case "geotiff-optimizer":
      return optimize(source);
    case "image-georeferencer":
      if (!options.placement)
        throw new Error("Place the image on the map before exporting.");
      return optimize({ ...source, epsg: 3857, affine: options.placement });
    case "geotiff-reprojector":
      return tiff(
        warp(source, northUp(grid(source), options.target), options.nearest),
      );
    case "geotiff-compressor":
      return tiff(source);
    case "geotiff-cropper":
      if (!options.crop)
        throw new Error("Draw a rectangle over the image to select an area.");
      return tiff(crop(source, options.crop));
    case "geotiff-merger":
      if (inputs.length < 2)
        throw new Error("Choose two or more GeoTIFFs for the mosaic.");
      return tiff(merge(inputs, options.reverse));
    case "geotiff-to-geojson": {
      const shape = {
        type: "Feature",
        properties: {},
        geometry: { type: "Polygon", coordinates: [boundary(grid(source))] },
      };
      return {
        blob: new Blob([JSON.stringify(shape)], {
          type: "application/geo+json",
        }),
        extension: "geojson",
        warnings: [],
      };
    }
    case "geotiff-to-kmz":
      return kmz(warp(rgba(source), northUp(grid(source), 4326), false));
    case "geotiff-to-png":
      return imageFile(rgba(source), options);
    default:
      throw new Error("This tool does not have a file export.");
  }
}
