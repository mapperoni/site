"use client";

import {
  ArrowPathIcon,
  HandRaisedIcon,
  LockClosedIcon,
  LockOpenIcon,
  MapPinIcon,
  MinusIcon,
  PlusIcon,
  ScissorsIcon,
  ViewfinderCircleIcon,
} from "@heroicons/react/20/solid";
import {
  type PointerEvent,
  type ReactNode,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { Collection } from "../_lib/geojson";
import {
  mercator,
  type Placement,
  placementAffine,
  placementBounds,
  world,
} from "../_lib/raster/placement";
import type { Affine, Bounds, Preview } from "../_lib/raster/types";
import MapCanvas, { type PreviewMap } from "./MapCanvas";
import { PlaceSearch } from "./PlaceSearch";

type Props = {
  save?: ReactNode;
  preview: Preview;
  width: number;
  height: number;
  slug: string;
  onCrop: (bounds: Bounds) => void;
  onPlacement: (affine: Affine) => void;
};

function bitmap(preview: Preview) {
  const canvas = document.createElement("canvas");
  const { width, height, rgba } = preview;
  canvas.width = width;
  canvas.height = height;
  canvas
    .getContext("2d")
    ?.putImageData(
      new ImageData(new Uint8ClampedArray(rgba), width, height),
      0,
      0,
    );
  return canvas;
}

function StaticImage({ preview }: { preview: Preview }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    ref.current?.getContext("2d")?.drawImage(bitmap(preview), 0, 0);
  }, [preview]);
  return (
    <canvas
      ref={ref}
      aria-label="Image preview"
      width={preview.width}
      height={preview.height}
      className="mx-auto max-h-[65dvh] max-w-full object-contain"
    />
  );
}

function pixelSize(map: PreviewMap) {
  // Both renderers use 512 CSS pixels at zoom zero.
  return world / (512 * 2 ** map.getZoom());
}

function project(map: PreviewMap, [west, south, east, north]: Bounds) {
  const { x, y } = map.project([west, north]);
  const end = map.project([east, south]);
  return { x, y, w: end.x - x, h: end.y - y };
}

type LayerProps = {
  map: PreviewMap;
  preview: Preview;
  placement?: Placement;
  crop?: Bounds;
  width: number;
  height: number;
  opacity: number;
  editing: boolean;
  place: (next: Placement) => void;
  select: (next: Bounds) => void;
};

function outline(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
) {
  context.strokeStyle = "white";
  context.lineWidth = 4;
  context.strokeRect(x, y, width, height);
  context.strokeStyle = "#047857";
  context.lineWidth = 2;
  context.strokeRect(x, y, width, height);
}

function screenPlacement(
  map: PreviewMap,
  { x, y, scale, angle }: Placement,
  width: number,
  height: number,
) {
  const { lng, lat } = map.getCenter();
  const origin = mercator(lng, lat);
  const unit = pixelSize(map);
  const container = map.getContainer();
  return {
    cx: container.clientWidth / 2 + (x - origin.x) / unit,
    cy: container.clientHeight / 2 - (y - origin.y) / unit,
    w: (scale * width) / unit,
    h: (scale * height) / unit,
    angle: (angle * Math.PI) / 180,
  };
}

