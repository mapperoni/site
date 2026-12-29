"use client";

import {
  ArrowDownTrayIcon,
  ArrowsPointingInIcon,
  ArrowsPointingOutIcon,
  MagnifyingGlassMinusIcon,
  MagnifyingGlassPlusIcon,
  ViewfinderCircleIcon,
} from "@heroicons/react/20/solid";
import type { FeatureCollection, Geometry, MultiLineString } from "geojson";
import type { Map as HostedMap, LayerSpecification } from "mapbox-gl";
import * as maplibregl from "maplibre-gl";
import {
  type ReactNode,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Topology } from "topojson-specification";
import countries from "world-atlas/countries-110m.json";
import {
  bareGeometry,
  type Collection,
  cameraExtent,
  extent,
} from "../_lib/geojson";
import { countryOutlines } from "../_lib/outlines";
import { CopyButton, downloadBlob } from "./Actions";
import { ExtentDiagram } from "./ExtentDiagram";
import { useHistory } from "./History";

import "maplibre-gl/dist/maplibre-gl.css";
import "mapbox-gl/dist/mapbox-gl.css";

maplibregl.setWorkerUrl(
  new URL(
    "maplibre-gl/dist/maplibre-gl-worker.mjs",
    import.meta.url,
  ).toString(),
);

// Small local GeoJSON sources do not need a worker per CPU core.
maplibregl.setWorkerCount(Math.min(maplibregl.getWorkerCount(), 2));
const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN;
const styles = {
  Streets: "mapbox://styles/mapbox/streets-v12",
  Satellite: "mapbox://styles/mapbox/satellite-streets-v12",
};
type Basemap = "Default" | keyof typeof styles;
export type PreviewMap = maplibregl.Map | HostedMap;
function overlay(map: PreviewMap, id: string) {
  return map instanceof maplibregl.Map
    ? map.getSource<maplibregl.GeoJSONSource>(id)
    : map.getSource<import("mapbox-gl").GeoJSONSource>(id);
}
const world = countryOutlines(countries as unknown as Topology);
const interactiveLayers = ["points", "paths", "edges", "areas"];
const selected: maplibregl.ExpressionSpecification = [
  "boolean",
  ["feature-state", "selected"],
  false,
];

function shapesFor(data: Collection) {
  // Only geometry and a local row number enter either renderer.
  const shapes: FeatureCollection<Geometry> = {
    type: "FeatureCollection",
    features: [],
  };
  data.features.forEach((row, id) => {
    const geometry = bareGeometry(row.geometry);
    if (geometry)
      shapes.features.push({ type: "Feature", id, geometry, properties: {} });
  });
  return shapes;
}

const empty: FeatureCollection = { type: "FeatureCollection", features: [] };

