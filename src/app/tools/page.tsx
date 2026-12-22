import { CopyButton } from "./_components/Actions";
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
  "Open KML, KMZ and GeoJSON maps, convert GIS files, calculate distances and plan surveys. All tools run in your browser without uploads or sign-up.";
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
            Your browser processes files and coordinates on this device. By
            default, previews use bundled country outlines and a grid. Panning
            and zooming stay local unless you choose Streets or Satellite, which
            request the visible area from Mapbox.
          </p>
        </div>
        <div>
          <h2 className="mb-2 font-display text-lg font-medium text-slate-900">
            Can I reopen a result?
          </h2>
          <p>
            Open History to preview, reuse or download recent results. They last
            until you leave the tools or reload the tab. Choose “Remember on
            this device” to keep them in this browser. Download important files
            for safekeeping.
          </p>
        </div>
        <div>
          <h2 className="mb-2 font-display text-lg font-medium text-slate-900">
            Can I convert between formats?
          </h2>
          <p>
            Choose the input and output in the format picker. For a two-step
            conversion such as GPX to KML, open the GeoJSON result in the
            suggested tool. Each step accepts up to 12 MB of input.
          </p>
        </div>
      </section>
      <div className="mt-6">
        <CopyButton text={`${site}/tools`} label="Copy directory link" />
      </div>
      <ProductLink />
    </div>
  );
}