function RasterLayer({
  map,
  preview,
  placement,
  crop,
  width,
  height,
  opacity,
  editing,
  place,
  select,
}: LayerProps) {
  const ref = useRef<HTMLCanvasElement>(null);
  const handle = useRef<HTMLButtonElement>(null);
  const image = useMemo(() => bitmap(preview), [preview]);
  const [draft, setDraft] = useState<Bounds>();
  const selection = draft ?? crop;
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    start?: Placement;
    resize?: boolean;
  }>(null);

  useEffect(() => {
    const canvas = ref.current;
    const context = canvas?.getContext("2d");
    if (!canvas || !context) return;
    const render = () => {
      const base = map.getCanvas();
      if (canvas.width !== base.width) canvas.width = base.width;
      if (canvas.height !== base.height) canvas.height = base.height;
      context.setTransform(
        base.width / base.clientWidth,
        0,
        0,
        base.height / base.clientHeight,
        0,
        0,
      );
      context.clearRect(0, 0, base.clientWidth, base.clientHeight);
      context.save();
      context.globalAlpha = opacity / 100;
      if (placement) {
        const { cx, cy, w, h, angle } = screenPlacement(
          map,
          placement,
          width,
          height,
        );
        // Only the image and its corner handles intercept gestures. Leave
        // the rest of the map to the native pan and zoom handlers.
        if (handle.current) {
          const box = handle.current.style;
          box.width = `${w + 24}px`;
          box.height = `${h + 24}px`;
          box.transform =
            "translate(" +
            (cx - w / 2 - 12) +
            "px," +
            (cy - h / 2 - 12) +
            "px) rotate(" +
            angle +
            "rad)";
        }
        context.translate(cx, cy);
        context.rotate(angle);
        context.drawImage(image, -w / 2, -h / 2, w, h);
        if (editing) {
          context.globalAlpha = 1;
          outline(context, -w / 2, -h / 2, w, h);
          context.fillStyle = "white";
          for (const x of [-w / 2, w / 2])
            for (const y of [-h / 2, h / 2]) {
              context.beginPath();
              context.arc(x, y, 7, 0, 2 * Math.PI);
              context.fill();
              context.stroke();
            }
        }
      } else if (preview.bounds) {
        const { x, y, w, h } = project(map, preview.bounds);
        context.drawImage(image, x, y, w, h);
      }
      context.restore();
      if (selection) {
        const { x, y, w, h } = project(map, selection);
        context.fillStyle = "rgba(15,23,42,.42)";
        context.beginPath();
        context.rect(0, 0, base.clientWidth, base.clientHeight);
        context.rect(x, y, w, h);
        context.fill("evenodd");
        outline(context, x, y, w, h);
      }
    };
    render();
    const events: {
      on(name: "move" | "resize", listener: () => void): unknown;
      off(name: "move" | "resize", listener: () => void): unknown;
    } = map;
    events.on("move", render);
    events.on("resize", render);
    return () => {
      events.off("move", render);
      events.off("resize", render);
    };
  }, [
    map,
    image,
    preview,
    placement,
    width,
    height,
    selection,
    opacity,
    editing,
  ]);

  function pointer(event: PointerEvent<HTMLButtonElement>) {
    const rect = (ref.current ?? event.currentTarget).getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  function start(event: PointerEvent<HTMLButtonElement>) {
    if (!event.isPrimary || event.button !== 0) return;
    const { x, y } = pointer(event);
    event.currentTarget.setPointerCapture(event.pointerId);
    let resize = false;
    if (placement) {
      const { cx, cy, angle, w, h } = screenPlacement(
        map,
        placement,
        width,
        height,
      );
      const dx = (x - cx) * Math.cos(angle) + (y - cy) * Math.sin(angle);
      const dy = (y - cy) * Math.cos(angle) - (x - cx) * Math.sin(angle);
      resize = Math.hypot(Math.abs(dx) - w / 2, Math.abs(dy) - h / 2) < 16;
    }
    drag.current = { id: event.pointerId, x, y, start: placement, resize };
  }

  function move(event: PointerEvent<HTMLButtonElement>, done: boolean) {
    const from = drag.current;
    if (!from || from.id !== event.pointerId) return;
    const { x, y } = pointer(event);
    if (done) {
      drag.current = null;
      setDraft(undefined);
    }
    if (from.start) {
      const start = from.start;
      if (from.resize) {
        const { cx, cy } = screenPlacement(map, start, width, height);
        const ratio =
          Math.hypot(x - cx, y - cy) /
          Math.max(1, Math.hypot(from.x - cx, from.y - cy));
        place({ ...start, scale: start.scale * ratio });
      } else {
        const pixel = pixelSize(map);
        place({
          ...start,
          x: start.x + (x - from.x) * pixel,
          y: start.y - (y - from.y) * pixel,
        });
      }
    } else if (preview.bounds) {
      const a = map.unproject([from.x, from.y]);
      const b = map.unproject([x, y]);
      const [w, s, e, n] = preview.bounds;
      const bounds: Bounds = [
        Math.max(w, Math.min(a.lng, b.lng)),
        Math.max(s, Math.min(a.lat, b.lat)),
        Math.min(e, Math.max(a.lng, b.lng)),
        Math.min(n, Math.max(a.lat, b.lat)),
      ];
      if (bounds[0] < bounds[2] && bounds[1] < bounds[3]) {
        if (done) select(bounds);
        else setDraft(bounds);
      } else setDraft(undefined);
    }
  }

  return (
    <>
      <canvas
        ref={ref}
        aria-label="Image overlay"
        className="pointer-events-none absolute inset-0 size-full"
      />
      {editing && (
        <button
          type="button"
          ref={handle}
          tabIndex={-1}
          aria-label={
            placement
              ? "Drag image or resize at a corner"
              : "Draw crop rectangle"
          }
          className={
            placement
              ? "absolute left-0 top-0 touch-none cursor-move"
              : "absolute inset-0 touch-none cursor-crosshair"
          }
          onPointerDown={start}
          onPointerMove={(e) => move(e, false)}
          onPointerUp={(e) => move(e, true)}
          onPointerCancel={() => {
            drag.current = null;
            setDraft(undefined);
          }}
        />
      )}
    </>
  );
}

