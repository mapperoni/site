import { useState } from "react";
import { CalculationActions } from "../_components/CalculationActions";
import {
  Choice,
  calculate,
  coordinates,
  Field,
  Highlight,
  LocationFields,
  PointHint,
  pairStyle,
  quantity,
  Rows,
  Workspace,
} from "./Controls";
import { circle, greatCircle, parsePoint, readNumber } from "./geo";
import { groundUnits, metresPerUnit } from "./scale";

const start = { lat: "51.5074", lon: "-0.1278" };
const finish = { lat: "48.8566", lon: "2.3522" };

function heading(bearing: number | null) {
  if (bearing === null) return "Undefined";
  const compass = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return `${(Math.round(bearing * 100) / 100) % 360}° ${compass[Math.round(bearing / 45) % 8]}`;
}

function Compass({ bearing }: { bearing: number }) {
  return (
    <svg
      aria-hidden="true"
      width="64"
      height="64"
      viewBox="0 0 64 64"
      className="shrink-0 text-emerald-800"
    >
      <circle
        cx="32"
        cy="32"
        r="30"
        stroke="currentColor"
        strokeOpacity="0.35"
        fill="white"
      />
      <path d="M32 54v8M2 32h8m44 0h8" stroke="currentColor" opacity="0.5" />
      <text
        x="32"
        y="13"
        fill="currentColor"
        textAnchor="middle"
        fontSize="10"
        fontWeight="bold"
      >
        N
      </text>
      <g transform={`rotate(${bearing.toFixed(2)} 32 32)`}>
        <path d="M32 16 38 32H26Z" fill="currentColor" />
        <path d="M32 48 38 32H26Z" fill="currentColor" opacity="0.25" />
      </g>
    </svg>
  );
}

export function DistanceCalculator() {
  const [from, setFrom] = useState(start);
  const [to, setTo] = useState(finish);
  const { value, error } = calculate(() => {
    const startPoint = parsePoint(from, "Start");
    const endPoint = parsePoint(to, "End");
    return { startPoint, endPoint, ...greatCircle(startPoint, endPoint) };
  });
  const results: [string, string][] = value
    ? [
        ["Meters", quantity(value.metres, "m")],
        ["Miles", quantity(value.metres / metresPerUnit.mi, "mi")],
        ["Nautical miles", quantity(value.metres / metresPerUnit.nmi, "nmi")],
        ["Initial bearing", heading(value.initial)],
        ["Final bearing", heading(value.final)],
        [
          "Midpoint (lat, lon)",
          value.midpoint ? coordinates(value.midpoint) : "Undefined",
        ],
      ]
    : [];
  const distance = value ? quantity(value.metres / 1000, "km") : "";
  return (
    <Workspace
      title="Two locations"
      output="Great-circle distance"
      onExample={() => {
        setFrom(start);
        setTo(finish);
      }}
      error={error}
      controls={
        <>
          <LocationFields fields={from} change={setFrom} name="Start" />
          <LocationFields fields={to} change={setTo} name="End" />
          <PointHint />
          <button
            type="button"
            className="btn btn-neutral"
            onClick={() => {
              setFrom(to);
              setTo(from);
            }}
          >
            Swap points
          </button>
        </>
      }
    >
      {value && (
        <>
          <Highlight label="Kilometers" value={distance}>
            {value.initial !== null && <Compass bearing={value.initial} />}
          </Highlight>
          <Rows items={results} />
          <p>
            Bearings are measured clockwise from true north along the shortest
            path on a sphere.
          </p>
          {(value.initial === null || value.final === null) && (
            <p>
              There’s no single bearing if the points coincide, lie directly
              opposite each other or start at a pole.
            </p>
          )}
          <CalculationActions
            label="Copy results"
            text={[
              `Start ${coordinates(value.startPoint)}`,
              `End ${coordinates(value.endPoint)}`,
              distance,
              ...results.map(([label, v]) => `${label} ${v}`),
            ].join("\n")}
          />
        </>
      )}
    </Workspace>
  );
}

const origin = { lat: "37.7749", lon: "-122.4194" };
const segments = {
  "64": "64 segments",
  "128": "128 segments",
  "256": "256 segments",
  "512": "512 segments",
};

export function RadiusGenerator() {
  const [center, setCenter] = useState(origin);
  const [radius, setRadius] = useState("5");
  const [unit, setUnit] = useState<keyof typeof groundUnits>("km");
  const [steps, setSteps] = useState<keyof typeof segments>("128");
  const { value, error } = calculate(() => {
    const length = readNumber(radius, "the radius");
    return {
      ...circle(
        parsePoint(center),
        length * metresPerUnit[unit],
        Number(steps),
      ),
      length,
    };
  });
  const multiplier = metresPerUnit[unit];
  return (
    <Workspace
      title="Circle settings"
      map={value && { feature: value.feature, name: "radius" }}
      output="Radius polygon"
      onExample={() => {
        setCenter(origin);
        setRadius("5");
        setUnit("km");
        setSteps("128");
      }}
      error={error}
      controls={
        <>
          <LocationFields fields={center} change={setCenter} name="Center" />
          <PointHint />
          <div className={pairStyle}>
            <Field label="Radius" value={radius} change={setRadius} />
            <Choice
              label="Unit"
              value={unit}
              change={setUnit}
              options={groundUnits}
            />
          </div>
          <Choice
            label="Circle detail"
            value={steps}
            change={setSteps}
            options={segments}
          />
          <p>More segments give a smoother boundary and a larger file.</p>
        </>
      }
    >
      {value && (
        <>
          <Highlight
            label="Area inside the circle"
            value={quantity(value.area / multiplier ** 2, `${unit}²`)}
          />
          <Rows
            items={[
              ["Radius", quantity(value.length, unit)],
              ["Diameter", quantity(value.length * 2, unit)],
              [
                "Circumference",
                quantity(value.circumference / multiplier, unit),
              ],
              ["Geometry", value.feature.geometry.type],
            ]}
          />
          <p>
            The radius follows the curve of a spherical Earth. The downloaded
            polygon uses short straight lines to approximate the circle.
          </p>
          {value.feature.geometry.type === "MultiPolygon" && (
            <p>
              The boundary is split at the international date line to keep both
              halves in place.
            </p>
          )}
        </>
      )}
    </Workspace>
  );
}
