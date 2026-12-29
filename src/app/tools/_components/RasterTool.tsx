"use client";
import {
  ArrowDownTrayIcon,
  PhotoIcon,
  XMarkIcon,
} from "@heroicons/react/20/solid";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import type { Details, Job, Response } from "../_lib/raster/jobs";
import { targets } from "../_lib/raster/targets";
import type {
  Affine,
  Bounds,
  Options,
  Preview,
  Result,
} from "../_lib/raster/types";
import { formatSize } from "../_lib/workspace";
import { downloadBlob } from "./Actions";
import { FileInput } from "./FileInput";
import { useHistory } from "./History";
import { Preset, RasterInfo } from "./RasterInfo";

const RasterMap = dynamic(
  () => import("./RasterMap").then((m) => m.RasterMap),
  { ssr: false, loading: () => <p className="p-5">Loading preview…</p> },
);

const actions: Record<string, string> = {
  "geotiff-optimizer": "Optimize GeoTIFF",
  "geotiff-reprojector": "Reproject GeoTIFF",
  "geotiff-compressor": "Compress GeoTIFF",
  "geotiff-to-png": "Create image",
  "geotiff-cropper": "Crop GeoTIFF",
  "geotiff-merger": "Merge GeoTIFFs",
  "geotiff-to-kmz": "Create KMZ",
  "geotiff-to-geojson": "Create GeoJSON",
};
const limit = 128 * 1024 ** 2;
export default function RasterTool({ slug }: { slug: string }) {
  const plain = slug === "image-georeferencer",
    merge = slug === "geotiff-merger",
    cropper = slug === "geotiff-cropper",
    png = slug === "geotiff-to-png",
    optimizer = slug === "geotiff-optimizer",
    reproject = slug === "geotiff-reprojector";
  const [files, setFiles] = useState<File[]>([]);
  const [details, setDetails] = useState<Details[]>([]);
  const [options, setOptions] = useState<Options>({
    slug,
    nearest: false,
    reverse: false,
    background: "#ffffff",
    jpeg: false,
    sidecars: false,
    target: 3857,
  });
  const [preview, setPreview] = useState<Preview>();
  const [result, setResult] = useState<Result>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [pending, setPending] = useState<Job["task"]>();
  const [example, setExample] = useState(false);
  const [ready, setReady] = useState(false);
  const history = useHistory();
  const active = useRef<Worker | null>(null);
  const timer = useRef<number>(0);
  const stop = useCallback(() => {
    active.current?.terminate();
    active.current = null;
    window.clearTimeout(timer.current);
  }, []);
  useEffect(() => stop, [stop]);
  const update = useCallback(
    (changes: Partial<Options>) => {
      if (pending === "export") {
        stop();
        setPending(undefined);
      }
      setOptions((last) => ({ ...last, ...changes }));
      setResult(undefined);
      if (ready) setError("");
    },
    [stop, pending, ready],
  );
  const onPlacement = useCallback(
    (placement: Affine) => update({ placement }),
    [update],
  );
  const onCrop = useCallback((crop: Bounds) => update({ crop }), [update]);
  const size = files.reduce((n, f) => n + f.size, 0);
  const header = details[0]?.header;
  const filename = `${slug}.${result?.extension}`;
  function run(task: Job["task"], inputs = files, settings = options) {
    stop();
    setResult(undefined);
    setPending(undefined);
    setError("");
    if (task !== "export") {
      setPreview(undefined);
      setReady(false);
      setNotice("");
      setFiles(inputs);
      setDetails([]);
      setOptions({ ...settings, placement: undefined, crop: undefined });
      setExample(task === "example" || (inputs === files && example));
      if (task === "open") {
        if (!inputs.length) return;
        if (!merge && inputs.length > 1) {
          setError("Choose one file at a time.");
          return;
        }
        if (
          inputs.length > 16 ||
          inputs.reduce((sum, f) => sum + f.size, 0) > limit
        ) {
          setError(
            merge
              ? "Choose up to 16 files totalling at most 128 MB."
              : "Choose a file up to 128 MB.",
          );
          return;
        }
        if (merge && inputs.length < 2) {
          setError("Select two or more GeoTIFFs together.");
          return;
        }
      }
    }
    function fail(reason: string) {
      stop();
      setPending(undefined);
      setError(reason);
    }
    try {
      const worker = new Worker(
        new URL("../_lib/raster/worker.ts", import.meta.url),
        { type: "module" },
      );
      active.current = worker;
      setPending(task);
      timer.current = window.setTimeout(
        () => fail("Processing timed out. Try a smaller area."),
        120000,
      );
      worker.onerror = () => {
        if (worker === active.current)
          fail(
            "Raster processing stopped. Reload and try a smaller image in a recent browser.",
          );
      };
      worker.onmessage = ({ data }: MessageEvent<Response>) => {
        if (worker !== active.current) return;
        if ("details" in data) {
          setFiles(data.files);
          setDetails(data.details);
          return;
        }
        stop();
        setPending(undefined);
        if ("error" in data) setError(data.error);
        else if ("result" in data) {
          setResult(data.result);
          if (plain) downloadBlob(data.result.blob, "image-georeferencer.tif");
          history.save(data.result.blob, `${slug}.${data.result.extension}`, {
            example,
          });
        } else {
          setReady(true);
          setPreview(data.preview);
          setNotice(data.notice ?? "");
        }
      };
      worker.postMessage({
        files: inputs,
        task,
        options: settings,
      } satisfies Job);
    } catch {
      fail("This tool requires Web Workers. Try another browser.");
    }
  }
  const hasMap = preview && header;
  const recent = history.items.filter(({ file }) =>
    plain ? /\.(png|jpe?g)$/i.test(file.name) : /\.tiff?$/i.test(file.name),
  );
  return (
    <div
      className={
        hasMap
          ? "map-workspace grid items-start gap-4 lg:grid-cols-[21rem_minmax(0,1fr)] lg:grid-rows-[auto_auto_1fr]"
          : ""
      }
    >
      <div className="min-w-0 space-y-4 rounded-2xl border border-slate-200 bg-white p-4 text-sm leading-6 text-slate-700 shadow-xs sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-medium text-slate-900">
            {plain
              ? "Source image"
              : merge
                ? "Source rasters"
                : "Source raster"}
          </h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm text-base-content"
            onClick={() => run("example", [])}
          >
            <PhotoIcon className="size-4" />
            Use example
          </button>
        </div>
        <FileInput
          label={
            plain ? "PNG or JPEG" : merge ? "Two or more GeoTIFFs" : "GeoTIFF"
          }
          accept={plain ? ".jpg,.jpeg,.png" : ".tiff,.tif"}
          multiple={merge}
          removable={false}
          binaryLimit="128 MB"
          small={false}
          source={files[0] ?? ""}
          recent={merge ? [] : recent}
          change={(list) =>
            run(
              "open",
              list.filter((f): f is File => f instanceof File),
            )
          }
          remove={() => run("open", [])}
        />
        {merge && files.length > 1 && (
          <>
            <ol className="list-inside list-decimal">
              {files.map((file, i) => (
                <li className="wrap-anywhere" key={file.name + i}>
                  {file.name}
                </li>
              ))}
            </ol>
            <label className="block">
              Overlap priority
              <select
                className="select w-full"
                value={options.reverse ? "last" : "first"}
                onChange={(e) =>
                  run("open", files, {
                    ...options,
                    reverse: e.target.value === "last",
                  })
                }
              >
                <option value="first">First file on top</option>
                <option value="last">Last file on top</option>
              </select>
            </label>
          </>
        )}
        {!files.length && !pending && (
          <p className="text-slate-500">
            {slug === "geotiff-metadata-viewer" || slug === "geotiff-to-geojson"
              ? "Reads headers only."
              : "Up to 20 million pixels total. "}
            {plain
              ? " Manual alignment is approximate."
              : " The tool reads the location from the file."}{" "}
            Files stay in your browser.
          </p>
        )}
        {plain && header && (
          <p>
            The opacity slider only affects the preview. Your download keeps the
            image’s original transparency and leaves out the basemap.
          </p>
        )}
        {(plain || optimizer) && (
          <Preset header={optimizer ? header : undefined} size={size} />
        )}
        {reproject && (
          <>
            <label className="block">
              Target CRS
              <select
                className="select w-full"
                value={options.target}
                onChange={(e) => update({ target: Number(e.target.value) })}
              >
                {targets.map((t) => (
                  <option value={t.value} key={t.value}>
                    {t.label} · EPSG:{t.value}
                  </option>
                ))}
              </select>
            </label>
            <label className="block">
              Sampling
              <select
                className="select w-full"
                value={options.nearest ? "nearest" : "bilinear"}
                onChange={(e) =>
                  update({ nearest: e.target.value === "nearest" })
                }
              >
                <option value="bilinear">Bilinear · imagery</option>
                <option value="nearest">Nearest neighbor · categories</option>
              </select>
            </label>
            <p>
              British National Grid coordinates are approximate because the
              OSTN15 correction grid is unavailable. For Irish Transverse
              Mercator, this tool treats ETRS89 and WGS 84 as equivalent. Use a
              GIS with local corrections for survey work.
            </p>
          </>
        )}
        {png && (
          <>
            <label className="block">
              Image format
              <select
                className="select w-full"
                value={options.jpeg ? "jpeg" : "png"}
                onChange={(e) => update({ jpeg: e.target.value === "jpeg" })}
              >
                <option value="png">PNG · keep transparency</option>
                <option value="jpeg">JPEG · solid background</option>
              </select>
            </label>
            {options.jpeg && (
              <label className="flex items-center gap-3">
                Background
                <input
                  type="color"
                  value={options.background}
                  onChange={(e) => update({ background: e.target.value })}
                />
              </label>
            )}
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                className="checkbox checkbox-sm"
                checked={options.sidecars}
                onChange={(e) => update({ sidecars: e.target.checked })}
              />
              Include world &amp; projection files (ZIP)
            </label>
            <p>
              To open the image in the right place on a map, include both files.
            </p>
          </>
        )}
        {slug === "geotiff-compressor" && (
          <p>
            Lossless Deflate keeps the pixel values. To meet a size limit, try
            the{" "}
            <Link
              className="text-emerald-800 underline"
              href="/tools/geotiff-optimizer"
            >
              GeoTIFF optimizer
            </Link>
            .
          </p>
        )}
        {notice && <p className="text-amber-900">{notice}</p>}
        {error && !(plain && preview) && (
          <p
            role="alert"
            className="wrap-anywhere rounded-lg bg-rose-50 p-3 text-rose-900"
          >
            {error}
          </p>
        )}
        {pending && (
          <div role="status" className="flex items-center gap-2">
            <span className="loading loading-spinner size-4" />{" "}
            {pending === "export" ? "Preparing download…" : "Reading file…"}
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={() => run("open", [])}
            >
              <XMarkIcon className="size-4" />
              Cancel
            </button>
          </div>
        )}
        {ready && actions[slug] && !pending && !result && (
          <button
            type="button"
            className="btn btn-primary w-full"
            onClick={() => run("export")}
            disabled={cropper && !options.crop}
          >
            {actions[slug]}
          </button>
        )}
        {!plain && result && (
          <div
            role="status"
            className="space-y-2 rounded-xl bg-emerald-50 p-3 text-emerald-950"
          >
            <h3 className="font-semibold">Ready to download</h3>
            <p>
              {result.width && `${result.width} × ${result.height} px · `}
              {result.blob.size.toLocaleString("en-US")} bytes
            </p>
            <p>
              {formatSize(size)} → {formatSize(result.blob.size)}
            </p>
            {result.warnings.map((w) => (
              <p key={w}>{w}</p>
            ))}
            <button
              type="button"
              className="btn btn-primary w-full"
              onClick={() => downloadBlob(result.blob, filename)}
            >
              <ArrowDownTrayIcon className="size-4" />
              Download {result.extension.toUpperCase()}
            </button>
          </div>
        )}
      </div>
      {details.length > 0 && (
        <div
          className={
            hasMap
              ? "min-w-0 space-y-3 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-700 lg:col-start-1"
              : "mt-4 space-y-3 rounded-2xl border border-slate-200 bg-white p-5 text-sm text-slate-700"
          }
        >
          {details.map((detail, i) => (
            <div key={files[i].name + i}>
              <h3 className="wrap-anywhere font-semibold">
                {merge ? files[i].name : "Source details"}
              </h3>
              <RasterInfo details={detail} plain={plain} />
            </div>
          ))}
        </div>
      )}
      {preview && header && (
        <div className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs max-lg:row-start-2 lg:col-start-2 lg:row-span-3 lg:row-start-1">
          <RasterMap
            save={
              plain && (
                <div className="grow space-y-1 sm:grow-0">
                  <button
                    type="button"
                    className="btn btn-primary w-full"
                    disabled={!!pending || !options.placement}
                    onClick={() =>
                      result
                        ? downloadBlob(result.blob, filename)
                        : run("export")
                    }
                  >
                    <ArrowDownTrayIcon className="size-5" />
                    {pending ? "Preparing GeoTIFF…" : "Download GeoTIFF"}
                  </button>
                  {error && (
                    <p role="alert" className="text-error">
                      {error}
                    </p>
                  )}
                  {result && (
                    <p role="status">
                      {result.width} × {result.height} px ·{" "}
                      {formatSize(result.blob.size)} {result.warnings.join(" ")}
                    </p>
                  )}
                </div>
              )
            }
            preview={preview}
            width={header.width}
            height={header.height}
            slug={slug}
            onCrop={onCrop}
            onPlacement={onPlacement}
          />
        </div>
      )}
    </div>
  );
}
