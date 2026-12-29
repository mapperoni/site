"use client";

import {
  ArrowDownIcon,
  ArrowPathIcon,
  ArrowRightIcon,
  DocumentCheckIcon,
  MapIcon,
  PlusIcon,
} from "@heroicons/react/20/solid";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

import { nextTools } from "../_lib/handoff";
import type { SavedResult } from "../_lib/history";
import {
  type FileSlug,
  formatSize,
  inputDetails,
  type Job,
  maxBytes,
  type Options,
  type Response,
  type Result,
  type Source,
  sourceSize,
} from "../_lib/workspace";
import { CopyButton, DownloadButton } from "./Actions";
import { FileInput } from "./FileInput";
import { FileOptions } from "./FileOptions";
import { HistoryAction, useHistory } from "./History";
import { ContinueWith, useIncomingFile } from "./Transfer";

const GeoPreview = dynamic(() => import("./GeoPreview"), {
  ssr: false,
  loading: () => (
    <p
      className="map-surface grid place-items-center text-sm text-slate-600"
      role="status"
    >
      Preparing the map and table…
    </p>
  ),
});

const panel = "min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6";
const heading = "font-display text-lg font-medium text-slate-900";
const previewLimit = 6000;
const inspectionNeeded = new Set([
  "geojson-property-editor",
  "csv-to-geojson",
  "csv-to-kml",
  "bulk-coordinate-converter",
  "join-csv-files",
]);

function outputName(first: Source, slug: FileSlug, result: Result) {
  const basename =
    first instanceof File ? first.name.replace(/\.[^.]*$/, "") : "";
  return `${basename ? `${basename}-${slug.replace(/^geojson-/, "")}` : slug}.${result.extension}`;
}

type DisplayResult = Result & { saved: SavedResult };

