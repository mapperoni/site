import {
  AdjustmentsHorizontalIcon,
  ArchiveBoxIcon,
  ArrowPathIcon,
  ArrowRightIcon,
  ArrowsPointingInIcon,
  ArrowTrendingUpIcon,
  CalculatorIcon,
  CalendarDaysIcon,
  ChartBarIcon,
  ChartPieIcon,
  CheckBadgeIcon,
  CircleStackIcon,
  CodeBracketIcon,
  CursorArrowRippleIcon,
  DocumentMagnifyingGlassIcon,
  DocumentTextIcon,
  FingerPrintIcon,
  GlobeAltIcon,
  HashtagIcon,
  MapIcon,
  MapPinIcon,
  PresentationChartLineIcon,
  RectangleGroupIcon,
  ScaleIcon,
  ServerStackIcon,
  Square2StackIcon,
  TableCellsIcon,
  UsersIcon,
  VariableIcon,
  ViewfinderCircleIcon,
} from "@heroicons/react/24/outline";
import type { Metadata } from "next";

import { catalog, type Slug } from "../_lib/catalog";

const icons = {
  "geotiff-viewer": MapIcon,
  "geotiff-optimizer": AdjustmentsHorizontalIcon,
  "image-georeferencer": CursorArrowRippleIcon,
  "geotiff-metadata-viewer": DocumentMagnifyingGlassIcon,
  "geotiff-reprojector": GlobeAltIcon,
  "geotiff-compressor": ArchiveBoxIcon,
  "geotiff-to-png": PresentationChartLineIcon,
  "geotiff-cropper": ViewfinderCircleIcon,
  "geotiff-to-geojson": CodeBracketIcon,
  "geotiff-to-kmz": MapPinIcon,
  "geotiff-merger": Square2StackIcon,

  "csv-to-geojson": TableCellsIcon,
  "geojson-to-csv": DocumentTextIcon,
  "csv-to-kml": MapPinIcon,
  "kml-to-csv": TableCellsIcon,
  "bulk-coordinate-converter": GlobeAltIcon,
  "kml-viewer": MapIcon,
  "kml-to-geojson": GlobeAltIcon,
  "geojson-to-kml": MapPinIcon,
  "shapefile-to-geojson": ServerStackIcon,
  "geojson-to-shapefile": ArchiveBoxIcon,
  "gpx-to-geojson": ArrowTrendingUpIcon,
  "geojson-to-gpx": ArrowPathIcon,
  "tcx-to-geojson": PresentationChartLineIcon,
  "wkt-to-geojson": CodeBracketIcon,
  "geojson-to-wkt": VariableIcon,
  "topojson-to-geojson": RectangleGroupIcon,
  "geojson-to-topojson": Square2StackIcon,
  "polyline-encoder-decoder": HashtagIcon,
  "geojson-viewer": MapIcon,
  "geojson-validator": CheckBadgeIcon,
  "geojson-simplifier": ArrowsPointingInIcon,
  "geojson-precision": AdjustmentsHorizontalIcon,
  "merge-geojson": CircleStackIcon,
  "geojson-property-editor": DocumentMagnifyingGlassIcon,
  "join-csv-files": TableCellsIcon,
  "geojson-measurements": ScaleIcon,
  "geojson-bounding-box": ViewfinderCircleIcon,
  "count-points-in-polygons": ChartBarIcon,
  "coordinate-converter": GlobeAltIcon,
  "distance-calculator": MapPinIcon,
  "radius-map-generator": CursorArrowRippleIcon,
  "geohash-converter": FingerPrintIcon,
  "map-tile-calculator": RectangleGroupIcon,
  "map-scale-calculator": CalculatorIcon,
  "sample-size-calculator": UsersIcon,
  "margin-of-error-calculator": ChartPieIcon,
  "survey-response-rate-calculator": CalendarDaysIcon,
} satisfies Record<Slug, typeof MapIcon>;

const colors = {
  convert: "bg-emerald-50 text-emerald-800",
  prepare: "bg-sky-50 text-sky-800",
  raster: "bg-violet-50 text-violet-800",
  measure: "bg-orange-50 text-orange-800",
  coordinates: "bg-teal-50 text-teal-800",
  surveys: "bg-indigo-50 text-indigo-800",
};

export function Icon({ slug }: { slug: Slug }) {
  const Icon = icons[slug];
  return (
    <span
      className={`inline-grid size-10 shrink-0 place-items-center rounded-xl ${colors[catalog[slug].group]}`}
    >
      <Icon className="size-6" />
    </span>
  );
}

export function ProductLink() {
  return (
    <aside className="mt-10 mb-9 flex flex-col items-start gap-4 rounded-2xl border border-emerald-900/10 bg-emerald-50 p-6 text-base leading-7 text-emerald-950 sm:flex-row sm:items-center sm:justify-between lg:text-lg">
      <div>
        <p className="font-medium">
          These tools are maintained by the{" "}
          <a href={site} className="font-semibold underline underline-offset-2">
            Mapperoni team
          </a>{" "}
          as a free resource for the community.
        </p>
        <p>
          Mapperoni.com is a survey tool and form builder for collecting
          geographic data.
        </p>
        <a
          className="mt-2 inline-block text-xs text-slate-600 underline underline-offset-2 hover:text-emerald-800"
          href="/tools/notices.txt"
        >
          Open-source notices
        </a>
      </div>
      <a
        href={site}
        className="btn btn-neutral shrink-0"
        aria-label="Learn more about Mapperoni"
      >
        Learn more <ArrowRightIcon className="size-4" />
      </a>
    </aside>
  );
}

export const site = "https://www.mapperoni.com";

export function metadataFor(
  title: string,
  description: string,
  slug?: Slug,
): Metadata {
  const url = slug ? `/tools/${slug}` : "/tools";
  const images = [
    {
      url: `/tools/social-image/${slug ?? "directory"}`,
      width: 1200,
      height: 630,
      alt: title,
    },
  ];
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title,
      description,
      url,
      siteName: "Mapperoni",
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

export function JsonLd({ data }: { data: Record<string, unknown> }) {
  return (
    <script type="application/ld+json">
      {JSON.stringify({ "@context": "https://schema.org", ...data }).replaceAll(
        "<",
        "\\u003c",
      )}
    </script>
  );
}
