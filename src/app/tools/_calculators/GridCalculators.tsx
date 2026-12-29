import { useState } from "react";
import { CalculationActions } from "../_components/CalculationActions";
import {
  Choice,
  calculate,
  coordinates,
  decimal,
  Field,
  Highlight,
  LocationFields,
  PointHint,
  pairStyle,
  quantity,
  Rows,
  Workspace,
} from "./Controls";
import { type Point, parsePoint, readNumber } from "./geo";
import {
  boundsFeature,
  decodeGeohash,
  encodeGeohash,
  tileAt,
  tileInfo,
} from "./grids";

const sample = { lat: "35.6590699", lon: "139.7006793" };

function fields(point: Point) {
  return { lat: decimal(point.lat, 11), lon: decimal(point.lon, 11) };
}

function Bounds({
  bounds,
  center,
}: Pick<ReturnType<typeof tileInfo>, "bounds" | "center">) {
  const { west, south, east, north } = bounds;
  const text = [west, south, east, north].map((n) => decimal(n, 11)).join(", ");
  return (
    <>
      <Rows
        items={[
          ["Center (lat, lon)", coordinates(center)],
          ["North", decimal(north, 11)],
          ["South", decimal(south, 11)],
          ["East", decimal(east, 11)],
          ["West", decimal(west, 11)],
        ]}
      />
      <div className="flex flex-wrap gap-2">
        <CalculationActions
          compact
          label="Copy center"
          text={coordinates(center)}
        />
        <CalculationActions compact label="Copy bounds" text={text} />
      </div>
      <p>When you copy the bounds, the values run west, south, east, north.</p>
    </>
  );
}

const precisionOptions = Object.fromEntries(
  Array.from({ length: 12 }, (_, index) => [
    String(index + 1),
    index === 0 ? "1 character" : `${index + 1} characters`,
  ]),
);
const sampleHash = encodeGeohash(parsePoint(sample), 7);

export function GeohashConverter() {
  const [mode, setMode] = useState<"encode" | "decode">("encode");
  const [location, setLocation] = useState(sample);
  const [precision, setPrecision] = useState("7");
  const [hash, setHash] = useState(sampleHash);
  const { value, error } = calculate(() =>
    decodeGeohash(
      mode === "encode"
        ? encodeGeohash(parsePoint(location), Number(precision))
        : hash,
    ),
  );
  function switchMode(target: typeof mode) {
    if (value) {
      if (target === "decode") setHash(value.hash);
      else {
        // A round trip through the other mode should preserve the exact point.
        const previous = calculate(() =>
          encodeGeohash(parsePoint(location), Number(precision)),
        );
        if (previous.value !== value.hash) setLocation(fields(value.center));
        setPrecision(String(value.hash.length));
      }
    }
    setMode(target);
  }

  return (
    <Workspace
      title="Geohash conversion"
      map={
        value && {
          feature: boundsFeature(value.bounds, { geohash: value.hash }),
          name: `geohash-${value.hash}`,
        }
      }
      output="Geohash cell"
      onExample={() => {
        setLocation(sample);
        setPrecision("7");
        setHash(sampleHash);
      }}
      error={error}
      controls={
        <>
          <Choice
            label="Convert"
            value={mode}
            change={switchMode}
            options={{
              encode: "Coordinates to geohash",
              decode: "Geohash to coordinates",
            }}
          />
          {mode === "encode" ? (
            <>
              <LocationFields fields={location} change={setLocation} />
              <PointHint />
              <Choice
                label="Precision"
                value={precision}
                change={setPrecision}
                options={precisionOptions}
              />
            </>
          ) : (
            <>
              <Field
                mode="text"
                label="Geohash"
                value={hash}
                change={setHash}
              />
              <p>Each character narrows the cell. Enter 1 to 12 characters.</p>
            </>
          )}
        </>
      }
    >
      {value && (
        <>
          <Highlight label="Geohash" value={value.hash}>
            <CalculationActions compact label="Copy hash" text={value.hash} />
          </Highlight>
          <Bounds bounds={value.bounds} center={value.center} />
          <p>
            At its center, this cell is about {quantity(value.width, "m")} wide
            and {quantity(value.height, "m")} tall. Decoding gives the cell
            center.
          </p>
        </>
      )}
    </Workspace>
  );
}

type Mode = "point" | "xyz" | "tms";
const sampleTile = tileAt(parsePoint(sample), 18);
function tileFields(tile: ReturnType<typeof tileAt>, mode: Mode) {
  return { x: String(tile.x), y: String(mode === "tms" ? tile.tmsY : tile.y) };
}

export function TileCalculator() {
  const [mode, setMode] = useState<Mode>("point");
  const [location, setLocation] = useState(sample);
  const [zoom, setZoom] = useState(String(sampleTile.zoom));
  const [tile, setTile] = useState(tileFields(sampleTile, "xyz"));
  const { value, error } = calculate(() => {
    const z = readNumber(zoom, "the zoom level");
    return mode === "point"
      ? tileAt(parsePoint(location), z)
      : tileInfo(z, readNumber(tile.x, "X"), readNumber(tile.y, "Y"), mode);
  });

  function switchMode(target: Mode) {
    if (value) {
      if (target === "point") {
        const previous = calculate(() =>
          tileAt(parsePoint(location), value.zoom),
        );
        if (previous.value?.x !== value.x || previous.value?.y !== value.y)
          setLocation(fields(value.center));
      } else setTile(tileFields(value, target));
    }
    setMode(target);
  }

  const xyz = value ? `${value.zoom}/${value.x}/${value.y}` : "";
  const tms = value ? `${value.zoom}/${value.x}/${value.tmsY}` : "";

  return (
    <Workspace
      title="Tile lookup"
      map={
        value && {
          feature: boundsFeature(value.bounds, { xyz, tms }),
          name: `tile-${xyz.replaceAll("/", "-")}`,
        }
      }
      output="Web Mercator tile"
      onExample={() => {
        setLocation(sample);
        setZoom(String(sampleTile.zoom));
        setTile(tileFields(sampleTile, mode));
      }}
      error={error}
      controls={
        <>
          <Choice
            label="Input"
            value={mode}
            change={switchMode}
            options={{
              point: "Latitude and longitude",
              xyz: "XYZ tile",
              tms: "TMS tile",
            }}
          />
          <Field
            mode="numeric"
            label="Zoom level (0–30)"
            value={zoom}
            change={setZoom}
          />
          {mode === "point" ? (
            <>
              <LocationFields fields={location} change={setLocation} />
              <PointHint />
            </>
          ) : (
            <>
              <div className={pairStyle}>
                <Field
                  mode="numeric"
                  label="Tile X"
                  value={tile.x}
                  change={(x) => setTile({ ...tile, x })}
                />
                <Field
                  mode="numeric"
                  label="Tile Y"
                  value={tile.y}
                  change={(y) => setTile({ ...tile, y })}
                />
              </div>
              <p>Row zero is at the top in XYZ and at the bottom in TMS.</p>
            </>
          )}
        </>
      }
    >
      {value && (
        <>
          <Highlight label="XYZ · z/x/y" value={xyz}>
            <CalculationActions compact label="Copy XYZ" text={xyz} />
          </Highlight>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p>
              TMS · z/x/y{" "}
              <span className="ml-1 select-all font-medium tabular-nums text-slate-900">
                {tms}
              </span>
            </p>
            <CalculationActions compact label="Copy TMS" text={tms} />
          </div>
          <Bounds bounds={value.bounds} center={value.center} />
        </>
      )}
    </Workspace>
  );
}
