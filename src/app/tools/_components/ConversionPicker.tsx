"use client";

import { ArrowRightIcon, ArrowsRightLeftIcon } from "@heroicons/react/20/solid";
import Link from "next/link";
import { useState } from "react";

import {
  type Destination,
  destinations,
  inputLabel,
  labels,
  type Route,
  routeAdvice,
  routeFor,
  routeHref,
  routeTitle,
  type SourceFormat,
  sources,
} from "../_lib/conversions";

export function ConversionLink({ route }: { route: Route }) {
  const advice = routeAdvice(route);
  return (
    <Link
      className="group flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-800/15 bg-emerald-50 p-4 transition hover:border-emerald-500 sm:px-5"
      href={routeHref(route)}
      prefetch={false}
    >
      <div>
        <h3 className="font-display text-lg font-medium tracking-tight text-emerald-950">
          {routeTitle(route)}
        </h3>
        {(advice || route.next) && (
          <p className="mt-1 text-sm leading-6 text-emerald-950/80">
            {route.next && "Two steps via GeoJSON. "}
            {advice}
          </p>
        )}
      </div>
      <span className="btn btn-neutral pointer-events-none">
        {route.next ? "Start conversion" : "Open tool"}
        <ArrowRightIcon className="size-4 transition group-hover:translate-x-0.5" />
      </span>
    </Link>
  );
}

export function ConversionPicker() {
  const [from, setFrom] = useState<SourceFormat>("csv");
  const [to, setTo] = useState<Destination>("geojson");
  const route = routeFor(from, to);
  return (
    <section
      aria-labelledby="conversion-picker"
      className="mb-8 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5"
    >
      <h2 id="conversion-picker" className="sr-only">
        Find a converter
      </h2>
      <div className="mb-4 grid grid-cols-[1fr_auto] items-end gap-1.5 min-[480px]:grid-cols-[1fr_auto_1fr] text-sm font-medium text-slate-700 sm:gap-3">
        <label className="min-w-0">
          From
          <select
            className="select mt-1 w-full font-normal"
            value={from}
            onChange={(e) => setFrom(e.target.value as SourceFormat)}
          >
            {sources.map((source) => (
              <option value={source} key={source}>
                {inputLabel(source)}
              </option>
            ))}
          </select>
        </label>
        <button
          className="btn btn-ghost btn-square max-[480px]:row-span-2 max-[480px]:rotate-90 max-[480px]:self-center"
          type="button"
          aria-label="Swap formats"
          disabled={from === "tcx" || to === "viewer"}
          onClick={() => {
            if (from !== "tcx" && to !== "viewer") {
              setFrom(to);
              setTo(from);
            }
          }}
        >
          <ArrowsRightLeftIcon className="size-5" />
        </button>
        <label className="min-w-0">
          To
          <select
            className="select mt-1 w-full font-normal"
            value={to}
            onChange={(e) => setTo(e.target.value as Destination)}
          >
            {destinations.map((target) => (
              <option value={target} key={target}>
                {labels[target]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div aria-live="polite">
        {route ? (
          <ConversionLink route={route} />
        ) : (
          <p className="text-sm text-slate-600">
            Choose two different formats or select Map preview.
          </p>
        )}
      </div>
    </section>
  );
}
