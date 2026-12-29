import { strToU8, zipSync, zlibSync } from "fflate";
import { definition, grid, transform } from "./grid.ts";
import type { Options, Raster, Result } from "./types.ts";

// ESRI-style WKT1 for projection sidecars. The world file stores the center of the upper-left pixel.
function projection(epsg: number) {
  definition(epsg);
  const geographic = (name: string, datum: string, spheroid: string) =>
    `GEOGCS["${name}",DATUM["${datum}",SPHEROID[${spheroid}]],PRIMEM["Greenwich",0],UNIT["Degree",0.0174532925199433]]`;
  const wgs = geographic(
    "GCS_WGS_1984",
    "D_WGS_1984",
    '"WGS_1984",6378137,298.257223563',
  );
  if (epsg === 4326) return wgs;
  const projected = (
    name: string,
    base: string,
    method: string,
    params: Record<string, number>,
  ) =>
    `PROJCS["${name}",${base},PROJECTION["${method}"],${Object.entries(params)
      .map(([key, value]) => `PARAMETER["${key}",${value}]`)
      .join(",")},UNIT["Meter",1],AUTHORITY["EPSG","${epsg}"]]`;
  if (epsg === 3857)
    return projected(
      "WGS_1984_Web_Mercator_Auxiliary_Sphere",
      wgs,
      "Mercator_Auxiliary_Sphere",
      {
        False_Easting: 0,
        False_Northing: 0,
        Central_Meridian: 0,
        Standard_Parallel_1: 0,
        Auxiliary_Sphere_Type: 0,
      },
    );
  const transverse = (
    name: string,
    base: string,
    easting: number,
    northing: number,
    meridian: number,
    scale: number,
    latitude: number,
  ) =>
    projected(name, base, "Transverse_Mercator", {
      False_Easting: easting,
      False_Northing: northing,
      Central_Meridian: meridian,
      Scale_Factor: scale,
      Latitude_Of_Origin: latitude,
    });
  if (epsg === 27700)
    return transverse(
      "British_National_Grid",
      geographic(
        "GCS_OSGB_1936",
        "D_OSGB_1936",
        '"Airy_1830",6377563.396,299.3249646',
      ),
      400000,
      -100000,
      -2,
      0.9996012717,
      49,
    );
  if (epsg === 2157)
    return transverse(
      "IRENET95_Irish_Transverse_Mercator",
      geographic(
        "GCS_IRENET95",
        "D_IRENET95",
        '"GRS_1980",6378137,298.257222101',
      ),
      600000,
      750000,
      -8,
      0.99982,
      53.5,
    );
  const south = epsg >= 32701,
    zone = epsg % 100;
  return transverse(
    `WGS_1984_UTM_Zone_${zone}${south ? "S" : "N"}`,
    wgs,
    500000,
    south ? 10000000 : 0,
    zone * 6 - 183,
    0.9996,
    0,
  );
}

// Write straight RGBA directly. A canvas round trip drops precision at low alpha.
const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let i = 0; i < 8; i++)
    value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0);
  return value;
});
function pngChunk(name: string, content: Uint8Array) {
  const bytes = new Uint8Array(content.length + 12);
  const view = new DataView(bytes.buffer);
  view.setUint32(0, content.length);
  bytes.set(strToU8(name), 4);
  bytes.set(content, 8);
  let crc = -1;
  for (let i = 4; i < bytes.length - 4; i++)
    crc = (crc >>> 8) ^ crcTable[(crc ^ bytes[i]) & 255];
  view.setUint32(bytes.length - 4, ~crc);
  return bytes;
}
function png({ width, height, data }: Raster) {
  const header = new Uint8Array(13),
    view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header.set([8, 6], 8);
  const stride = width * 4;
  const rows = new Uint8Array(height * (stride + 1));
  for (let y = 0; y < height; y++)
    rows.set(data.subarray(stride * y, stride * (y + 1)), y * (stride + 1) + 1);
  return new Blob(
    [
      new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
      pngChunk("IHDR", header),
      pngChunk("IDAT", zlibSync(rows)),
      pngChunk("IEND", new Uint8Array()),
    ],
    { type: "image/png" },
  );
}

async function jpeg({ width, height, data }: Raster, background: string) {
  if (!/^#[a-f0-9]{6}$/i.test(background))
    throw new Error("Select a valid JPEG background color.");
  const message =
    "JPEG encoding is unavailable for this size or browser. Export a PNG or crop the image first.";
  if (!globalThis.OffscreenCanvas || Math.max(width, height) > 32767)
    throw new Error(message);
  const canvas = new OffscreenCanvas(width, height);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error(message);
  ctx.putImageData(
    new ImageData(new Uint8ClampedArray(data), width, height),
    0,
    0,
  );
  ctx.globalCompositeOperation = "destination-over";
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  const blob = await canvas.convertToBlob({
    type: "image/jpeg",
    quality: 0.95,
  });
  if (blob.type !== "image/jpeg") throw new Error(message);
  return blob;
}

export async function imageFile(
  raster: Raster,
  options: Options,
): Promise<Result> {
  const { width, height } = raster;
  const ext = options.jpeg ? "jpg" : "png";
  const blob = options.jpeg
    ? await jpeg(raster, options.background)
    : png(raster);
  if (!options.sidecars)
    return { blob, extension: ext, width, height, warnings: [] };
  const { epsg, affine } = grid(raster);
  const [a, b, , d, e] = affine;
  const world = `${[a, d, b, e, ...transform(affine, 0.5, 0.5)].join("\n")}\n`;
  const zip = zipSync(
    {
      [`image.${ext}`]: new Uint8Array(await blob.arrayBuffer()),
      [options.jpeg ? "image.jgw" : "image.pgw"]: strToU8(world),
      "image.prj": strToU8(projection(epsg)),
    },
    { level: 0 },
  );
  return {
    blob: new Blob([zip], { type: "application/zip" }),
    extension: "zip",
    width,
    height,
    warnings: [],
  };
}

export async function kmz(raster: Raster): Promise<Result> {
  const {
    width,
    height,
    affine: [a, , west, , e, north],
  } = grid(raster);
  const east = west + a * width,
    south = north + e * height;
  const kml = `<?xml version="1.0" encoding="UTF-8"?>
<kml xmlns="http://www.opengis.net/kml/2.2">
<GroundOverlay><name>GeoTIFF overlay</name><Icon><href>overlay.png</href></Icon>
<LatLonBox><north>${north}</north><south>${south}</south><east>${east}</east><west>${west}</west></LatLonBox>
</GroundOverlay></kml>`;
  const zip = zipSync(
    {
      "doc.kml": strToU8(kml),
      "overlay.png": new Uint8Array(await png(raster).arrayBuffer()),
    },
    { level: 0 },
  );
  return {
    blob: new Blob([zip], { type: "application/vnd.google-earth.kmz" }),
    extension: "kmz",
    width,
    height,
    warnings: [],
  };
}
