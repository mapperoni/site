import { GeoTIFF, type GeoTIFFImage } from "geotiff";
import { targets } from "./targets.ts";
import { readBlocks } from "./tiff-blocks.ts";
import type { Affine, Header, Raster } from "./types.ts";

type Slice = { offset: number; length: number };
async function open(file: Blob) {
  const read = ({ offset, length }: Slice) =>
    file.slice(offset, offset + length).arrayBuffer();
  return GeoTIFF.fromSource({
    fileSize: file.size,
    fetch: (slices) => Promise.all(slices.map(read)),
    fetchSlice: async (slice) => ({ ...slice, data: await read(slice) }),
    close: async () => {},
  });
}

// geotiff.js allocates typed arrays according to field counts before reading
// their values. Validate the directory itself first, including deferred tags.
async function checkDirectory(
  file: Blob,
  tiff: GeoTIFF,
  offset: number,
  budget: number,
) {
  const { bigTiff: big, littleEndian: le } = tiff;
  const start = big ? 8 : 2,
    step = big ? 20 : 12;
  const view = new DataView(
    await file.slice(offset, offset + start + 512 * step).arrayBuffer(),
  );
  const count = big ? Number(view.getBigUint64(0, le)) : view.getUint16(0, le);
  if (count < 1 || count > 512)
    throw new Error("Invalid or excessively large TIFF directory.");
  const tags = new Set<number>();
  for (let i = 0; i < count; i++) {
    const pos = start + step * i;
    const id = view.getUint16(pos, le);
    const length = big
      ? Number(view.getBigUint64(pos + 4, le))
      : view.getUint32(pos + 4, le);
    budget -= length;
    if (tags.has(id) || budget < 0)
      throw new Error(
        "Duplicated or oversized TIFF tags. Re-export with standard metadata.",
      );
    tags.add(id);
  }
  return budget;
}

function placement(image: GeoTIFFImage, h: Header) {
  const dir = image.fileDirectory;
  const keys = image.getGeoKeys();
  const names = dir.getValue("GeoKeyDirectory");
  const model = keys?.GTModelTypeGeoKey;
  const kind = keys?.GTRasterTypeGeoKey ?? 1;
  const projected = keys?.ProjectedCSTypeGeoKey;
  const geographic = keys?.GeographicTypeGeoKey;
  const epsg = projected ?? geographic;
  h.geographic = projected === undefined && geographic !== undefined;
  h.point = kind === 2;
  const units = h.geographic
    ? keys?.GeogAngularUnitsGeoKey
    : keys?.ProjLinearUnitsGeoKey;
  const known = targets.some((t) => t.value === epsg);
  // A projected CRS may include its base geographic CRS as a second key.
  const base = epsg === 27700 ? 4277 : epsg === 2157 ? 4173 : 4326;
  const unitNames: Record<number, string> = {
    9001: "metres",
    9002: "feet",
    9003: "US survey feet",
    9101: "radians",
    9102: "degrees",
  };
  h.units =
    units !== undefined
      ? (unitNames[units] ?? `unit code ${units}`)
      : known
        ? epsg === 4326
          ? "degrees"
          : "metres"
        : undefined;
  let invalid = false;
  if (names) {
    invalid = names[0] !== 1 || names[1] !== 1 || names.length < 4;
    const seen = new Set<number>();
    for (let i = 4; i <= names[3] * 4; i += 4) {
      if (
        seen.has(names[i]) ||
        i + 3 >= names.length ||
        ([1024, 1025, 2048, 2054, 3072, 3076].includes(names[i]) &&
          (names[i + 1] !== 0 || names[i + 2] !== 1))
      ) {
        invalid = true;
        break;
      }
      seen.add(names[i]);
    }
  }
  if (
    invalid ||
    ![1, 2].includes(kind) ||
    (model !== undefined &&
      model !== (h.geographic ? 2 : 1) &&
      epsg !== undefined) ||
    (known &&
      ((epsg === 4326) !== h.geographic ||
        (geographic !== undefined && geographic !== base) ||
        (units !== undefined && units !== (epsg === 4326 ? 9102 : 9001))))
  ) {
    h.warnings.push(
      "Conflicting CRS, raster type or unit keys. Correct the GeoTIFF in a GIS before mapping.",
    );
  } else if (!Number.isInteger(epsg) || epsg <= 0 || epsg >= 32767)
    h.warnings.push(
      "No embedded EPSG code. Assign the known CRS in a GIS before mapping.",
    );
  else h.epsg = epsg;
  const m = dir.getValue("ModelTransformation");
  const t = dir.getValue("ModelTiepoint");
  const s = dir.getValue("ModelPixelScale");
  let transform: Affine | undefined;
  if (
    m &&
    m.length === 16 &&
    !t &&
    !s &&
    m[12] === 0 &&
    m[13] === 0 &&
    m[15] === 1
  )
    transform = [m[0], m[1], m[3], m[4], m[5], m[7]];
  else if (!m && s && s.length >= 2 && t?.length === 6)
    transform = [s[0], 0, t[3] - t[0] * s[0], 0, -s[1], t[4] + t[1] * s[1]];
  if (
    !transform?.every(Number.isFinite) ||
    !(transform[0] * transform[4] - transform[1] * transform[3])
  ) {
    h.warnings.push(
      m || t || s
        ? "Conflicting or incomplete pixel transform. Export a single affine transform from your GIS."
        : "The file doesn’t say where the image belongs on the map. Georeference it first.",
    );
    return;
  }
  if (h.point) {
    transform[2] -= 0.5 * (transform[0] + transform[1]);
    transform[5] -= 0.5 * (transform[3] + transform[4]);
  }
  h.affine = transform;
}