function localStyle(): maplibregl.StyleSpecification {
  return {
    version: 8,
    sources: {
      world: { type: "geojson", data: world, maxzoom: 4 },
      grid: {
        type: "geojson",
        data: { type: "FeatureCollection", features: [] },
      },
      shapes: { type: "geojson", data: empty, maxzoom: 21 },
      original: { type: "geojson", data: empty, maxzoom: 21 },
    },
    layers: [
      {
        id: "background",
        type: "background",
        paint: { "background-color": "#e0eff7" },
      },
      {
        id: "land",
        type: "fill",
        source: "world",
        paint: { "fill-color": "#f8faf7" },
      },
      {
        id: "boundaries",
        type: "line",
        source: "world",
        paint: { "line-color": "#bacbce", "line-width": 0.8 },
      },
      {
        id: "graticule",
        type: "line",
        source: "grid",
        paint: {
          "line-color": "#86a3ae",
          "line-width": 0.7,
          "line-opacity": 0.32,
        },
      },
      {
        id: "areas",
        type: "fill",
        source: "shapes",
        filter: ["==", "$type", "Polygon"],
        paint: {
          "fill-color": ["case", selected, "#7c3aed", "#10b981"],
          "fill-opacity": ["case", selected, 0.4, 0.27],
        },
      },
      {
        id: "original-outline",
        type: "line",
        source: "original",
        filter: ["!=", "$type", "Point"],
        paint: {
          "line-color": "#7c3aed",
          "line-width": 2.5,
          "line-dasharray": [3, 1.5],
        },
      },
      {
        id: "edges",
        type: "line",
        source: "shapes",
        filter: ["==", "$type", "Polygon"],
        paint: {
          "line-color": ["case", selected, "#6d28d9", "#047857"],
          "line-width": ["case", selected, 3, 2],
        },
      },
      {
        id: "paths",
        type: "line",
        source: "shapes",
        filter: ["==", "$type", "LineString"],
        layout: { "line-join": "round", "line-cap": "round" },
        paint: {
          "line-color": ["case", selected, "#6d28d9", "#0369a1"],
          "line-width": ["case", selected, 5, 3.5],
        },
      },
      {
        id: "points",
        type: "circle",
        source: "shapes",
        filter: ["==", "$type", "Point"],
        paint: {
          "circle-color": ["case", selected, "#6d28d9", "#dc4d24"],
          "circle-radius": ["case", selected, 9, 6],
          "circle-stroke-color": "#ffffff",
          "circle-stroke-width": 2,
        },
      },
      {
        id: "original-points",
        type: "circle",
        source: "original",
        filter: ["==", "$type", "Point"],
        paint: {
          "circle-color": "#7c3aed",
          "circle-radius": 4.5,
          "circle-stroke-color": "#fff",
          "circle-stroke-width": 1.5,
        },
      },
    ],
  };
}

// A sparse local coordinate grid gives context even at street-level zooms,
// where the bundled outlines contain little detail.
function updateGrid(map: maplibregl.Map) {
  const bounds = map.getBounds();
  const lines: MultiLineString = { type: "MultiLineString", coordinates: [] };
  const west = bounds.getWest();
  const east = bounds.getEast();
  const south = Math.max(-85.0511, bounds.getSouth());
  const north = Math.min(85.0511, bounds.getNorth());
  const interval = Math.max(Math.min(east - west, 360), north - south) / 7;
  if (interval <= 0) return;
  const base = 10 ** Math.floor(Math.log10(interval));
  const step = (interval / base < 2 ? 2 : interval / base < 5 ? 5 : 10) * base;
  // Draw each visible side of the date line within the GeoJSON longitude range.
  for (const shift of [0, -360, 360]) {
    const left = Math.max(-180, west + shift);
    const right = Math.min(180, east + shift);
    if (left >= right) continue;
    for (let x = Math.ceil(left / step) * step; x < right; x += step)
      lines.coordinates.push([
        [x, south],
        [x, north],
      ]);
    for (let y = Math.ceil(south / step) * step; y < north; y += step)
      lines.coordinates.push([
        [left, y],
        [right, y],
      ]);
  }
  (map.getSource("grid") as maplibregl.GeoJSONSource).setData({
    type: "Feature",
    properties: {},
    geometry: lines,
  });
}

function fit(map: PreviewMap, data: Collection, focus = false) {
  const box = cameraExtent(data);
  if (!box.count) return;
  map.setRenderWorldCopies(box.east > 180 || box.west === 180);
  const north = Math.max(-85.0511, Math.min(85.0511, box.north));
  const south = Math.max(-85.0511, Math.min(85.0511, box.south));
  if (box.east === box.west && north === south) {
    map.jumpTo({
      center: [box.west, north],
      zoom: focus ? Math.max(14, map.getZoom()) : 12,
    });
  } else {
    map.fitBounds(
      [
        [box.west, south],
        [box.east, north],
      ],
      {
        padding: { top: 64, bottom: 64, left: 32, right: 32 },
        maxZoom: 22,
        duration: 0,
      },
    );
  }
}