function ResultPanel({
  result,
  slug,
  showMap,
  toggleMap,
}: {
  result: DisplayResult;
  slug: FileSlug;
  showMap: boolean;
  toggleMap: () => void;
}) {
  const { size, name: filename } = result.saved.file;
  return (
    <div className="mt-3 space-y-4">
      <dl className="flex flex-wrap gap-x-6 gap-y-3 rounded-xl bg-emerald-50 p-4">
        {result.stats.map(([key, value]) => (
          <div key={key} className="min-w-0">
            <dt className="text-xs font-medium text-emerald-800">{key}</dt>
            <dd className="mt-1 break-words font-display text-base leading-6 text-emerald-950 tabular-nums">
              {typeof value === "number"
                ? value.toLocaleString("en-US", { maximumFractionDigits: 10 })
                : value}
            </dd>
          </div>
        ))}
      </dl>
      {result.warnings.map((note) => (
        <p
          key={note}
          role="status"
          className="rounded-lg bg-amber-50 p-3 text-sm text-amber-950"
        >
          {note}
        </p>
      ))}
      {result.bounds && !showMap && (
        <div className="flex flex-wrap items-center justify-between gap-2">
          <code className="break-all text-sm">{result.bounds}</code>
          <CopyButton text={result.bounds} label="Copy bounds" />
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <DownloadButton
          text={result.archive ?? result.text}
          filename={filename}
          label={`Download .${result.extension}`}
        />
        <CopyButton
          text={result.text}
          label={result.archive ? "Copy details" : "Copy"}
        />
        {result.extension === "geojson" && (
          <button
            type="button"
            className="btn btn-outline order-first text-emerald-800"
            aria-expanded={showMap}
            onClick={toggleMap}
          >
            <MapIcon className="size-4" />
            {showMap ? "Return to map" : "View map"}
          </button>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
        <span>
          {result.text.length > previewLimit
            ? "Preview · First 6,000 characters"
            : result.archive
              ? "Archive contents"
              : "Preview"}
        </span>
        <span>{formatSize(size)}</span>
      </div>
      <section
        aria-label="Output preview"
        // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard users need to scroll the preview in both directions.
        tabIndex={0}
        className="max-h-56 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs leading-5 text-slate-700 focus-visible:outline-2 focus-visible:outline-emerald-700"
      >
        <pre className="font-mono">
          <code>{result.text.slice(0, previewLimit)}</code>
        </pre>
      </section>
      {result.extension === "csv" && (
        <p className="text-xs leading-5 text-slate-500">
          We add an apostrophe before text that a spreadsheet might mistake for
          a formula. Negative coordinates stay negative.
        </p>
      )}
      <ContinueWith result={result} slug={slug} saved={result.saved} />
    </div>
  );
}

export default function FileTool({
  slug,
  action,
}: {
  slug: FileSlug;
  action: string;
}) {
  const details = inputDetails(slug);
  const empty = details.map(() => "");
  const [sources, setSources] = useState<Source[]>(empty);
  const [columns, setColumns] = useState<string[][]>([]);
  const [options, setOptions] = useState<Options>({});
  const history = useHistory();
  const [result, setResult] = useState<DisplayResult>();
  const [error, setError] = useState("");
  const [pending, setPending] = useState<Job["task"]>();
  const [showMap, setShowMap] = useState(false);
  const [revision, setRevision] = useState(0);
  const active = useRef<Worker | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const output = useRef<HTMLElement>(null);
  const preview = useRef<HTMLElement>(null);
  const form = useRef<HTMLDivElement>(null);
  const merge = slug === "merge-geojson";
  const recent = history.items.filter((entry) =>
    nextTools(entry).some((step) => step.slug === slug),
  );
  const busy = pending === "example" || pending === "convert";
  const hasInput = sources.some((source) => source !== "");
  const complete = sources.every(
    (source) => typeof source !== "string" || source.trim().length > 0,
  );

  useEffect(
    () => () => {
      window.clearTimeout(timer.current);
      active.current?.terminate();
    },
    [],
  );

  function stop() {
    window.clearTimeout(timer.current);
    active.current?.terminate();
    active.current = null;
    setPending(undefined);
  }

  function invalidate() {
    stop();
    setResult(undefined);
    setError("");
    setShowMap(false);
  }

  function start(task: Job["task"], inputs: Source[], recovered?: SavedResult) {
    invalidate();
    setPending(task);
    function fail(message: string) {
      stop();
      setError(message);
    }
    const run = () => {
      try {
        const worker = new Worker(
          new URL("../_lib/worker.ts", import.meta.url),
          { type: "module" },
        );
        active.current = worker;
        timer.current = window.setTimeout(
          () =>
            fail(
              "This file took too long to process. Try a smaller file or simplify the geometry first.",
            ),
          30_000,
        );
        worker.onerror = () => {
          if (worker !== active.current) return;
          fail(
            "The browser could not run this tool. Reload the page and try again.",
          );
        };
        worker.onmessage = (event: MessageEvent<Response>) => {
          if (worker !== active.current) return;
          const data = event.data;
          stop();
          if ("error" in data) {
            if (task !== "inspect" || inputs.some((s) => s instanceof File))
              setError(data.error);
            return;
          }
          if (data.inspection) {
            setColumns(data.inspection.columns);
            setOptions(data.inspection.options);
          }
          if ("result" in data) {
            if (data.example) {
              setSources(data.example);
              setRevision((v) => v + 1);
            }
            const existing =
              inputs.length === 1 &&
              (slug === "geojson-viewer" || data.result.unchanged)
                ? history.items.find(
                    ({ file }) =>
                      file === inputs[0] &&
                      file.name.endsWith(`.${data.result.extension}`),
                  )
                : undefined;
            const saved =
              recovered ??
              existing ??
              history.save(
                data.result.archive ?? data.result.text,
                outputName((data.example ?? inputs)[0], slug, data.result),
                { example: !!data.example, polygons: data.result.polygons },
              );
            setResult({ ...data.result, saved });
            const visual =
              slug === "geojson-viewer" ||
              slug === "kml-viewer" ||
              slug === "geojson-bounding-box";
            setShowMap(visual);
            window.requestAnimationFrame(() => {
              if (visual) {
                focusPanel(preview.current);
                return;
              }
              const target = output.current;
              if (
                target &&
                target.getBoundingClientRect().top > window.innerHeight * 0.62
              )
                target.scrollIntoView({ block: "start" });
            });
          }
        };
        worker.postMessage({
          task,
          slug,
          sources: inputs,
          options,
        } satisfies Job);
      } catch {
        fail(
          "Your browser couldn’t start the converter. Try updating it or opening this page in another browser.",
        );
      }
    };
    // Wait for a pause in typing before inspecting new column names.
    if (task === "inspect") timer.current = window.setTimeout(run, 250);
    else run();
  }

  function update(next: Source[], clear = false) {
    invalidate();
    if (
      next.length > 30 ||
      next.reduce<number>((total, s) => total + sourceSize(s), 0) > maxBytes
    ) {
      setError("Choose at most 30 files and up to 12 MB of data in total.");
      return;
    }
    // Only column choices depend on the input. Keep units, precision and
    // tolerances when the user picks a file or edits a pasted value.
    if (clear || inspectionNeeded.has(slug)) {
      setColumns([]);
      setOptions({});
      setRevision((v) => v + 1);
    }
    setSources(next);
    if (slug === "kml-viewer" && next[0] instanceof File)
      start("convert", next);
    if (inspectionNeeded.has(slug) && next.every((s) => s !== ""))
      start("inspect", next);
  }

  function replace(index: number, values: Source[]) {
    if (!merge && values.length > 1) {
      invalidate();
      setError("Choose a single file for this input.");
      return;
    }
    const next = sources.slice();
    if (merge && values.length > 1) {
      next.splice(index, 1, ...values);
      update(next.filter(Boolean));
      return;
    }
    next[index] = values[0];
    update(next);
  }

  useIncomingFile(slug, (file, saved) => {
    // Let two-file tools accept a second history selection without clearing the first.
    const free = sources.indexOf("");
    if (sources.length > 1 && hasInput && free >= 0) replace(free, [file]);
    else if (slug === "count-points-in-polygons" && saved?.polygons)
      update(["", file], true);
    else update([file, ...empty.slice(1)], true);
    if (slug === "geojson-viewer") start("convert", [file], saved);
    else if (slug !== "kml-viewer")
      window.requestAnimationFrame(() => focusPanel(form.current));
  });

  function focusPanel(target: HTMLElement | null) {
    target?.focus({ preventScroll: true });
    target?.scrollIntoView({ block: "start" });
  }

  function toggleMap() {
    setShowMap(true);
    window.requestAnimationFrame(() => focusPanel(preview.current));
  }

  return (
    <>
      {result && showMap && (
        <section
          ref={preview}
          tabIndex={-1}
          aria-label="Map result"
          className="map-workspace mb-6 min-w-0 scroll-mt-3 outline-none"
        >
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1">
            <div className="flex flex-wrap items-center justify-between gap-2 max-sm:w-full sm:gap-4">
              <h2 className={heading}>
                {result.bounds ? "Bounding box" : "Map preview"}
              </h2>
              {result.bounds && (
                <CopyButton text={result.bounds} label="Copy bounds" />
              )}
            </div>
            <div className="map-actions flex flex-wrap items-center gap-2 max-sm:w-full max-sm:justify-between">
              <button
                type="button"
                className="btn btn-ghost text-emerald-800"
                onClick={() => {
                  setShowMap(false);
                  window.requestAnimationFrame(() => focusPanel(form.current));
                }}
              >
                <ArrowDownIcon className="size-4" /> Back to data
              </button>
              <DownloadButton
                text={result.text}
                filename={result.saved.file.name}
                label="Download GeoJSON"
              />
            </div>
          </div>
          {result.bounds && (
            <dl className="mb-3 grid grid-cols-2 items-center gap-x-4 gap-y-1 px-1 text-xs text-slate-700 min-[520px]:flex min-[520px]:flex-wrap sm:text-sm">
              {result.stats.map(([name, value]) => (
                <div
                  className="flex min-w-0 gap-1 tabular-nums last:col-span-2"
                  key={name}
                >
                  <dt className="shrink-0 font-medium">{name}</dt>
                  <dd className="wrap-anywhere">{value}</dd>
                </div>
              ))}
            </dl>
          )}
          <GeoPreview text={result.text} originals={result.originals} />
        </section>
      )}
      <div
        ref={form}
        tabIndex={-1}
        className="grid scroll-mt-4 items-start gap-5 text-sm leading-6 text-slate-600 outline-none md:grid-cols-2"
      >
        <section className={panel}>
          <div className="mb-4 flex items-center justify-between gap-2">
            <h2 className={heading}>
              {details.length === 1 ? details[0].label : "Input files"}
            </h2>
            {!hasInput && slug !== "kml-viewer" && (
              <button
                type="button"
                className="btn btn-ghost btn-sm text-emerald-800"
                disabled={busy}
                onClick={() => start("example", [])}
              >
                Use example
              </button>
            )}
          </div>
          <div className="space-y-4">
            {sources.map((source, i) => {
              const { label, accept } = details[i] ?? details[0];
              return (
                <FileInput
                  key={i}
                  label={merge ? `GeoJSON ${i + 1}` : label}
                  accept={accept}
                  small={sources.length > 1}
                  multiple={merge}
                  removable={merge && sources.length > 2}
                  source={source}
                  recent={recent}
                  change={(values) => replace(i, values)}
                  remove={() =>
                    merge && sources.length > 2
                      ? update(sources.filter((_, j) => j !== i))
                      : replace(i, [""])
                  }
                />
              );
            })}
            {sources.length > 1 && (
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                Up to 12 MB total
                {hasInput && !merge && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm text-emerald-800"
                    onClick={() => update([sources[1], sources[0]], true)}
                  >
                    Swap files
                  </button>
                )}
                {merge && sources.length < 30 && (
                  <button
                    type="button"
                    className="btn btn-ghost btn-sm text-emerald-800"
                    onClick={() => update([...sources, ""])}
                  >
                    <PlusIcon className="size-4" />
                    Add another
                  </button>
                )}
              </div>
            )}
            <FileOptions
              key={revision}
              slug={slug}
              columns={columns}
              options={options}
              onChange={(settings) => {
                invalidate();
                setOptions({ ...options, ...settings });
              }}
            />
            {error && (
              <p
                role="alert"
                className="break-words rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-800"
              >
                {error}
              </p>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                className="btn btn-primary"
                disabled={!complete || !!pending}
                onClick={() => start("convert", sources)}
              >
                {pending ? (
                  <ArrowPathIcon className="size-4 animate-spin motion-reduce:animate-none" />
                ) : null}
                {pending === "inspect" ? "Reading fields…" : action}
                {!pending && <ArrowRightIcon className="size-4" />}
              </button>
              {(hasInput || error) && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={() => update(empty, true)}
                >
                  Clear
                </button>
              )}
              {busy && (
                <button
                  type="button"
                  className="btn btn-ghost"
                  onClick={invalidate}
                >
                  Cancel
                </button>
              )}
            </div>
          </div>
        </section>
        <section
          className={`${panel} scroll-mt-28`}
          ref={output}
          aria-busy={busy}
        >
          <div className="flex flex-wrap items-center justify-between gap-1">
            <h2 className={heading} aria-live="polite">
              {busy
                ? "Processing…"
                : result
                  ? "Result ready"
                  : slug === "kml-viewer"
                    ? "Map preview"
                    : "Result"}
            </h2>
            {result && (
              <HistoryAction
                item={result.saved}
                save={() => history.restore(result.saved)}
              />
            )}
          </div>
          {result ? (
            <ResultPanel
              result={result}
              slug={slug}
              showMap={showMap}
              toggleMap={toggleMap}
            />
          ) : slug === "kml-viewer" && !busy && !hasInput ? (
            <div className="mt-4 text-center">
              <svg
                aria-hidden="true"
                viewBox="0 0 320 164"
                className="w-full rounded-xl border border-slate-200 bg-slate-50"
              >
                <path
                  d="M0 41H320 M0 82H320 M0 123H320 M80 0V164 M160 0V164 M240 0V164"
                  stroke="#e2e8f0"
                />
                <path
                  d="M94 19L234 44L194 144H74Z"
                  fill="#b4e6d6"
                  stroke="#047857"
                  strokeWidth="1.5"
                />
                <path
                  d="M49 139L75 122L101 105L127 92L148 84L175 85L199 91L229 98"
                  stroke="#0369a1"
                  strokeWidth="3"
                  fill="none"
                  strokeLinecap="round"
                />
                <circle
                  cx="169"
                  cy="98"
                  r="5"
                  fill="#dc4d24"
                  stroke="white"
                  strokeWidth="2"
                />
                <g fontSize="11" fontWeight="500">
                  <text x="124" y="59" fill="#064e3b">
                    Meadow
                  </text>
                  <text x="25" y="109" fill="#075985">
                    Footpath
                  </text>
                  <text x="175" y="115" fill="#334155">
                    Picnic table
                  </text>
                </g>
              </svg>
              <p className="mt-4 mb-3">
                Try a sample KML with a point, path and polygon.
              </p>
              <button
                type="button"
                className="btn btn-outline text-emerald-800"
                onClick={() => start("example", [])}
              >
                <MapIcon className="size-4" /> Use example
              </button>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center gap-2 py-8 text-center md:min-h-72">
              <DocumentCheckIcon className="size-9 text-slate-300" />
              <p className="font-medium text-slate-700">
                {busy ? "Working in this tab…" : "Your result will appear here"}
              </p>
              <p className="max-w-xs text-sm leading-6">
                Your files stay on your device. You can copy or download the
                output.
              </p>
            </div>
          )}
        </section>
      </div>
    </>
  );
}
