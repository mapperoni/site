import { samples } from "../_lib/examples";
import { type FileSlug, inputDetails } from "../_lib/workspace";

// Keep the downloadable inputs identical to the examples run by the worker.
// These small, bundled fixtures work even with JavaScript disabled.
export function SampleDownloads({ slug }: { slug: FileSlug }) {
  const details = inputDetails(slug);
  return (
    <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
      {samples(slug).map((source, i) => {
        const { label, accept } = details[i];
        const extension = accept.split(",")[0];
        const name =
          details.length > 1
            ? slug === "merge-geojson"
              ? `GeoJSON ${i + 1}`
              : label
            : extension.slice(1).toUpperCase();
        const bytes = Buffer.from(
          typeof source === "string"
            ? new TextEncoder().encode(source)
            : new Uint8Array(source),
        );
        return (
          <a
            key={name}
            className="font-medium text-emerald-800 underline underline-offset-2"
            download={`mapperoni-${slug}-${i + 1}${extension}`}
            href={`data:application/octet-stream;base64,${bytes.toString("base64")}`}
          >
            Download sample {name}
          </a>
        );
      })}
    </div>
  );
}
