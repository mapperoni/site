import { parseZip } from "shpjs";

export type Place = { name: string; center: [number, number] };
type Entry = { place: Place; keys: string[]; population: number };

function normalize(value: string) {
  return value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[.,-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

// Public-domain Natural Earth populated places, unmodified from
// https://naturalearth.s3.amazonaws.com/10m_cultural/ne_10m_populated_places_simple.zip
// Fetch only this bundled asset. Never pass a query or user file to shpjs.
async function readPlaces() {
  const response = await fetch("/tools/ne_10m_populated_places_simple.zip");
  if (!response.ok) throw new Error("Places unavailable");
  const cities = await parseZip(await response.arrayBuffer());
  if (Array.isArray(cities)) throw new Error("Expected one set of cities");
  const entries: Entry[] = [];
  for (const { properties: p, geometry } of cities.features) {
    if (!p || geometry.type !== "Point") continue;
    const [lng, lat] = geometry.coordinates;
    if (Math.abs(lat) > 85.051128) continue;
    const name = [
      ...new Set([p.name, p.adm1name, p.adm0name].filter(Boolean)),
    ].join(", ");
    const keys = [
      name,
      p.name,
      p.nameascii,
      p.namealt,
      `${p.name} ${p.adm0name}`,
    ]
      .filter(Boolean)
      .map(normalize);
    entries.push({
      place: { name, center: [lng, lat] },
      keys,
      population: p.pop_max,
    });
  }
  return entries.sort((a, b) => b.population - a.population);
}

let entries: Entry[] | undefined;
self.onmessage = async ({ data }: MessageEvent<string>) => {
  try {
    entries ??= await readPlaces();
    const query = normalize(data);
    const matches = entries
      .filter(({ keys }) => query && keys.some((key) => key.startsWith(query)))
      .sort(
        (a, b) =>
          Number(b.keys.includes(query)) - Number(a.keys.includes(query)),
      )
      .slice(0, 5)
      .map((entry) => entry.place);
    self.postMessage(matches);
  } catch {
    self.postMessage(null);
  }
};
