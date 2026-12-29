import type { Details } from "../_lib/raster/jobs";
import { targets } from "../_lib/raster/targets";
import type { Header } from "../_lib/raster/types";

function number(n: number) {
  return String(Number(n.toPrecision(10)));
}
function nativeBounds(h: Header) {
  if (!h.affine) return;
  const [a, b, c, d, e, f] = h.affine;
  const x = [
    c,
    c + a * h.width,
    c + b * h.height,
    c + a * h.width + b * h.height,
  ];
  const y = [
    f,
    f + d * h.width,
    f + e * h.height,
    f + d * h.width + e * h.height,
  ];
  return [Math.min(...x), Math.min(...y), Math.max(...x), Math.max(...y)]
    .map(number)
    .join(", ");
}
export function RasterInfo({
  details: { header: h, bounds, problem },
  plain,
}: {
  details: Details;
  plain: boolean;
}) {
  const { affine, epsg } = h;
  const label = targets.find((t) => t.value === epsg)?.label;
  const rows: Record<string, string | undefined> = {
    Dimensions: `${h.width} × ${h.height} px`,
    ...(!plain && {
      CRS: epsg
        ? [label, `EPSG:${epsg}`].filter(Boolean).join(" · ")
        : "Missing or ambiguous",
      "WGS 84 bounds": bounds?.map((n) => `${number(n)}°`).join(", "),
      "Source bounds": nativeBounds(h),
      "Pixel size": affine
        ? [Math.hypot(affine[0], affine[3]), Math.hypot(affine[1], affine[4])]
            .map(number)
            .join(" × ") +
          " " +
          (h.units ?? "CRS units")
        : "Unknown",
      Bands:
        String(h.bands) + (h.alpha !== undefined ? " including alpha" : ""),
      Samples:
        h.bits +
        "-bit " +
        (["", "unsigned integer", "signed integer", "floating point"][
          h.sampleFormat
        ] ?? "unknown"),
      Compression: h.compression,
      "Internal mask": h.mask ? "Yes" : "No",
      NoData: h.noData === undefined ? "None" : String(h.noData),
    }),
  };
  return (
    <div className="space-y-2">
      <dl className="divide-y divide-slate-100 text-sm">
        {Object.entries(rows).map(
          ([key, value]) =>
            value && (
              <div key={key} className="flex justify-between gap-3 py-1.5">
                <dt className="shrink-0 text-slate-500">{key}</dt>
                <dd className="wrap-anywhere text-right font-medium tabular-nums">
                  {value}
                </dd>
              </div>
            ),
        )}
      </dl>
      {affine && (
        <p className="text-xs text-slate-500">
          The four values give the west, south, east and north edges, in that
          order.
        </p>
      )}
      {epsg === 27700 && (
        <p className="text-amber-900">
          Geographic positions are approximate without the OSTN15 grid.
        </p>
      )}
      {epsg === 2157 && (
        <p className="text-amber-900">
          Geographic positions assume ETRS89 and WGS 84 coincide.
        </p>
      )}
      {[problem, ...h.warnings].map(
        (w) =>
          w && (
            <p key={w} className="text-amber-900">
              {w}
            </p>
          ),
      )}
    </div>
  );
}

export function Preset({ header: h, size }: { header?: Header; size: number }) {
  const issues = [];
  if (h) {
    if (h.bits !== 8 || h.sampleFormat !== 1)
      issues.push(
        "The optimizer converts your data to 8-bit colors. Keep the original if you need the measurements.",
      );
    if (h.epsg && h.epsg !== 3857)
      issues.push("The coordinates will change to Web Mercator.");
    if (
      h.affine &&
      (h.affine[1] || h.affine[3] || h.affine[0] <= 0 || h.affine[4] >= 0)
    )
      issues.push("The optimizer will turn the image so north is at the top.");
    if (h.mask || h.noData !== undefined || h.premultiplied)
      issues.push("An alpha channel will store transparency for each pixel.");
    if (
      !(
        (h.photometric === 1 && h.bands === 1) ||
        (h.photometric === 2 &&
          (h.bands === 3 || (h.bands === 4 && h.alpha === 3)))
      )
    )
      issues.push(
        "The visible bands will become a color image with transparency.",
      );
    if (
      h.bigTiff ||
      h.subIFDs ||
      h.planar === 2 ||
      (h.predictor && h.predictor !== 1) ||
      !["Uncompressed", "Deflate"].includes(h.compression)
    )
      issues.push(
        "The optimizer will save a standard TIFF with the color values for each pixel stored together.",
      );
    if (
      h.width * h.height > 4194304 ||
      Math.max(h.width, h.height) > 4096 ||
      size > 10000000
    )
      issues.push(
        "This file exceeds Mapperoni’s upload limits. The optimizer may need to reduce the resolution.",
      );
  }
  return (
    <div className="space-y-2 rounded-xl bg-emerald-50 p-4 text-sm leading-5 text-emerald-950">
      <h3 className="font-semibold">Mapperoni compatible</h3>
      {issues.length > 0 && (
        <ul className="list-disc space-y-1 pl-4 text-amber-900">
          {issues.map((i) => (
            <li key={i}>{i}</li>
          ))}
        </ul>
      )}
      <p>
        Your download is a north-up GeoTIFF in Web Mercator with 8-bit color and
        Deflate compression. We may lower the resolution to keep it within
        Mapperoni’s upload limits (10 MB, 4,096 pixels per side and 4,194,304
        pixels total).
      </p>
      <p>
        Mapperoni displays a preview up to 1,024 pixels on its longest side.
      </p>
    </div>
  );
}
