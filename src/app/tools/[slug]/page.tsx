import {
  ArrowLeftIcon,
  ArrowRightIcon,
  LockClosedIcon,
} from "@heroicons/react/20/solid";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import Calculators from "../_calculators/Calculators";
import {
  Icon,
  JsonLd,
  metadataFor,
  ProductLink,
  site,
} from "../_components/Branding";
import { ConversionHint } from "../_components/ConversionHint";
import FileTool from "../_components/FileTool";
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
  const { name, description } = catalog[slug];
  return metadataFor(`${name} – Free online`, description, slug);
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
                  name: "Free tools",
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
          All tools
        </Link>
        <span className="flex items-center gap-1.5 text-slate-600">
          <LockClosedIcon className="size-4 text-emerald-700" />
          Runs in your browser · No sign-up
        </span>
      </nav>
      <header className="mb-7">
        <div className="flex items-center gap-3">
          <Icon slug={slug} />
          <span className="text-sm font-medium text-slate-600">
            {groups[group]}
          </span>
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
      {group === "coordinates" && <Calculators key={slug} slug={slug} />}
      {group === "surveys" && <SurveyTool key={slug} slug={slug} />}
      <div className="mt-10 grid gap-x-9 gap-y-6 text-sm leading-6 text-slate-600 lg:grid-cols-3">
        <section>
          <h2 className="mb-2 font-display text-lg font-medium text-slate-900">
            How to use this tool
          </h2>
          <p>{how}</p>
        </section>
        <section>
          <h2 className="mb-2 font-display text-lg font-medium text-slate-900">
            {example.title}
          </h2>
          <p>{example.text}</p>
        </section>
        <section>
          <h2 className="mb-2 font-display text-lg font-medium text-slate-900">
            {question}
          </h2>
          <p>{answer}</p>
        </section>
      </div>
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