const compressions: Record<number, string> = {
  1: "Uncompressed",
  5: "LZW",
  6: "Old JPEG",
  7: "JPEG",
  8: "Deflate",
  32773: "PackBits",
  32946: "Deflate",
  34887: "LERC",
  50000: "Zstandard",
  50001: "WebP",
};
async function headers(file: Blob) {
  const tiff = await open(file).catch(() => {
    throw new Error("Choose a valid TIFF or GeoTIFF file.");
  });
  // Eager array reads respect the TIFF byte order for external offset tables.
  tiff.parser.eager = true;
  let offset = tiff.firstIFDOffset;
  let budget = 2_000_000;
  const images: GeoTIFFImage[] = [];
  while (offset) {
    if (images.length >= 32)
      throw new Error(
        "Too many TIFF directories. Re-export without overviews.",
      );
    budget = await checkDirectory(file, tiff, offset, budget);
    const image = await tiff.getImage(images.length);
    images.push(image);
    offset = image.fileDirectory.nextIFDByteOffset;
  }
  const first = images[0];
  if (!first) throw new Error("No image found in this TIFF.");
  const d = first.fileDirectory;
  const width = first.getWidth(),
    height = first.getHeight(),
    bands = first.getSamplesPerPixel();
  if (![width, height, bands].every((n) => Number.isSafeInteger(n) && n > 0))
    throw new Error("Invalid TIFF dimensions or band count.");
  const masks = images.filter(
    (i) =>
      (i.fileDirectory.getValue("NewSubfileType") ?? 0) & 4 ||
      i.fileDirectory.getValue("PhotometricInterpretation") === 4,
  );
  const subImages = images.some((i) => i.fileDirectory.hasTag("SubIFDs"));
  const full = masks.filter(
    (i) => i.getWidth() === width && i.getHeight() === height,
  );
  const compression = d.getValue("Compression") ?? 1;
  const h: Header = {
    width,
    height,
    bands,
    predictor: (await d.loadValue("Predictor")) ?? 1,
    planar: first.planarConfiguration,
    subIFDs: subImages,
    bigTiff: tiff.bigTiff,
    bits: first.getBitsPerSample() || 1,
    sampleFormat: first.getSampleFormat(),
    photometric: d.getValue("PhotometricInterpretation") ?? -1,
    compression: compressions[compression] ?? `TIFF code ${compression}`,
    mask: masks.length > 0,
    warnings: [],
  };
  let issue: string | undefined;
  if (
    subImages ||
    (h.mask &&
      (full.length !== 1 ||
        full[0] === first ||
        full[0].getSamplesPerPixel() !== 1 ||
        full[0].getSampleFormat() !== 1 ||
        ![1, 8].includes(full[0].getBitsPerSample() || 1) ||
        full[0].fileDirectory.hasTag("GDAL_NODATA")))
  )
    issue =
      "Subimages or ambiguous TIFF masks cannot be applied safely. Export a single RGBA image with transparency.";
  if (
    images.some(
      (i, index) =>
        index > 0 &&
        !masks.includes(i) &&
        !((i.fileDirectory.getValue("NewSubfileType") ?? 0) & 1),
    )
  )
    issue =
      "Multiple full images found. Export a single GeoTIFF with its mask or alpha channel.";
  const raw = d.getValue("GDAL_NODATA");
  if (raw !== undefined) {
    const value = String(raw).replace(/\0+$/, "").trim();
    const number = Number(value);
    if (/^nan$/i.test(value) && h.sampleFormat === 3) h.noData = Number.NaN;
    else if (
      /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(value) &&
      Number.isFinite(number)
    ) {
      h.noData =
        h.sampleFormat === 3 && h.bits === 32 ? Math.fround(number) : number;
      const signed = h.sampleFormat === 2;
      const limit = 2 ** (h.bits - Number(signed));
      if (
        !Number.isFinite(h.noData) ||
        (h.sampleFormat !== 3 &&
          (!Number.isInteger(number) ||
            number < (signed ? -limit : 0) ||
            number >= limit))
      )
        issue =
          "NoData exceeds the band range. Export a TIFF with valid NoData.";
    } else
      issue =
        "NoData cannot be interpreted safely. Export a single numeric NoData value or an alpha channel.";
  }
  const metadata = await d.loadValue("GDAL_METADATA");
  if (typeof metadata === "string" && /\bNODATA_VALUES\b/i.test(metadata))
    issue =
      "This file lists NoData values by band, which this tool can’t read safely. Export the missing areas as a mask or alpha channel.";
  const extra = d.getValue("ExtraSamples");
  const colors = h.photometric === 2 ? 3 : 1;
  if (
    extra?.length === 1 &&
    (extra[0] === 1 || extra[0] === 2) &&
    bands === colors + 1 &&
    h.sampleFormat === 1
  ) {
    h.alpha = colors;
    h.premultiplied = extra[0] === 1;
  } else if (extra?.some((n) => n !== 0))
    issue =
      "Unknown or ambiguous extra samples. Re-export with unsigned RGB and one alpha band.";
  if (h.photometric === 3) {
    const palette = await d.loadValue("ColorMap");
    if (
      palette instanceof Uint16Array &&
      h.bits <= 16 &&
      palette.length === 3 * 2 ** h.bits &&
      h.sampleFormat === 1
    )
      h.palette = palette;
    else issue = "Invalid TIFF color map. Convert to RGB in your GIS.";
  }
  if (h.photometric < 0 || h.photometric > 3 || bands < colors)
    issue =
      "Unsupported color model. Re-export as grayscale, palette or RGB with optional alpha.";
  if (bands > colors && h.alpha === undefined)
    h.warnings.push(
      `Additional bands are not marked as alpha. The preview uses ${colors === 1 ? "the first band" : "the first three bands"}.`,
    );
  if (tiff.bigTiff) h.warnings.push("BigTIFF input. Exports use classic TIFF.");
  if (first.planarConfiguration !== 1 || h.predictor !== 1)
    h.warnings.push(
      "The image uses separate planes or prediction. Exports use interleaved samples without prediction.",
    );
  if (issue) h.warnings.push(issue);
  try {
    placement(first, h);
  } catch {
    h.warnings.push("Invalid georeferencing keys. Repair the CRS in a GIS.");
    h.epsg = undefined;
  }
  return { first, h, mask: full[0], issue };
}

