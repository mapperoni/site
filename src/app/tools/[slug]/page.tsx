import {
  ArrowLeftIcon,
  ArrowRightIcon,
  ChevronDownIcon,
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
import { faqs } from "../_lib/faqs";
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
  const { name, description, group, related } = guide(slug);
  const source = sources.find((format) => slug === `${format}-to-geojson`);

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
      {isFileTool(slug) && <SampleDownloads slug={slug} />}
      <section aria-labelledby="faq" className="mt-10">
        <h2
          id="faq"
          className="mb-3 font-display text-xl font-semibold tracking-tight"
        >
          Frequently asked questions
        </h2>
        <div className="divide-y divide-base-300 rounded-2xl border border-base-300 bg-base-100">
          {faqs[slug].map(({ question, answer }, index) => (
            <details key={question} open={index === 0} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-xl px-4 py-4 font-semibold leading-6 hover:text-primary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary sm:px-6 [&::-webkit-details-marker]:hidden">
                {question}
                <ChevronDownIcon
                  aria-hidden="true"
                  className="size-5 shrink-0 group-open:rotate-180"
                />
              </summary>
              <p className="max-w-prose px-4 pb-5 leading-7 text-base-content/80 sm:px-6">
                {typeof answer === "string"
                  ? answer
                  : answer.map((part) =>
                      typeof part === "string" ? (
                        part
                      ) : (
                        <Link
                          key={part.slug}
                          href={`/tools/${part.slug}`}
                          prefetch={false}
                          className="font-medium text-emerald-800 underline underline-offset-2 hover:text-emerald-950"
                        >
                          {part.label}
                        </Link>
                      ),
                    )}
              </p>
            </details>
          ))}
        </div>
      </section>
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
