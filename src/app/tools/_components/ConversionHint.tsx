"use client";

import { ArrowsRightLeftIcon } from "@heroicons/react/20/solid";
import {
  destinations,
  formats,
  labels,
  routeAdvice,
  routeFor,
  routeTitle,
  type SourceFormat,
} from "../_lib/conversions";
import { useSuggestedTool } from "./useSuggestedTool";

export function ConversionHint({ source }: { source: SourceFormat }) {
  const routes = destinations.flatMap((target) => {
    const route = routeFor(source, target);
    return route?.next ? [{ slug: route.next, route }] : [];
  });
  const next = useSuggestedTool(routes);
  const suggestion = routes.find(({ slug }) => slug === next);
  if (!suggestion) return null;
  const { route } = suggestion;
  const restricted =
    route.destination === "gpx" || route.destination === "shapefile";
  const action =
    route.destination === "viewer"
      ? "Open in GeoJSON viewer"
      : `Convert to ${labels[route.destination]}`;
  return (
    <aside className="mb-5 flex items-start gap-3 rounded-xl border border-emerald-800/15 bg-emerald-50 px-4 py-3 text-sm leading-6 text-emerald-950">
      <ArrowsRightLeftIcon className="mt-0.5 size-5 shrink-0" />
      <div>
        <strong>{routeTitle(route)} · Step 1 of 2</strong>
        <p>
          Convert your {formats[source]} to GeoJSON, then select{" "}
          <strong>Open</strong> beside “{action}” in the result.{" "}
          {restricted && routeAdvice(route)}
        </p>
      </div>
    </aside>
  );
}