function Adjustment({
  name,
  value,
  min,
  max,
  step,
  unit,
  change,
  disabled = false,
}: {
  name: string;
  value: number;
  min: number;
  max: number;
  step: number;
  unit: string;
  change: (v: number) => void;
  disabled?: boolean;
}) {
  const [draft, setDraft] = useState<string>();
  return (
    <div className="grid grid-cols-[1fr_6.5rem] items-center gap-x-2 sm:grid-cols-[4.5rem_minmax(0,1fr)_6.5rem] sm:gap-4">
      <span className="font-medium">{name}</span>
      <input
        aria-label={name}
        type="range"
        className="max-sm:col-span-2 max-sm:row-start-2 h-10 w-full cursor-pointer accent-neutral disabled:opacity-50"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => {
          setDraft(undefined);
          change(e.target.valueAsNumber);
        }}
      />
      <label className="input flex w-full items-center gap-1 px-2">
        <input
          aria-label={`${name} value`}
          className="w-full text-right tabular-nums"
          type="number"
          min={min}
          max={max}
          step={step}
          disabled={disabled}
          value={draft ?? value}
          onChange={(e) => {
            const field = e.currentTarget;
            setDraft(field.value);
            if (field.value && field.validity.valid)
              change(field.valueAsNumber);
          }}
          onBlur={(e) => {
            const n = e.currentTarget.valueAsNumber;
            if (Number.isFinite(n) && n !== value)
              change(
                Number(
                  Math.min(
                    max,
                    Math.max(min, Math.round(n / step) * step),
                  ).toFixed(2),
                ),
              );
            setDraft(undefined);
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.currentTarget.blur();
          }}
        />
        <span>{unit}</span>
      </label>
    </div>
  );
}

