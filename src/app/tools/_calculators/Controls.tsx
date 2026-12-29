import { MapIcon } from "@heroicons/react/20/solid";
import type { Feature } from "geojson";
import dynamic from "next/dynamic";
import { type ClipboardEvent, type ReactNode, useId, useRef } from "react";
import { CopyButton, DownloadButton } from "../_components/Actions";
import { useSaveCalculation } from "../_components/History";
import { type Point, type PointFields, pastedPoint } from "./geo";

const panel = "min-w-0 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6";
const heading = "font-display text-lg font-medium text-slate-900";
const labelStyle = "block text-sm font-medium text-slate-700";
const MapCanvas = dynamic(() => import("../_components/MapCanvas"), {
  ssr: false,
  loading: () => (
    <p role="status" className="map-surface grid place-items-center p-4">
      Loading the map…
    </p>
  ),
});
export const pairStyle =
  "grid grid-cols-[repeat(auto-fit,minmax(min(100%,9.5rem),1fr))] gap-3";

export function calculate<T>(fn: () => T) {
  try {
    return { value: fn(), error: null };
  } catch (error) {
    return {
      value: null,
      error: error instanceof Error ? error.message : "Check the input values.",
    };
  }
}

export function Workspace({
  title,
  output,
  onExample,
  controls,
  error,
  map,
  children,
}: {
  title: string;
  output: string;
  onExample: () => void;
  controls: ReactNode;
  error: string | null;
  map?: { feature: Feature; name: string } | null;
  children: ReactNode;
}) {
  const issue = useId();
  const preview = useRef<HTMLElement>(null);
  return (
    <div
      className={
        map !== undefined
          ? "map-workspace grid items-start gap-4 text-sm text-slate-600 lg:grid-cols-[23rem_minmax(0,1fr)]"
          : "grid items-start gap-5 text-sm text-slate-600 md:grid-cols-2"
      }
    >
      <section className={panel}>
        <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className={heading}>{title}</h2>
          <button
            type="button"
            className="btn btn-ghost btn-sm text-emerald-800"
            onClick={onExample}
          >
            Use example
          </button>
        </div>
        {map && (
          <button
            type="button"
            className="btn btn-outline btn-sm mb-4 text-emerald-800 lg:hidden"
            onClick={() => {
              preview.current?.focus({ preventScroll: true });
              preview.current?.scrollIntoView({ block: "start" });
            }}
          >
            <MapIcon className="size-4" />
            View map
          </button>
        )}
        <fieldset
          className="min-w-0 space-y-4"
          aria-label={title}
          aria-describedby={error ? issue : undefined}
        >
          {controls}
        </fieldset>
        {error && (
          <p
            id={issue}
            className="mt-4 rounded-lg bg-rose-50 px-3 py-2 text-rose-800"
            role="alert"
          >
            {error}
          </p>
        )}
      </section>
      {map !== undefined && (
        <section
          ref={preview}
          tabIndex={-1}
          aria-label="Map preview"
          className="min-w-0 scroll-mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white outline-none lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:sticky lg:top-3"
        >
          {map ? (
            <GeoJsonActions {...map} />
          ) : (
            <div className="map-surface grid place-items-center px-5 text-center">
              Correct the values to preview this shape.
            </div>
          )}
        </section>
      )}
      <section className={panel}>
        <h2 className={heading}>{output}</h2>
        <div className="mt-5 space-y-4">
          {error ? <p>Check the inputs to see your result.</p> : children}
        </div>
      </section>
    </div>
  );
}

export function Field({
  label,
  value,
  change,
  mode = "decimal",
  onPaste,
  placeholder,
  context,
}: {
  label: string;
  value: string;
  change: (value: string) => void;
  mode?: "text" | "decimal" | "numeric";
  onPaste?: (event: ClipboardEvent<HTMLInputElement>) => void;
  placeholder?: string;
  context?: string;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label className={labelStyle} htmlFor={id}>
        {context && <span className="sr-only">{context} </span>}
        {label}
      </label>
      <input
        className="input mt-1.5 w-full tabular-nums text-slate-900"
        id={id}
        value={value}
        type="text"
        autoComplete="off"
        autoCapitalize="off"
        spellCheck={false}
        maxLength={64}
        placeholder={placeholder}
        inputMode={mode}
        onPaste={onPaste}
        onChange={(event) => change(event.target.value)}
      />
    </div>
  );
}