export type Selection = { index: number; zoom: boolean };

type MapProps = {
  data: Collection;
  originals?: Geometry[];
  children?: ReactNode;
  selection?: Selection;
  onPick?: (index?: number) => void;
  raster?: {
    layer: (map: PreviewMap) => ReactNode;
    toolbar: (map: PreviewMap) => ReactNode;
    fit: (map: PreviewMap) => void;
    fallback: ReactNode;
    composite?: (map: PreviewMap) => HTMLCanvasElement;
  };
};

export default function MapCanvas(props: MapProps) {
  const [failed, setFailed] = useState(false);
  const unavailable = useCallback(() => setFailed(true), []);
  const box = useMemo(() => extent(props.data), [props.data]);
  const limit = 85.05112878;
  const beyond = !!box.count && (box.south > limit || box.north < -limit);
  const clipped = box.south < -limit || box.north > limit;
  if (failed && props.raster) return props.raster.fallback;
  if (failed || beyond)
    return (
      <div className="bg-slate-50 p-4 text-sm text-slate-700">
        <p role="status" className="text-center">
          {beyond
            ? "This area is outside the map’s latitude range of ±85.05°."
            : "The interactive map needs WebGL."}{" "}
          {props.onPick
            ? "Select a row in the table to inspect its details."
            : "You can still copy or download the result."}
        </p>
        <ExtentDiagram box={box} />
        <div className="[&>aside]:static [&>aside]:w-full [&>aside]:max-h-64 [&>aside]:shadow-none">
          {props.children}
        </div>
      </div>
    );
  return (
    <>
      <InteractiveMap {...props} unavailable={unavailable} />
      {clipped && (
        <p className="border-t border-amber-200 bg-amber-50 px-5 py-3 text-sm text-amber-900">
          The map stops at ±85.05° latitude. The GeoJSON includes all
          coordinates.
        </p>
      )}
      {props.originals && (
        <p className="border-t border-slate-200 px-4 py-3 text-xs leading-5 text-slate-600">
          {props.data.features[0].geometry?.type === "Point"
            ? "All the coordinates fall on a single point."
            : props.data.features[0].geometry?.type === "LineString"
              ? "All the points have the same latitude or longitude, so the bounding box is a line."
              : "The green rectangle marks the bounding box."}{" "}
          Source shapes appear in purple. The GeoJSON contains only the extent.
        </p>
      )}
    </>
  );
}