export async function inspect(file: Blob): Promise<Header> {
  return (await headers(file)).h;
}

export async function decode(file: Blob): Promise<Raster> {
  const { first, h, mask, issue } = await headers(file);
  if (issue) throw new Error(issue);
  const pixels = h.width * h.height;
  if (
    pixels > 20_000_000 ||
    h.bands > 64 ||
    pixels * (h.bands * Math.ceil(h.bits / 8) + (mask ? 1 : 0)) >
      128 * 1024 * 1024
  )
    throw new Error(
      "Image exceeds 20 megapixels, 64 bands or 128 MiB decoded. Crop it or export a smaller copy first.",
    );
  const data = await readBlocks(file, first);
  if (!mask) return { ...h, data };
  const validity = await readBlocks(file, mask);
  if (!(validity instanceof Uint8Array))
    throw new Error("Use a 1-bit mask or RGBA GeoTIFF.");
  for (let i = 0; i < validity.length; i++) {
    if (
      validity[i] !== 0 &&
      validity[i] !== 255 &&
      !(validity[i] === 1 && mask.getBitsPerSample() !== 8)
    )
      throw new Error(
        "Partial mask values require an RGBA GeoTIFF. Export the mask as alpha.",
      );
    validity[i] = validity[i] ? 255 : 0;
  }
  return { ...h, data, validity };
}
