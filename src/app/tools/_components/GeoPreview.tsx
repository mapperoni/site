"use client";

import {
  ChevronLeftIcon,
  ChevronRightIcon,
  XMarkIcon,
} from "@heroicons/react/20/solid";
import type { Geometry } from "geojson";
import dynamic from "next/dynamic";
import {
  useCallback,
  useDeferredValue,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  type Collection,
  collectionOf,
  extent,
  type Item,
  readGeoJson,
} from "../_lib/geojson";
import type { Selection } from "./MapCanvas";

const MapCanvas = dynamic(() => import("./MapCanvas"), {
  ssr: false,
  loading: () => (
    <p
      role="status"
      className="map-surface grid place-items-center bg-slate-50 text-sm text-slate-600"
    >
      Loading the map…
    </p>
  ),
});

const pageSize = 8;
const columnLimit = 12;

function display(value: unknown) {
  if (value === undefined) return "—";
  if (typeof value === "string") return value || '""';
  try {
    return JSON.stringify(value);
  } catch {
    return "Too deeply nested to display";
  }
}

function concise(value: unknown, max = 160) {
  const text = display(value);
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

function geometryName(feature: Item) {
  return feature.geometry?.type ?? "No geometry";
}

function summary(data: Collection) {
  const fields = new Set<string>();
  const types = new Map<string, number>();
  let hasIds = false;
  for (const row of data.features) {
    hasIds ||= row.id !== undefined;
    const name = geometryName(row);
    types.set(name, (types.get(name) ?? 0) + 1);
    if (fields.size > columnLimit) continue;
    for (const field of Object.keys(row.properties ?? {})) {
      fields.add(field);
      if (fields.size > columnLimit) break;
    }
  }
  return {
    box: extent(data),
    types: Array.from(types),
    columns: Array.from(fields).slice(0, columnLimit),
    overflow: fields.size > columnLimit,
    hasIds,
  };
}

function dot(type: string) {
  if (type.endsWith("Point")) return "bg-[#dc4d24]";
  if (type.endsWith("LineString")) return "bg-sky-700";
  if (type.endsWith("Polygon")) return "bg-emerald-700";
  return "bg-slate-400";
}

function Details({
  feature,
  index,
  clear,
}: {
  feature: Item;
  index: number;
  clear: () => void;
}) {
  const position =
    feature.geometry?.type === "Point" ? feature.geometry.coordinates : null;
  const properties = Object.entries(feature.properties ?? {});
  return (
    <>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-slate-900">Feature {index + 1}</h3>
        <button
          type="button"
          className="btn btn-ghost btn-sm btn-circle"
          aria-label="Clear selection"
          onClick={clear}
        >
          <XMarkIcon className="size-5" />
        </button>
      </div>
      <p className="text-sm text-slate-600">{geometryName(feature)}</p>
      <dl className="mt-3 space-y-2 text-sm [overflow-wrap:anywhere]">
        {feature.id !== undefined && (
          <div>
            <dt className="text-xs text-slate-500">Feature ID</dt>
            <dd>{concise(feature.id, 500)}</dd>
          </div>
        )}
        {position && (
          <div>
            <dt className="text-xs text-slate-500">
              Longitude, latitude{position.length === 3 ? ", elevation" : ""}
            </dt>
            <dd>{position.join(", ")}</dd>
          </div>
        )}
        {properties.slice(0, 1000).map(([key, value]) => (
          <div key={key}>
            <dt className="text-xs text-slate-500">{concise(key, 500)}</dt>
            <dd className="whitespace-pre-wrap text-slate-900">
              {concise(value, 8000)}
            </dd>
          </div>
        ))}
      </dl>
      {properties.length === 0 && (
        <p className="mt-3 text-sm text-slate-600">No attributes.</p>
      )}
      {properties.length > 1000 && (
        <p className="mt-3 text-sm text-slate-600">
          Showing the first 1,000 attributes.
        </p>
      )}
    </>
  );
}

function matches(feature: Item, query: string) {
  return (
    geometryName(feature).toLowerCase().includes(query) ||
    (feature.id !== undefined &&
      String(feature.id).toLowerCase().includes(query)) ||
    Object.values(feature.properties ?? {}).some((value) =>
      display(value).toLowerCase().includes(query),
    )
  );
}

function Preview({
  data,
  originals,
}: {
  data: Collection;
  originals?: Geometry[];
}) {
  const [selection, select] = useState<Selection>();
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const { types, columns, hasIds, box, overflow } = useMemo(
    () => summary(data),
    [data],
  );
  const deferred = useDeferredValue(query.trim().toLowerCase());
  const search = query ? deferred : "";
  const indexes = useMemo(() => {
    const result: number[] = [];
    data.features.forEach((row, i) => {
      if (!search || matches(row, search)) result.push(i);
    });
    return result;
  }, [data, search]);
  const start = page * pageSize;
  const visible = indexes.slice(start, start + pageSize);
  const pick = useCallback((index?: number) => {
    select(index === undefined ? undefined : { index, zoom: false });
    if (index !== undefined) {
      setQuery("");
      setPage(Math.floor(index / pageSize));
    }
  }, []);
  const [previous, setPrevious] = useState(data);
  if (previous !== data) {
    setPrevious(data);
    setQuery("");
    setPage(0);
    select(undefined);
  }
  if (!data.features.length) {
    return (
      <p className="mt-5 rounded-xl bg-slate-50 p-5 text-sm text-slate-600">
        This collection is empty. Add a feature to see it here.
      </p>
    );
  }
  return (
    <section
      aria-label="Feature preview"
      className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white text-sm text-slate-700 shadow-xs"
    >
      <div ref={panel} className="scroll-mt-3">
        {box.count ? (
          <MapCanvas
            data={data}
            selection={selection}
            onPick={originals ? undefined : pick}
            originals={originals}
          >
            {selection && (
              <aside
                key={selection.index}
                aria-live="polite"
                className="absolute bottom-10 left-3 z-10 max-h-[42%] group-has-[fieldset[aria-label=Basemap]]/map:max-w-[calc(100%-6.5rem)] w-[min(19rem,calc(100%-1.5rem))] overflow-y-auto overscroll-contain rounded-xl border border-slate-200 bg-white/98 p-4 shadow-lg sm:max-h-[65%]"
              >
                <Details
                  feature={data.features[selection.index]}
                  index={selection.index}
                  clear={() => select(undefined)}
                />
              </aside>
            )}
          </MapCanvas>
        ) : (
          <p className="grid place-items-center bg-slate-50 p-5 text-sm text-slate-600">
            No coordinates to map. Select a row to see its attributes.
          </p>
        )}
        {!box.count && selection && (
          <div className="p-4">
            <Details
              feature={data.features[selection.index]}
              index={selection.index}
              clear={() => select(undefined)}
            />
          </div>
        )}
      </div>
      {!originals && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-3 border-y border-slate-200 px-5 py-4">
            <div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <h3 className="font-semibold text-slate-900">Attributes</h3>
                {types.map(([type, count]) => (
                  <span
                    key={type}
                    className="flex items-center gap-1.5 text-xs text-slate-600"
                  >
                    <span className={`size-2.5 rounded-full ${dot(type)}`} />
                    {type} · {count.toLocaleString()}
                  </span>
                ))}
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Select a shape to see its details, or select a table row to zoom
                to it.
              </p>
            </div>
            <input
              type="search"
              className="input w-full sm:w-72"
              aria-label="Search attributes"
              placeholder="Find by value, type or ID"
              autoComplete="off"
              spellCheck={false}
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPage(0);
              }}
            />
          </div>
          {visible.length ? (
            <div className="overflow-x-auto">
              <table
                aria-label="Feature attributes"
                className="w-full text-left text-sm whitespace-nowrap text-slate-700"
              >
                <thead className="bg-slate-50 text-xs text-slate-600">
                  <tr>
                    <th scope="col" className="px-5 py-3">
                      Row
                    </th>
                    <th scope="col" className="px-3 py-3">
                      Geometry
                    </th>
                    {hasIds && (
                      <th scope="col" className="px-3 py-3">
                        Feature ID
                      </th>
                    )}
                    {columns.map((key) => (
                      <th
                        key={key}
                        scope="col"
                        className="max-w-48 truncate px-3 py-3"
                      >
                        {concise(key)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {visible.map((index) => {
                    const row = data.features[index];
                    const active = selection?.index === index;
                    return (
                      <tr
                        key={index}
                        className={`relative ${active ? "bg-violet-50 text-violet-900" : "hover:bg-emerald-50"}`}
                      >
                        <th scope="row" className="px-5 py-3">
                          <button
                            type="button"
                            aria-label={`Inspect feature ${index + 1}`}
                            aria-pressed={active}
                            className="cursor-pointer font-semibold tabular-nums after:absolute after:inset-0"
                            onClick={() => {
                              select({ index, zoom: true });
                              panel.current?.scrollIntoView({
                                block: "nearest",
                              });
                            }}
                          >
                            {index + 1}
                          </button>
                        </th>
                        <td className="px-3 py-3">{geometryName(row)}</td>
                        {hasIds && (
                          <td className="max-w-48 truncate px-3 py-3">
                            {concise(row.id)}
                          </td>
                        )}
                        {columns.map((key) => (
                          <td key={key} className="max-w-48 truncate px-3 py-3">
                            {row.properties &&
                            Object.hasOwn(row.properties, key)
                              ? concise(row.properties[key])
                              : "—"}
                          </td>
                        ))}
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <p className="p-5 text-sm text-slate-600">No matching features.</p>
          )}
          {overflow && (
            <p className="px-5 py-2 text-sm text-slate-600">
              Showing the first {columnLimit} fields. Select a row for more.
            </p>
          )}
          <div className="flex items-center justify-between gap-2 border-t border-slate-200 px-5 py-3">
            <p role="status" className="text-sm text-slate-600 tabular-nums">
              {visible.length
                ? `${(start + 1).toLocaleString()}–${(start + visible.length).toLocaleString()} of ${indexes.length.toLocaleString()}`
                : "0 results"}
            </p>
            {indexes.length > pageSize && (
              <div className="flex gap-2">
                <button
                  type="button"
                  aria-label="Previous page"
                  className="btn btn-sm btn-square"
                  disabled={page === 0}
                  onClick={() => setPage(page - 1)}
                >
                  <ChevronLeftIcon className="size-5" />
                </button>
                <button
                  type="button"
                  aria-label="Next page"
                  className="btn btn-sm btn-square"
                  disabled={start + pageSize >= indexes.length}
                  onClick={() => setPage(page + 1)}
                >
                  <ChevronRightIcon className="size-5" />
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </section>
  );
}

export default function GeoPreview({
  text,
  originals,
}: {
  text: string;
  originals?: Geometry[];
}) {
  const data = useMemo(() => {
    try {
      return collectionOf(readGeoJson(text));
    } catch {
      return null;
    }
  }, [text]);
  if (!data)
    return (
      <p role="alert" className="mt-5 text-sm text-red-800">
        Could not preview this data. Check the GeoJSON and try again.
      </p>
    );
  return <Preview data={data} originals={originals} />;
}
