// Ship the notices with the tools, keeping them out of the client bundle.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const packages = [
  "@mapbox/polyline",
  "@placemarkio/tokml",
  "@terraformer/wkt",
  "@tmcw/togeojson",
  "@turf/area",
  "@turf/boolean-point-in-polygon",
  "@turf/length",
  "@turf/simplify",
  "@xmldom/xmldom",
  "daisyui",
  "fflate",
  "geotiff",
  "maplibre-gl",
  "papaparse",
  "proj4",
  "shpjs",
  "topojson-client",
  "topojson-server",
  "world-atlas",
];

function notice(name) {
  const dir = join("node_modules", name);
  const { version } = JSON.parse(
    readFileSync(join(dir, "package.json"), "utf8"),
  );
  const file = readdirSync(dir).find((entry) =>
    /^license(\.txt|\.md)?$/i.test(entry),
  );
  let license;
  if (name === "@terraformer/wkt") {
    // The published package includes its copyright header but omits its MIT text.
    const source = readFileSync(join(dir, "dist/t-wkt.esm.js"), "utf8");
    const copyright = source.match(/Copyright .+/)[0];
    license = readFileSync("node_modules/@turf/area/LICENSE", "utf8").replace(
      /Copyright .+/,
      copyright,
    );
  } else {
    license = readFileSync(join(dir, file), "utf8");
  }
  return [`${name} ${version}`, license.trim()].join("\n\n");
}

mkdirSync("public/tools", { recursive: true });
writeFileSync(
  "public/tools/notices.txt",
  `${packages.map(notice).join("\n\n---\n\n")}\n`,
);
