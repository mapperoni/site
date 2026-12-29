import { MagnifyingGlassIcon, MapPinIcon } from "@heroicons/react/20/solid";
import { useEffect, useRef, useState } from "react";
import type { Place } from "../_lib/raster/places-worker";
import type { PreviewMap } from "./MapCanvas";

export function PlaceSearch({ map }: { map: PreviewMap }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Place[]>([]);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  const worker = useRef<Worker | null>(null);
  useEffect(() => () => worker.current?.terminate(), []);

  function go(center: [number, number], zoom: number, name: string) {
    map.jumpTo({ center, zoom });
    setResults([]);
    setMessage("");
    setQuery(name);
  }

  function search() {
    const input = query.trim();
    const pair = input.split(/(?:\s*,\s*|\s+)/);
    if (
      pair.length === 2 &&
      pair.every((part) => part && Number.isFinite(Number(part)))
    ) {
      const [lat, lng] = pair.map(Number);
      if (Math.abs(lat) > 85.051128 || Math.abs(lng) > 180)
        return setMessage(
          "Use a latitude within ±85.05° and longitude within ±180°.",
        );
      return go([lng, lat], 16, input);
    }
    if (input.length < 2)
      return setMessage(
        "Enter at least two letters or a latitude and longitude.",
      );
    function unavailable() {
      setMessage("Could not load places. Try latitude, longitude instead.");
      worker.current?.terminate();
      worker.current = null;
      setBusy(false);
    }
    setBusy(true);
    try {
      worker.current ??= new Worker(
        new URL("../_lib/raster/places-worker.ts", import.meta.url),
        { type: "module" },
      );
      worker.current.onerror = unavailable;
      worker.current.onmessage = ({
        data: matches,
      }: MessageEvent<Place[] | null>) => {
        setBusy(false);
        if (!matches) return unavailable();
        if (matches.length === 1)
          return go(matches[0].center, 13, matches[0].name);
        setResults(matches);
        setMessage(
          matches.length
            ? ""
            : "No matching towns or cities. Try another spelling or enter latitude, longitude.",
        );
      };
      worker.current.postMessage(input);
    } catch {
      unavailable();
    }
  }

  return (
    <div className="min-w-0 grow">
      <div className="flex items-center gap-2">
        <input
          type="search"
          aria-label="Find a city or coordinates"
          autoComplete="off"
          className="input w-full"
          placeholder="City or lat, lon"
          value={query}
          disabled={busy}
          onChange={(e) => {
            setQuery(e.target.value);
            setMessage("");
            setResults([]);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              search();
            }
          }}
        />
        <button
          type="button"
          className="btn btn-neutral btn-outline"
          disabled={busy}
          onClick={search}
        >
          <MagnifyingGlassIcon className="size-5" />
          Find
        </button>
      </div>
      {message && (
        <p role="status" className="my-1 text-amber-900">
          {message}
        </p>
      )}
      {results.length > 0 && (
        <ul
          aria-label="Matching places"
          className="mt-1 max-h-32 overflow-y-auto rounded-md border border-slate-200"
        >
          {results.map((p) => (
            <li key={p.center.join()}>
              <button
                type="button"
                className="w-full cursor-pointer px-3 py-2 text-left hover:bg-emerald-50"
                onClick={() => go(p.center, 13, p.name)}
              >
                <MapPinIcon className="inline size-4" /> {p.name}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
