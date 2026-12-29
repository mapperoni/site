import {
  Icon,
  JsonLd,
  metadataFor,
  ProductLink,
  site,
} from "./_components/Branding";
import { Directory } from "./_components/Directory";
import { LayerIllustration } from "./_components/LayerIllustration";
import { groups, guide, slugs } from "./_lib/catalog";

const name = "Free GIS & survey tools";
const description =
  "Open GeoTIFF, KML, KMZ and GeoJSON maps, convert GIS files, calculate distances and plan surveys. All tools run in your browser without uploads or sign-up.";
export const metadata = metadataFor(
  "Free Online GIS Tools, Map Viewers & Survey Calculators",
  description,
);

export default function Tools() {
  const tools = slugs.map((slug) => {
    const { name, description, keywords, group } = guide(slug);
    return {
      slug,
      name,
      description,
      keywords,
      group,
      icon: <Icon slug={slug} />,
    };
  });
  return (
    <div className="mx-auto max-w-7xl px-4 pt-6 sm:px-6 sm:pt-9 lg:px-8">
      <JsonLd
        data={{
          "@type": "CollectionPage",
          name,
          description,
          url: `${site}/tools`,
          mainEntity: {
            "@type": "ItemList",
            numberOfItems: tools.length,
            itemListElement: tools.map(({ slug, name }, i) => ({
              "@type": "ListItem",
              position: i + 1,
              name,
              url: `${site}/tools/${slug}`,
            })),
          },
        }}
      />
      <Directory
        tools={tools}
        groups={groups}
        name={name}
        illustration={<LayerIllustration />}
      />
      <section
        aria-label="Working with your files"
        className="mt-12 grid gap-6 text-sm leading-6 text-slate-600 md:grid-cols-3"
      >
        <div>
          <h2 className="mb-2 font-display text-lg font-medium text-slate-900">
            Where do my files go?
          </h2>
          <p>
            Your files stay on your device. The default map uses a grid and
            country outlines stored in your browser. If you choose Streets or
            Satellite, your browser asks Mapbox for map tiles covering the area
            you’re viewing.
          </p>
        </div>
        <div>
          <h2 className="mb-2 font-display text-lg font-medium text-slate-900">
            Can I reopen a result?
          </h2>
          <p>
            Open History to find recent results. Reloading the tab or leaving
            the tools clears them unless you choose “Remember on this device”.
            Download a copy of anything you want to keep.
          </p>
        </div>
        <div>
          <h2 className="mb-2 font-display text-lg font-medium text-slate-900">
            Can I convert between formats?
          </h2>
          <p>
            Choose your file’s format and the format you need. Some conversions
            take two steps. For GPX to KML, convert the GPX to GeoJSON first,
            then open the result in the KML converter. Each step accepts up to
            12 MB.
          </p>
        </div>
      </section>
      <ProductLink />
    </div>
  );
}