export function Choice<T extends string>({
  label,
  value,
  change,
  options,
}: {
  label: string;
  value: T;
  change: (value: T) => void;
  options: Record<T, string>;
}) {
  const id = useId();
  return (
    <div className="min-w-0">
      <label className={labelStyle} htmlFor={id}>
        {label}
      </label>
      <select
        className="select mt-1.5 w-full text-slate-900"
        id={id}
        value={value}
        onChange={(event) => change(event.target.value as T)}
      >
        {Object.keys(options).map((key) => (
          <option key={key} value={key}>
            {options[key as T]}
          </option>
        ))}
      </select>
    </div>
  );
}

export function LocationFields({
  fields,
  change,
  name,
}: {
  fields: PointFields;
  change: (value: PointFields) => void;
  name?: string;
}) {
  function paste(event: ClipboardEvent<HTMLInputElement>) {
    const pair = pastedPoint(event.clipboardData.getData("text"));
    if (pair) {
      event.preventDefault();
      change(pair);
    }
  }
  return (
    <div>
      {name && <h3 className="mb-2 font-medium text-slate-900">{name}</h3>}
      <div className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,8rem),1fr))] gap-3">
        <Field
          context={name}
          label="Latitude"
          mode="text"
          value={fields.lat}
          onPaste={paste}
          change={(lat) => change({ ...fields, lat })}
        />
        <Field
          context={name}
          label="Longitude"
          mode="text"
          value={fields.lon}
          onPaste={paste}
          change={(lon) => change({ ...fields, lon })}
        />
      </div>
    </div>
  );
}

export function PointHint() {
  return (
    <p>
      Enter decimal degrees or paste both numbers into either field, latitude
      first. Use negative numbers for south and west.
    </p>
  );
}

export function Highlight({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-emerald-950">
      <div className="min-w-0" role="status" aria-atomic="true">
        <p className="font-medium text-emerald-800">{label}</p>
        <p className="wrap-anywhere font-display text-xl font-medium tabular-nums">
          {value}
        </p>
      </div>
      {children}
    </div>
  );
}

export function Rows({ items }: { items: [string, string][] }) {
  return (
    <dl className="divide-y divide-slate-100">
      {items.map(([label, value]) => (
        <div
          key={label}
          className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 py-2 first:pt-0 last:pb-0"
        >
          <dt>{label}</dt>
          <dd className="min-w-0 wrap-anywhere select-all font-medium text-slate-900 tabular-nums">
            {value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function GeoJsonActions({ feature, name }: { feature: Feature; name: string }) {
  const text = JSON.stringify(feature, null, 2);
  const filename = `${name}.geojson`;
  const { save, control } = useSaveCalculation(text, filename, {
    polygons:
      feature.geometry.type === "Polygon" ||
      feature.geometry.type === "MultiPolygon",
  });
  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 p-3">
        <div className="flex flex-wrap items-center gap-x-2">
          <h2 className={`${heading} px-1`}>Map preview</h2>
          {control}
        </div>
        <div className="map-actions flex flex-wrap gap-2 max-sm:w-full max-sm:justify-between">
          <DownloadButton
            text={text}
            filename={filename}
            onDownload={save}
            label="Download GeoJSON"
          />
          <CopyButton text={text} label="Copy GeoJSON" onCopied={save} />
        </div>
      </div>
      <MapCanvas data={{ type: "FeatureCollection", features: [feature] }} />
    </>
  );
}

export function decimal(value: number, digits = 9) {
  return value
    .toFixed(digits)
    .replace(/\.?0+$/, "")
    .replace(/^-0$/, "0");
}

export function coordinates({ lat, lon }: Point) {
  return `${decimal(lat)}, ${decimal(lon)}`;
}

export function quantity(value: number, unit: string) {
  const text =
    value !== 0 && (Math.abs(value) < 0.001 || Math.abs(value) >= 1e12)
      ? Number(value.toPrecision(5)).toString()
      : value.toLocaleString("en-US", {
          maximumFractionDigits: Math.abs(value) < 1 ? 6 : 3,
        });
  return unit ? `${text} ${unit}` : text;
}
