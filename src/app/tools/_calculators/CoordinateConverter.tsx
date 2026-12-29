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
  Workspace,
} from "./Controls";
import { type Point, parsePoint, point, readNumber } from "./geo";
import {
  formatDms,
  fromMercator,
  fromUtm,
  parseDms,
  toMercator,
  toUtm,
} from "./projections";

const formats = {
  decimal: "Decimal degrees",
  dms: "Degrees, minutes, seconds",
  utm: "UTM",
  mercator: "Web Mercator",
};
type Format = keyof typeof formats;
const example = { lat: 48.85837, lon: 2.294481 };
type Fields = {
  first: string;
  second: string;
  zone: string;
  hemisphere: "N" | "S";
};

function convert(
  location: Point,
  source?: { zone: number; hemisphere: "N" | "S" },
) {
  return {
    location,
    dms: [formatDms(location.lat, "lat"), formatDms(location.lon, "lon")],
    utm: toUtm(location, source),
    mercator: toMercator(location),
  };
}

function inputs(format: Format, result: ReturnType<typeof convert>): Fields {
  const { location, dms, utm, mercator } = result;
  const base: Pick<Fields, "zone" | "hemisphere"> = {
    zone: utm ? String(utm.zone) : "",
    hemisphere: utm?.hemisphere ?? (location.lat < 0 ? "S" : "N"),
  };
  switch (format) {
    case "decimal":
      return {
        ...base,
        first: decimal(location.lat),
        second: decimal(location.lon),
      };
    case "dms":
      return { ...base, first: dms[0], second: dms[1] };
    case "utm":
      return {
        ...base,
        first: utm ? decimal(utm.easting, 3) : "",
        second: utm ? decimal(utm.northing, 3) : "",
      };
    case "mercator":
      return {
        ...base,
        first: mercator ? decimal(mercator.x, 3) : "",
        second: mercator ? decimal(mercator.y, 3) : "",
      };
  }
}

function read(format: Format, { first, second, zone, hemisphere }: Fields) {
  switch (format) {
    case "decimal":
      return convert(parsePoint({ lat: first, lon: second }));
    case "dms":
      return convert(point(parseDms(first, "lat"), parseDms(second, "lon")));
    case "utm": {
      const source = {
        zone: readNumber(zone, "the zone"),
        hemisphere,
        easting: readNumber(first, "easting"),
        northing: readNumber(second, "northing"),
      };
      return convert(fromUtm(source), source);
    }
    case "mercator":
      return convert(
        fromMercator(readNumber(first, "X"), readNumber(second, "Y")),
      );
  }
}

function Conversion({
  label,
  value,
  copyText,
  unavailable,
}: {
  label: string;
  value?: string;
  copyText?: string;
  unavailable?: string;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4 last:border-none last:pb-0">
      <div className="min-w-0">
        <h3>{label}</h3>
        <p className="wrap-anywhere select-all font-medium text-slate-900 tabular-nums">
          {value ?? unavailable}
        </p>
      </div>
      {value && (
        <CalculationActions
          compact
          filename={copyText ? "point.geojson" : undefined}
          text={copyText ?? value}
          label={`Copy ${label.split(" · ")[0]}`}
        />
      )}
    </div>
  );
}

