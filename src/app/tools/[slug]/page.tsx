import {
  ArrowLeftIcon,
  ArrowRightIcon,
  LockClosedIcon,
} from "@heroicons/react/20/solid";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import Calculators from "../_calculators/Calculators";
import { CopyButton } from "../_components/Actions";
import {
  Icon,
  JsonLd,
  metadataFor,
  ProductLink,
  site,
} from "../_components/Branding";
import { ConversionHint } from "../_components/ConversionHint";
import FileTool from "../_components/FileTool";
import RasterTool from "../_components/RasterTool";
import { SampleDownloads } from "../_components/SampleDownloads";
import { catalog, groups, guide, isTool, slugs } from "../_lib/catalog";
import { sources } from "../_lib/conversions";
import { examples } from "../_lib/worked-examples";
import type { FileSlug } from "../_lib/workspace";
import SurveyTool from "../_surveys/SurveyTool";

type PageProps = { params: Promise<{ slug: string }> };

function isFileTool(slug: keyof typeof catalog): slug is FileSlug {
  return "action" in catalog[slug];
}

export const dynamicParams = false;
export function generateStaticParams() {
  return slugs.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  if (!isTool(slug)) notFound();
  const { searchTitle, description } = guide(slug);
  return metadataFor(searchTitle, description, slug);
}

export default async function ToolPage({ params }: PageProps) {
  const { slug } = await params;
  if (!isTool(slug)) notFound();
  const { name, description, group, related, how, question, answer } =
    guide(slug);
  const source = sources.find((format) => slug === `${format}-to-geojson`);
  const example = examples[slug];
  const url = `${site}/tools/${slug}`;
  return (
    <div className="tool-page mx-auto max-w-[100rem] px-4 pt-6 sm:px-6 sm:pt-8 lg:px-8">
      <JsonLd
        data={{
          "@graph": [
            {
              "@type": "WebApplication",
              name,
              description,
              url,
              image: `${site}/tools/social-image/${slug}`,
              inLanguage: "en",
              applicationSubCategory: groups[group],
              operatingSystem: "Any",
              applicationCategory: "UtilitiesApplication",
              isAccessibleForFree: true,
              offers: { "@type": "Offer", price: 0, priceCurrency: "USD" },
              publisher: {
                "@type": "Organization",
                name: "Mapperoni",
                url: site,
              },
            },
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                {
                  "@type": "ListItem",
                  position: 1,
                  name: "Free GIS and survey tools",
                  item: `${site}/tools`,
                },
                { "@type": "ListItem", position: 2, name, item: url },
              ],
            },
          ],
        }}
      />
      <nav
        aria-label="Breadcrumb"
        className="mb-6 flex flex-wrap items-center justify-between gap-3 text-sm"
      >
        <Link
          className="flex items-center gap-1.5 font-medium text-emerald-800 hover:underline"
          href="/tools"
          prefetch={false}
        >
          <ArrowLeftIcon className="size-4" />
          All GIS &amp; survey tools
        </Link>
        <span className="flex items-center gap-1.5 text-slate-600">
          <LockClosedIcon className="size-4 text-emerald-700" />
          Runs in your browser · No sign-up
        </span>
      </nav>
      <header className="mb-7">
        <div className="flex items-center gap-3">
          <Icon slug={slug} />
          <Link
            href={`/tools#${group}`}
            prefetch={false}
            className="text-sm font-medium text-slate-600 hover:underline"
          >
            {groups[group]}
          </Link>
          <div className="ml-auto">
            <CopyButton text={url} label="Copy tool link" />
          </div>
        </div>
        <h1 className="mt-3 font-display text-3xl tracking-tight text-slate-900 sm:text-4xl">
          {name}
        </h1>
        <p className="mt-2 max-w-3xl text-base leading-7 text-slate-600">
          {description}
        </p>
      </header>
      {source && <ConversionHint source={source} />}
      {isFileTool(slug) && (
        <FileTool key={slug} slug={slug} action={catalog[slug].action} />
      )}
      {group === "raster" && <RasterTool key={slug} slug={slug} />}
      {group === "coordinates" && <Calculators key={slug} slug={slug} />}
      {group === "surveys" && <SurveyTool key={slug} slug={slug} />}
      <div className="mt-10 grid gap-x-9 gap-y-6 text-sm leading-6 text-slate-600 lg:grid-cols-3">
        <section>
          <h2 className="mb-2 font-display text-lg font-medium text-slate-900">
            How it works
          </h2>
          <p>{how}</p>
        </section>
        <section>
          <h2 className="mb-2 font-display text-lg font-medium text-slate-900">
            {example.title}
          </h2>
          <p>{example.text}</p>
          {isFileTool(slug) && <SampleDownloads slug={slug} />}
        </section>
        <section>
          <h2 className="mb-2 font-display text-lg font-medium text-slate-900">
            {question}
          </h2>
          <p>{answer}</p>
        </section>
      </div>
      {slug === "kml-viewer" && (
        <section className="mt-8 max-w-3xl text-sm leading-6 text-slate-600">
          <h2 className="mb-2 font-display text-lg font-medium text-slate-900">
            Why does my KML look different from Google Earth?
          </h2>
          <p>
            The viewer draws geometry in 2D against a coordinate grid and
            country outlines. Default mode skips street tiles, remote icons and
            linked layers. You can inspect placemark names, descriptions and
            ExtendedData fields in the table. Tours, terrain and 3D models need
            Google Earth.
          </p>
          <p className="mt-3">
            If your file only contains a network link, export the underlying
            features from the original map. To check the file in a text editor,
            look for a Placemark with coordinates in longitude, latitude order.
            For example, <code>-122.48327,37.77084</code> places the sample
            picnic table in San Francisco.
          </p>
        </section>
      )}
      <section className="mt-10">
        <h2 className="mb-3 font-display text-xl font-medium tracking-tight text-slate-900">
          Related tools
        </h2>
        <div className="grid gap-3 md:grid-cols-3">
          {related.filter(isTool).map((key) => (
            <Link
              href={`/tools/${key}`}
              prefetch={false}
              key={key}
              className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-sm font-medium text-slate-800 transition hover:border-emerald-400 hover:text-emerald-800"
            >
              <Icon slug={key} />
              {catalog[key].name}
              <ArrowRightIcon className="mr-1 ml-auto size-4 shrink-0 text-slate-400" />
            </Link>
          ))}
        </div>
      </section>
      <ProductLink />
    </div>
  );
}
