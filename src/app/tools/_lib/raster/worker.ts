import { decode, display, encode, inspect } from "./codec.ts";
import { convert, footprint, preview } from "./engine.ts";
import { readImage } from "./images.ts";
import type { Details, Job, Response } from "./jobs.ts";
import type { Header, Raster } from "./types.ts";

function send(response: Response) {
  self.postMessage(response, {
    transfer:
      "preview" in response && response.preview
        ? [response.preview.rgba.buffer]
        : [],
  });
}
function message(e: unknown) {
  return e instanceof Error
    ? e.message
    : "Could not read this file. Try exporting a new copy from your GIS.";
}
function details(header: Header): Details {
  try {
    return { header, bounds: footprint(header) };
  } catch (e) {
    return { header, problem: message(e) };
  }
}

// A synthetic field centred on the Ferry Building. The two mosaic sheets
// share a strip of pixels so the stacking order is visible.
async function example(index: number, plain: boolean) {
  const width = 512,
    height = 320;
  const ctx = new OffscreenCanvas(width, height).getContext("2d");
  if (!ctx) throw new Error("This example requires OffscreenCanvas support.");
  const gradient = ctx.createLinearGradient(0, 0, width, height);
  gradient.addColorStop(0, index ? "#d9484d" : "#155e75");
  gradient.addColorStop(0.55, index ? "#f59e0b" : "#14b8a6");
  gradient.addColorStop(1, "#fef08a");
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.globalCompositeOperation = "destination-out";
  for (let radius = 32; radius < 350; radius += 32) {
    ctx.beginPath();
    ctx.arc(width / 2, height / 2, radius, 0, 2 * Math.PI);
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  ctx.clearRect(width / 2 - 2, 0, 4, height);
  ctx.clearRect(0, height / 2 - 2, width, 4);
  if (plain)
    return new File([await ctx.canvas.convertToBlob()], "alignment.png", {
      type: "image/png",
    });
  const step = 0.00005;
  const blob = encode({
    width,
    height,
    epsg: 4326,
    affine: [
      step,
      0,
      -122.3933 + (index * 416 - width / 2) * step,
      0,
      -step,
      37.7955 + (height / 2) * step,
    ],
    bands: 4,
    bits: 8,
    sampleFormat: 1,
    alpha: 3,
    mask: false,
    photometric: 2,
    compression: "Deflate",
    warnings: [],
    data: new Uint8Array(ctx.getImageData(0, 0, width, height).data.buffer),
  });
  return new File([blob], index ? "east.tif" : "west.tif", {
    type: "image/tiff",
  });
}

// Keep the full raster inside the worker. Static previews only need screen resolution.
function thumbnail(source: Raster) {
  const pixels = display(source);
  const factor = Math.max(1, source.width / 1536, source.height / 1536);
  const width = Math.max(1, Math.round(source.width / factor)),
    height = Math.max(1, Math.round(source.height / factor));
  if (factor === 1) return { width, height, rgba: pixels };
  const rgba = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y++) {
    const row = Math.floor(((y + 0.5) * source.height) / height);
    for (let x = 0; x < width; x++) {
      const col = Math.floor(((x + 0.5) * source.width) / width);
      const start = 4 * (row * source.width + col);
      rgba.set(pixels.subarray(start, start + 4), 4 * (y * width + x));
    }
  }
  return { width, height, rgba };
}

async function run({ files, options, task }: Job) {
  const { slug } = options;
  const plain = slug === "image-georeferencer",
    merge = slug === "geotiff-merger";
  if (task === "example") {
    files = [await example(0, plain)];
    if (merge) files.push(await example(1, false));
  }
  const rasters: Raster[] = [];
  if (plain) {
    const raster = await readImage(files[0]);
    rasters.push(raster);
    const { data, ...header } = raster;
    if (task !== "export") send({ files, details: [{ header }] });
  } else {
    const headers: Header[] = [];
    for (const file of files) headers.push(await inspect(file));
    if (task !== "export") send({ files, details: headers.map(details) });
    if (slug === "geotiff-metadata-viewer") {
      send({});
      return;
    }
    if (slug === "geotiff-to-geojson") {
      if (task !== "export") {
        send({});
        return;
      }
      rasters.push({ ...headers[0], data: new Uint8Array() });
    } else {
      let pixels = 0,
        bytes = 0;
      for (const h of headers) {
        pixels += h.width * h.height;
        bytes += h.width * h.height * h.bands * Math.ceil(h.bits / 8);
      }
      if (pixels > 20_000_000 || bytes > 128 * 1024 ** 2)
        throw new Error(
          "These images exceed the decoding budget. Choose smaller rasters totalling up to 20 million pixels and 128 MiB of samples.",
        );
      for (const file of files) rasters.push(await decode(file));
    }
  }
  if (task === "export") {
    send({ result: await convert(rasters, options) });
    return;
  }
  const r = rasters[0];
  if (!plain && slug !== "geotiff-to-png") {
    try {
      send({ preview: preview(rasters, options.reverse) });
      return;
    } catch (e) {
      if (merge || slug === "geotiff-cropper") throw e;
      if (slug === "geotiff-optimizer" || slug === "geotiff-to-kmz") throw e;
      if (slug !== "geotiff-viewer") {
        send({ notice: message(e) });
        return;
      }
    }
  }
  send({
    preview: thumbnail(r),
    notice:
      slug === "geotiff-viewer"
        ? "Showing image pixels only. This raster could not be placed on the map."
        : undefined,
  });
}
self.onmessage = (event: MessageEvent<Job>) =>
  run(event.data).catch((e) => send({ error: message(e) }));