export default function CoordinateConverter() {
  const [format, setFormat] = useState<Format>("decimal");
  const [fields, setFields] = useState(() =>
    inputs("decimal", convert(example)),
  );
  const { value, error } = calculate(() => read(format, fields));
  const first = (text: string) => setFields({ ...fields, first: text });
  const second = (text: string) => setFields({ ...fields, second: text });
  const utm = value?.utm;
  const mercator = value?.mercator;
  const utmText = utm
    ? `${utm.zone}${utm.hemisphere} ${decimal(utm.easting, 3)} E ${decimal(utm.northing, 3)} N`
    : undefined;
  const webText = mercator
    ? `${decimal(mercator.x, 3)}, ${decimal(mercator.y, 3)}`
    : undefined;
  const point =
    value &&
    JSON.stringify({
      type: "Point",
      coordinates: [
        Number(decimal(value.location.lon)),
        Number(decimal(value.location.lat)),
      ],
    });

  function switchFormat(next: Format) {
    if (value) setFields(inputs(next, value));
    else setFields({ first: "", second: "", zone: "", hemisphere: "N" });
    setFormat(next);
  }

  return (
    <Workspace
      title="Input coordinates"
      output="Converted coordinates"
      onExample={() => setFields(inputs(format, convert(example)))}
      error={error}
      controls={
        <>
          <Choice
            label="Input format"
            value={format}
            change={switchFormat}
            options={formats}
          />
          {format === "decimal" && (
            <>
              <LocationFields
                fields={{ lat: fields.first, lon: fields.second }}
                change={({ lat, lon }) =>
                  setFields({ ...fields, first: lat, second: lon })
                }
              />
              <PointHint />
            </>
          )}
          {format === "dms" && (
            <>
              <Field
                mode="text"
                label="Latitude"
                value={fields.first}
                change={first}
                placeholder="48° 51′ 30″ N"
              />
              <Field
                mode="text"
                label="Longitude"
                value={fields.second}
                change={second}
                placeholder="2° 17′ 40″ E"
              />
              <p>
                Separate degrees, minutes and seconds with symbols or spaces.
                Use a minus sign or S and W for south and west.
              </p>
            </>
          )}
          {format === "utm" && (
            <>
              <div className={pairStyle}>
                <Field
                  mode="numeric"
                  label="Zone (1–60)"
                  value={fields.zone}
                  change={(zone) => setFields({ ...fields, zone })}
                />
                <Choice
                  label="Hemisphere"
                  value={fields.hemisphere}
                  options={{ N: "North", S: "South" }}
                  change={(hemisphere) => setFields({ ...fields, hemisphere })}
                />
              </div>
              <Field label="Easting (m)" value={fields.first} change={first} />
              <Field
                label="Northing (m)"
                value={fields.second}
                change={second}
              />
              <p>
                Choose N for north of the equator or S for south. If your
                coordinates include a latitude band letter, check the hemisphere
                separately.
              </p>
            </>
          )}
          {format === "mercator" && (
            <>
              <Field
                mode="text"
                label="X (m)"
                value={fields.first}
                change={first}
              />
              <Field
                mode="text"
                label="Y (m)"
                value={fields.second}
                change={second}
              />
              <p>
                Enter the X and Y coordinates in meters, using Web Mercator
                (EPSG:3857).
              </p>
            </>
          )}
        </>
      }
    >
      {value && (
        <>
          <Highlight
            label="Latitude, longitude · WGS 84"
            value={coordinates(value.location)}
          >
            <CalculationActions
              compact
              text={coordinates(value.location)}
              label="Copy decimal"
            />
          </Highlight>
          <Conversion label="DMS" value={value.dms.join(", ")} />
          <Conversion
            label={utm ? `UTM · ${utm.epsg}` : "UTM"}
            value={utmText}
            unavailable="Outside 80° S to 84° N"
          />
          <Conversion
            label="Web Mercator · EPSG:3857"
            value={webText}
            unavailable="Outside the Web Mercator tile extent"
          />
          <Conversion
            label="GeoJSON · point coordinates"
            value={`[${decimal(value.location.lon)}, ${decimal(value.location.lat)}]`}
            copyText={point ?? undefined}
          />
          <CalculationActions
            label="Copy all formats"
            text={[
              `WGS 84 (lat, lon)  ${coordinates(value.location)}`,
              `DMS  ${value.dms.join(", ")}`,
              utm && `UTM · ${utm.epsg}  ${utmText}`,
              webText && `Web Mercator · EPSG:3857  ${webText}`,
              `GeoJSON  ${point}`,
            ]
              .filter(Boolean)
              .join("\n")}
          />
        </>
      )}
    </Workspace>
  );
}