function InteractiveMap({
  data,
  selection,
  onPick,
  originals,
  children,
  raster,
  unavailable,
}: MapProps & { unavailable: () => void }) {
  const { save } = useHistory();
  const stage = useRef<HTMLDivElement>(null);
  const expandButton = useRef<HTMLButtonElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [expanded, setExpanded] = useState(false);
  const [showOriginal, setShowOriginal] = useState(true);
  const instance = useRef<PreviewMap | null>(null);
  // An effect can reconnect with the previous render's state. Apply changes
  // only to the current instance after its own style has loaded.
  const [readyMap, setReadyMap] = useState<PreviewMap | null>(null);
  const [exportError, setExportError] = useState(false);
  const [drawn, setDrawn] = useState(false);
  const [basemap, setBasemap] = useState<Basemap>("Default");
  const hosted = basemap !== "Default";
  const rasterMode = !!raster;
  const [mapError, setMapError] = useState(false);
  const camera = useRef<{
    center: [number, number];
    zoom: number;
    renderWorldCopies: boolean;
  } | null>(null);
  const [center, setCenter] = useState("");

  useEffect(() => {
    const frame = stage.current;
    if (!expanded || !frame) return;
    // Keep the same WebGL context and camera when enlarging the workspace.
    // Isolate it for keyboard users as well as pointer users.
    const hidden: HTMLElement[] = [];
    for (
      let node: HTMLElement = frame;
      node.parentElement && node !== document.body;
      node = node.parentElement
    ) {
      for (const sibling of node.parentElement.children) {
        if (
          sibling instanceof HTMLElement &&
          sibling !== node &&
          !sibling.inert
        ) {
          sibling.inert = true;
          hidden.push(sibling);
        }
      }
    }
    function onEscape(event: KeyboardEvent) {
      if (event.key === "Escape") setExpanded(false);
    }
    window.addEventListener("keydown", onEscape);
    const button = expandButton.current;
    button?.focus({ preventScroll: true });
    return () => {
      window.removeEventListener("keydown", onEscape);
      for (const el of hidden) el.inert = false;
      button?.focus({ preventScroll: true });
    };
  }, [expanded]);

  useEffect(() => {
    if (hosted) return;
    const container = host.current;
    if (!container) return;
    setReadyMap(null);
    setDrawn(false);
    let map: maplibregl.Map;
    try {
      map = new maplibregl.Map({
        container,
        style: localStyle(),
        attributionControl: false,
        canvasContextAttributes: {
          preserveDrawingBuffer: true,
          antialias: true,
        },
        renderWorldCopies: false,
        dragRotate: false,
        touchPitch: false,
        scrollZoom: false,
      });
    } catch {
      return unavailable();
    }
    instance.current = map;
    map.touchZoomRotate.disableRotation();
    if (rasterMode) map.keyboard.disableRotation();
    map.addControl(
      new maplibregl.ScaleControl({ maxWidth: 74 }),
      "bottom-left",
    );
    map.once("error", unavailable);
    map.once("webglcontextlost", unavailable);
    const timer = window.setTimeout(unavailable, 20_000);
    const observer = new ResizeObserver(() => map.resize());
    observer.observe(container);

    map.once("load", () => {
      if (instance.current !== map) return;
      function updateViewport() {
        const { lat, lng } = map.getCenter().wrap();
        setCenter(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
        updateGrid(map);
      }
      updateViewport();
      map.on("moveend", updateViewport);
      function hit(point: maplibregl.Point) {
        return map.queryRenderedFeatures(
          [
            [point.x - 4, point.y - 4],
            [point.x + 4, point.y + 4],
          ],
          { layers: interactiveLayers },
        )[0]?.id;
      }
      if (onPick) {
        map.on("mousemove", (e) => {
          map.getCanvas().style.cursor = hit(e.point) == null ? "" : "pointer";
        });
        map.on("click", (e) => {
          const id = hit(e.point);
          onPick(typeof id === "number" ? id : undefined);
        });
      }
      window.clearTimeout(timer);
      setReadyMap(map);
    });

    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
      instance.current = null;
      // MapLibre deliberately loses the old context during remove(). Its
      // asynchronous event must not hide a replacement map.
      map.off("webglcontextlost", unavailable);
      map.off("error", unavailable);
      map.remove();
    };
  }, [hosted, onPick, rasterMode, unavailable]);

  // The first hosted view creates one billable map. Subsequent style
  // changes reuse it until the visitor explicitly returns to Default.
  const firstStyle = useRef<keyof typeof styles>("Streets");
  const changeStyle = useRef<(style: keyof typeof styles) => void>(undefined);
  function chooseMap(next: Basemap) {
    if (next === basemap) return;
    const map = instance.current;
    if (map)
      camera.current = {
        center: map.getCenter().toArray(),
        zoom: map.getZoom(),
        renderWorldCopies: !!map.getRenderWorldCopies(),
      };
    setMapError(false);
    setReadyMap(null);
    setBasemap(next);
    if (next !== "Default") {
      firstStyle.current = next;
      if (hosted) changeStyle.current?.(next);
    }
  }

  useEffect(() => {
    const container = host.current;
    if (!hosted || !container || !token) return;
    let cancelled = false;
    let current: HostedMap | undefined;
    let timer: number;
    function fallback() {
      if (cancelled) return;
      setMapError(true);
      setReadyMap(null);
      setBasemap("Default");
    }
    async function open(container: HTMLDivElement) {
      const { default: gl } = await import("mapbox-gl");
      if (cancelled) return;
      const map = new gl.Map({
        container,
        accessToken: token,
        style: styles[firstStyle.current],
        ...(rasterMode ? { projection: "mercator" as const } : {}),
        ...camera.current,
        dragRotate: false,
        touchPitch: false,
        scrollZoom: false,
      });
      current = map;
      instance.current = map;
      map.touchZoomRotate.disableRotation();
      if (rasterMode) map.keyboard.disableRotation();
      map.on("error", ({ error }) => {
        // Avoid logging request URLs, which contain the public token.
        console.warn("Mapbox preview failed", error.message.split("?")[0]);
        fallback();
      });
      map.on("webglcontextlost", fallback);
      changeStyle.current = (style) => {
        timer = window.setTimeout(fallback, 20000);
        try {
          map.setStyle(styles[style], {
            diff: false,
            localFontFamily: undefined,
            localIdeographFontFamily: undefined,
          });
        } catch {
          fallback();
        }
      };
      map.on("style.load", () => {
        if (cancelled) return;
        try {
          for (const id of ["shapes", "original"])
            map.addSource(id, { type: "geojson", data: empty, maxzoom: 21 });
          for (const layer of localStyle().layers) {
            if (
              "source" in layer &&
              (layer.source === "shapes" || layer.source === "original")
            )
              map.addLayer(layer as LayerSpecification);
          }
          window.clearTimeout(timer);
          setReadyMap(map);
        } catch {
          fallback();
        }
      });
      function updateCenter() {
        const { lat, lng } = map.getCenter().wrap();
        setCenter(`${lat.toFixed(6)}, ${lng.toFixed(6)}`);
      }
      updateCenter();
      map.on("moveend", updateCenter);
      if (onPick) {
        function hit({ x, y }: { x: number; y: number }) {
          if (!map.getLayer("points")) return;
          return map.queryRenderedFeatures(
            [
              [x - 4, y - 4],
              [x + 4, y + 4],
            ],
            { layers: interactiveLayers },
          )[0]?.id;
        }
        map.on("mousemove", (e) => {
          map.getCanvas().style.cursor = hit(e.point) == null ? "" : "pointer";
        });
        map.on("click", (e) => {
          const id = hit(e.point);
          onPick?.(typeof id === "number" ? id : undefined);
        });
      }
    }
    timer = window.setTimeout(fallback, 20000);
    open(container).catch(fallback);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      changeStyle.current = undefined;
      instance.current = null;
      current?.remove();
    };
  }, [hosted, onPick, rasterMode]);

  useEffect(() => {
    const map = readyMap;
    if (!map || map !== instance.current) return;
    setDrawn(false);
    map.removeFeatureState({ source: "shapes" });
    overlay(map, "shapes")?.setData(rasterMode ? empty : shapesFor(data));
    if (camera.current) {
      map.setRenderWorldCopies(camera.current.renderWorldCopies);
      map.jumpTo(camera.current);
      camera.current = null;
    } else fit(map, data);
    // Source tiling runs in a worker. Wait for its first complete render
    // before allowing the user to save an image of this dataset.
    function rendered() {
      setDrawn(true);
    }
    if (!(map instanceof maplibregl.Map)) return;
    map.once("idle", rendered);
    return () => {
      map.off("idle", rendered);
    };
  }, [data, readyMap, rasterMode]);

  useEffect(() => {
    const map = readyMap;
    if (!map || map !== instance.current) return;
    overlay(map, "original")?.setData(
      originals?.length
        ? {
            type: "Feature",
            properties: {},
            geometry: { type: "GeometryCollection", geometries: originals },
          }
        : empty,
    );
  }, [originals, readyMap]);

  useEffect(() => {
    const map = readyMap;
    if (!map || map !== instance.current) return;
    const visibility = showOriginal ? "visible" : "none";
    if (!originals) return;
    // Both renderers support visibility, with different generic overloads.
    const layers: {
      setLayoutProperty(
        id: string,
        key: "visibility",
        value: "visible" | "none",
      ): unknown;
    } = map;
    for (const layer of ["original-outline", "original-points"])
      layers.setLayoutProperty(layer, "visibility", visibility);
  }, [showOriginal, readyMap, originals]);

  useEffect(() => {
    const map = readyMap;
    if (!map || map !== instance.current) return;
    if (expanded) map.scrollZoom.enable();
    else map.scrollZoom.disable();
  }, [expanded, readyMap]);

  useEffect(() => {
    const map = readyMap;
    if (!map || map !== instance.current || !selection) return;
    const feature = data.features[selection.index];
    if (!feature?.geometry) return;
    const target = { source: "shapes", id: selection.index };
    map.setFeatureState(target, { selected: true });
    if (selection.zoom)
      fit(map, { type: "FeatureCollection", features: [feature] }, true);
    return () => {
      if (instance.current === map && overlay(map, "shapes"))
        map.removeFeatureState(target, "selected");
    };
  }, [selection, readyMap, data]);

  function download() {
    const map = readyMap;
    if (!map || map !== instance.current) return;
    setExportError(false);
    const canvas = raster?.composite?.(map) ?? map.getCanvas();
    canvas.toBlob((blob) => {
      if (!blob) return setExportError(true);
      downloadBlob(blob, "map.png");
      save(blob, "map.png");
    });
  }

  return (
    <div
      ref={stage}
      data-expanded={expanded || undefined}
      className="map-stage group/map min-w-0 text-sm text-slate-700"
    >
      <div className="map-surface relative overflow-hidden bg-slate-100">
        <div ref={host} className="size-full" />
        {readyMap && raster?.layer(readyMap)}
        {token?.startsWith("pk.") && (
          <fieldset
            aria-label="Basemap"
            className="absolute top-36 right-2 z-10 flex flex-col gap-2 sm:right-3"
          >
            {(["Default", "Streets", "Satellite"] as const).map((name) => (
              <button
                type="button"
                key={name}
                aria-pressed={basemap === name}
                disabled={!readyMap && name !== "Default"}
                onClick={() => chooseMap(name)}
                className="group/thumb flex h-[clamp(44px,9dvh,64px)] w-16 cursor-pointer flex-col overflow-hidden rounded-lg border-2 border-white bg-white shadow-md ring-1 ring-black/15 transition hover:ring-2 hover:ring-emerald-600 disabled:cursor-wait aria-pressed:ring-2 aria-pressed:ring-emerald-700 sm:w-[4.5rem]"
              >
                <span
                  aria-hidden="true"
                  className="w-full grow bg-cover bg-center"
                  style={{
                    backgroundImage: `url(/images/tools/${name.toLowerCase()}.svg)`,
                  }}
                />
                <span className="w-full text-center text-[11px] leading-5 font-semibold text-slate-800 group-aria-pressed/thumb:bg-emerald-700 group-aria-pressed/thumb:text-white sm:text-xs sm:leading-5">
                  {name}
                </span>
              </button>
            ))}
          </fieldset>
        )}
        {readyMap ? (
          <>
            <svg
              aria-hidden="true"
              viewBox="0 0 28 28"
              className="pointer-events-none absolute top-1/2 left-1/2 size-7 -translate-1/2 opacity-0 drop-shadow-[0_0_1px_white] group-focus-within/map:opacity-100 group-hover/map:opacity-100 group-active/map:opacity-100"
            >
              <path
                d="M14 0v8m0 12v8M0 14h8m12 0h8"
                stroke="currentColor"
                strokeWidth="1.5"
              />
            </svg>
            <div className="absolute top-3 left-2 flex gap-1.5 sm:left-3 sm:gap-2">
              <button
                type="button"
                className="btn btn-sm bg-white"
                onClick={() => {
                  if (raster) raster.fit(readyMap);
                  else fit(readyMap, data);
                }}
              >
                <ViewfinderCircleIcon className="hidden size-4 min-[360px]:block" />
                Fit all
              </button>
              {!hosted && (!raster || raster.composite) && (
                <button
                  type="button"
                  className="btn btn-sm bg-white"
                  disabled={!drawn}
                  onClick={download}
                >
                  <ArrowDownTrayIcon className="hidden size-4 min-[360px]:block" />
                  Save PNG
                </button>
              )}
            </div>
            <div className="absolute top-3 right-2 flex flex-col items-end gap-2 sm:right-3">
              <button
                type="button"
                ref={expandButton}
                aria-label={expanded ? "Exit expanded map" : "Expand map"}
                title={expanded ? "Exit expanded map (Esc)" : "Expand map"}
                className="btn btn-sm bg-white max-sm:btn-square"
                onClick={() => setExpanded(!expanded)}
              >
                {expanded ? (
                  <ArrowsPointingInIcon className="size-4" />
                ) : (
                  <ArrowsPointingOutIcon className="size-4" />
                )}
                <span className="hidden sm:block">
                  {expanded ? "Exit" : "Expand"}
                </span>
              </button>
              <button
                type="button"
                aria-label="Zoom in"
                className="btn btn-square bg-white"
                onClick={() => readyMap.zoomIn({ duration: 0 })}
              >
                <MagnifyingGlassPlusIcon className="size-5" />
              </button>
              <button
                type="button"
                aria-label="Zoom out"
                className="btn btn-square bg-white"
                onClick={() => readyMap.zoomOut({ duration: 0 })}
              >
                <MagnifyingGlassMinusIcon className="size-5" />
              </button>
            </div>
            {!hosted && (
              <p className="pointer-events-none absolute right-2 bottom-2 rounded bg-white/85 px-1.5 py-0.5 text-[0.6875rem] text-slate-600 sm:text-xs">
                MapLibre GL · Natural Earth
              </p>
            )}
            {children}
            {exportError && (
              <p
                role="alert"
                className="absolute top-16 left-3 rounded bg-white p-2 text-sm text-red-800"
              >
                Your browser could not save the map.
              </p>
            )}
          </>
        ) : (
          <div
            role="status"
            className="absolute inset-0 grid place-items-center bg-slate-50 p-5 text-center text-sm text-slate-600"
          >
            Drawing your map…
          </div>
        )}
      </div>
      {readyMap && raster?.toolbar(readyMap)}
      {token?.startsWith("pk.") && (
        <p role="status" className="px-4 py-1.5 text-xs text-slate-600">
          {mapError
            ? "Mapbox couldn’t load. We switched back to the default map."
            : "When you use Streets or Satellite, Mapbox receives requests for the area you’re viewing."}
        </p>
      )}
      {readyMap && (
        <div className="flex flex-wrap items-center justify-between gap-x-5 gap-y-1 border-t border-slate-200 bg-white px-3 py-2 sm:px-4">
          {originals?.length ? (
            <label className="flex cursor-pointer items-center gap-2 text-sm font-medium text-violet-800">
              <input
                type="checkbox"
                className="checkbox checkbox-sm"
                checked={showOriginal}
                onChange={(e) => setShowOriginal(e.target.checked)}
              />
              Show source shapes
            </label>
          ) : null}
          <fieldset
            aria-label="Map center"
            className="flex min-w-0 flex-1 basis-64 items-center justify-between gap-1.5 text-xs sm:justify-end sm:gap-4"
          >
            <div className="min-w-0">
              <p className="font-medium text-slate-600">
                Map center · Lat, lon
              </p>
              <p className="select-all text-slate-900 tabular-nums sm:text-sm">
                {center}
              </p>
            </div>
            <CopyButton key={center} text={center} />
          </fieldset>
        </div>
      )}
    </div>
  );
}
