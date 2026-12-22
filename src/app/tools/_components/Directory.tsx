"use client";

import {
  ArrowsRightLeftIcon,
  ArrowUpRightIcon,
  ChevronDownIcon,
  MagnifyingGlassIcon,
  XMarkIcon,
} from "@heroicons/react/20/solid";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";

import type { Group, Slug } from "../_lib/catalog";
import { routeHref } from "../_lib/conversions";
import { discover } from "../_lib/discovery";
import { ConversionLink, ConversionPicker } from "./ConversionPicker";

type Entry = {
  name: string;
  slug: Slug;
  description: string;
  group: Group;
  keywords?: string;
  icon: ReactNode;
};

const shortcuts = {
  "geojson-viewer": "GeoJSON viewer",
  "kml-viewer": "KML viewer",
  "coordinate-converter": "Coordinates",
  "sample-size-calculator": "Sample size",
} satisfies Partial<Record<Slug, string>>;

export function Directory({
  tools,
  groups,
  name,
  illustration,
}: {
  tools: Entry[];
  groups: Record<Group, string>;
  name: string;
  illustration: ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [picker, setPicker] = useState(false);
  const router = useRouter();
  const { matches, route, notice } = discover(tools, groups, query, category);
  const searching = query.trim().length > 0;
  const sections = searching
    ? [{ key: "matches", group: "Search results", entries: matches }]
    : Object.entries(groups).map(([key, group]) => ({
        key,
        group,
        entries: matches.filter((tool) => tool.group === key),
      }));
  const filters = { "": "All tools", ...groups };
  function filter(key: string) {
    setCategory(key);
    setPicker(false);
  }
  function reset() {
    filter("");
    setQuery("");
  }

  return (
    <>
      <header className="relative overflow-hidden rounded-3xl border border-emerald-900/10 bg-linear-to-br from-emerald-50 via-teal-50 to-sky-50 p-5 sm:p-9 lg:px-12">
        {illustration}
        <div className="relative max-w-2xl lg:max-w-[64%]">
          <h1 className="font-display text-[1.65rem] leading-tight tracking-tight text-emerald-950 max-sm:max-w-[70%] sm:text-4xl lg:text-5xl">
            {name}
          </h1>
          <p className="mt-2 text-base leading-6 text-slate-700 sm:text-lg sm:leading-7">
            All {tools.length} tools run in your browser.{" "}
            <span className="inline-block">No uploads or sign-up.</span>
          </p>
          <search className="mt-4 flex h-12 items-center gap-2.5 rounded-xl border border-emerald-900/20 bg-white px-3.5 shadow-xs focus-within:ring-2 focus-within:ring-emerald-700 sm:mt-5 sm:h-14">
            <MagnifyingGlassIcon className="size-5 shrink-0 text-emerald-800" />
            <input
              aria-label="Search tools"
              autoComplete="off"
              maxLength={160}
              enterKeyHint="go"
              className="h-full min-w-0 grow text-base text-slate-900 outline-none placeholder:text-slate-500"
              placeholder="Search, e.g. GPX to KML"
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setPicker(false);
              }}
              onKeyDown={(event) => {
                if (event.key === "Escape") setQuery("");
                if (
                  event.key === "Enter" &&
                  searching &&
                  !event.nativeEvent.isComposing
                ) {
                  if (route) router.push(routeHref(route));
                  else if (matches.length)
                    router.push(`/tools/${matches[0].slug}`);
                }
              }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Clear search"
                className="btn btn-ghost btn-sm btn-circle"
              >
                <XMarkIcon className="size-5" />
              </button>
            )}
          </search>
          <nav
            aria-label="Tool shortcuts"
            className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs font-medium text-emerald-900 sm:gap-x-5 sm:text-sm"
          >
            {Object.entries(shortcuts).map(([slug, label]) => (
              <Link
                className="inline-flex min-h-6 items-center gap-0.5 decoration-emerald-800/40 underline-offset-4 hover:underline max-sm:underline max-[360px]:last:hidden"
                key={slug}
                prefetch={false}
                href={`/tools/${slug}`}
              >
                {label}{" "}
                <ArrowUpRightIcon className="hidden size-3.5 sm:block" />
              </Link>
            ))}
          </nav>
        </div>
      </header>
      <div className="flex flex-wrap items-center justify-between gap-2 py-5 sm:gap-3 sm:py-7">
        <fieldset
          className="hidden flex-wrap gap-1.5 lg:flex"
          aria-label="Filter tools by category"
        >
          {Object.entries(filters).map(([value, name]) => (
            <button
              type="button"
              key={value}
              aria-pressed={category === value}
              onClick={() => filter(value)}
              className="cursor-pointer rounded-full border border-slate-200 bg-white px-2.5 py-2 text-sm xl:px-3.5 font-medium text-slate-700 transition hover:border-emerald-600 aria-pressed:border-slate-800 aria-pressed:bg-slate-800 aria-pressed:text-white"
            >
              {name}
            </button>
          ))}
        </fieldset>
        <select
          className="select min-w-0 flex-1 rounded-xl max-sm:text-sm lg:hidden"
          aria-label="Tool category"
          value={category}
          onChange={(event) => filter(event.target.value)}
        >
          {Object.entries(filters).map(([value, name]) => (
            <option key={value} value={value}>
              {name}
            </option>
          ))}
        </select>

        <button
          type="button"
          aria-expanded={picker}
          onClick={() => {
            if (!picker) reset();
            setPicker(!picker);
          }}
          className="btn btn-outline border-emerald-700/30 bg-white px-2 text-emerald-800 shadow-none hover:border-emerald-700 hover:bg-emerald-50 sm:px-3"
        >
          <ArrowsRightLeftIcon className="hidden size-4 sm:block" />
          <span className="max-sm:hidden">Find a converter</span>
          <span className="sm:hidden">Formats</span>
          <ChevronDownIcon
            className={picker ? "size-4 rotate-180" : "size-4"}
          />
        </button>
      </div>
      {picker && <ConversionPicker />}
      <div aria-live="polite" className="sr-only">
        {route
          ? "One two-step conversion found"
          : `${matches.length} tools found`}
      </div>
      {route && (
        <section aria-labelledby="conversion-search">
          <h2 id="conversion-search" className="sr-only">
            Suggested tools
          </h2>
          <ConversionLink route={route} />
        </section>
      )}
      {!route && !matches.length && (
        <div className="rounded-2xl border border-slate-200 bg-white px-5 py-12 text-center">
          <p className="font-display text-lg font-medium text-slate-900">
            No tools match these filters
          </p>
          <p className="my-3 text-sm text-slate-600">
            {notice ??
              "Try a format such as CSV or a task such as measuring distance."}
          </p>
          {notice ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                reset();
                setPicker(true);
              }}
            >
              Choose formats
            </button>
          ) : category ? (
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => filter("")}
            >
              Search all categories
            </button>
          ) : (
            <button type="button" className="btn btn-primary" onClick={reset}>
              Show all tools
            </button>
          )}
        </div>
      )}
      {sections
        .filter(({ entries }) => entries.length)
        .map(({ key, group, entries }) => (
          <section key={key} className="mb-10" aria-labelledby={key}>
            <h2
              id={key}
              className="mb-4 flex items-center gap-3 font-display text-xl font-medium tracking-tight text-slate-900"
            >
              {group}{" "}
              <span className="text-sm text-slate-500">{entries.length}</span>
            </h2>
            <ul className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {entries.map((tool) => (
                <li className="min-w-0" key={tool.slug}>
                  <Link
                    href={`/tools/${tool.slug}`}
                    prefetch={false}
                    className="group relative flex h-full flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-xs transition hover:border-emerald-400 hover:shadow-sm sm:p-5"
                  >
                    <span className="flex items-center justify-between max-sm:absolute max-sm:inset-x-4 max-sm:top-4">
                      {tool.icon}
                      <ArrowUpRightIcon className="mr-0.5 size-4 text-slate-400 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-emerald-700" />
                    </span>
                    <h3 className="font-display text-[1.0625rem] leading-6 font-medium tracking-tight text-slate-900 group-hover:text-emerald-800 max-sm:flex max-sm:min-h-10 max-sm:items-center max-sm:pr-6 max-sm:pl-13 sm:mt-4">
                      {tool.name}
                    </h3>
                    <p className="mt-1.5 text-sm leading-6 text-slate-600">
                      {tool.description}
                    </p>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
    </>
  );
}