export function RasterMap({
  save,
  preview,
  width,
  height,
  slug,
  onCrop,
  onPlacement,
}: Props) {
  const align = slug === "image-georeferencer";
  const cropping = slug === "geotiff-cropper";
  const [opacity, setOpacity] = useState(align ? 65 : 100);
  const [editing, setEditing] = useState(cropping);
  const [placement, setPlacement] = useState<Placement>();
  const [crop, setCrop] = useState<Bounds>();
  const { bounds } = preview;
  const data = useMemo<Collection>(() => {
    const [w, s, e, n] = bounds ?? [-180, -70, 180, 70];
    return {
      type: "FeatureCollection",
      features: [
        {
          type: "Feature",
          properties: {},
          geometry: {
            type: "LineString",
            coordinates: [
              [w, s],
              [e, n],
            ],
          },
        },
      ],
    };
  }, [bounds]);

  if (!bounds && !align) return <StaticImage preview={preview} />;

  function place(next: Placement) {
    if (next.scale <= 0 || !Number.isFinite(next.scale)) return;
    setPlacement(next);
    onPlacement(placementAffine(next, width, height));
  }

  function center(map: PreviewMap) {
    const { lng, lat } = map.getCenter();
    const container = map.getContainer();
    const scale =
      pixelSize(map) *
      Math.min(container.clientWidth / width, container.clientHeight / height) *
      0.55;
    place({ ...mercator(lng, lat), scale, angle: 0 });
    setEditing(true);
  }

  function select(next: Bounds) {
    setCrop(next);
    onCrop(next);
    setEditing(false);
  }

  function composite(map: PreviewMap) {
    const target = document.createElement("canvas");
    const base = map.getCanvas();
    target.width = base.width;
    target.height = base.height;
    const ctx = target.getContext("2d");
    if (!ctx || !bounds) return target;
    ctx.drawImage(base, 0, 0);
    const { x, y, w, h } = project(map, bounds);
    ctx.scale(base.width / base.clientWidth, base.height / base.clientHeight);
    ctx.globalAlpha = opacity / 100;
    ctx.drawImage(bitmap(preview), x, y, w, h);
    return target;
  }

  function fit(map: PreviewMap) {
    const box = placement ? placementBounds(placement, width, height) : bounds;
    if (box) map.fitBounds(box, { maxZoom: 22, padding: 48, duration: 0 });
    else map.jumpTo({ center: [0, 0], zoom: 0 });
  }

  function toolbar(map: PreviewMap) {
    return (
      <div className="group-data-expanded/map:max-h-[45dvh] space-y-2 overflow-y-auto border-t border-slate-200 bg-white p-3 sm:px-4">
        {align && (
          <>
            <div className="flex flex-wrap items-start gap-2">
              <PlaceSearch map={map} />
              <button
                type="button"
                className="btn btn-neutral btn-outline"
                onClick={() => center(map)}
              >
                {placement ? (
                  <ArrowPathIcon className="size-5" />
                ) : (
                  <MapPinIcon className="size-5" />
                )}
                {placement ? "Reset to view" : "Place image here"}
              </button>
            </div>
            <p className="text-xs text-slate-600">
              {placement
                ? editing
                  ? "Drag the image to move it, a corner to resize it, or the map around it to pan."
                  : "Image locked. Drag anywhere to pan the map."
                : "Search for a city or enter latitude and longitude. Zoom in until you can see the area your image covers."}
            </p>
          </>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2 empty:hidden">
          {cropping && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => setEditing(!editing)}
            >
              {editing ? (
                <HandRaisedIcon className="size-4" />
              ) : (
                <ScissorsIcon className="size-4" />
              )}
              {editing ? "Pan map" : "Draw crop"}
            </button>
          )}
          {cropping && bounds && (
            <button
              type="button"
              className="btn btn-sm"
              onClick={() => select(bounds)}
            >
              <ViewfinderCircleIcon className="size-4" />
              Select all
            </button>
          )}
          {placement && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                className="btn btn-neutral btn-outline"
                onClick={() => setEditing(!editing)}
              >
                {editing ? (
                  <LockClosedIcon className="size-5" />
                ) : (
                  <LockOpenIcon className="size-5" />
                )}
                {editing ? "Lock image" : "Unlock image"}
              </button>
              Size
              <button
                type="button"
                disabled={!editing}
                className="btn btn-square"
                aria-label="Shrink image"
                onClick={() =>
                  place({ ...placement, scale: placement.scale / 1.1 })
                }
              >
                <MinusIcon className="size-4" />
              </button>
              <button
                type="button"
                disabled={!editing}
                className="btn btn-square"
                aria-label="Enlarge image"
                onClick={() =>
                  place({ ...placement, scale: placement.scale * 1.1 })
                }
              >
                <PlusIcon className="size-4" />
              </button>
            </div>
          )}
          {placement && save}
        </div>
        {placement && (
          <Adjustment
            name="Rotation"
            value={placement.angle}
            min={-180}
            max={180}
            step={0.1}
            unit="°"
            disabled={!editing}
            change={(angle) => place({ ...placement, angle })}
          />
        )}
        {(!align || placement) && (
          <Adjustment
            name="Opacity"
            value={opacity}
            min={0}
            max={100}
            step={1}
            unit="%"
            change={setOpacity}
          />
        )}
        {cropping && (
          <p role="status" className="text-xs text-slate-600">
            {editing
              ? "Drag across the image to select an area."
              : crop
                ? "Selected bounds (west, south, east, north) " +
                  crop.map((n) => n.toFixed(6)).join(", ")
                : "Choose “Draw crop”, then drag a rectangle over the area you want to keep."}
          </p>
        )}
      </div>
    );
  }

  return (
    <MapCanvas
      data={data}
      raster={{
        layer: (map) => (
          <RasterLayer
            {...{
              map,
              preview,
              placement,
              crop,
              width,
              height,
              opacity,
              editing,
              place,
              select,
            }}
          />
        ),
        toolbar,
        fit,
        composite: align ? undefined : composite,
        fallback: (
          <>
            <p role="status" className="bg-amber-50 p-3 text-sm text-amber-900">
              The map needs WebGL. Enable hardware acceleration or try another
              browser.
            </p>
            <StaticImage preview={preview} />
          </>
        ),
      }}
    />
  );
}
