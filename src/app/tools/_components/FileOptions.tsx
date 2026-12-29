import type { FileSlug, Options } from "../_lib/workspace";

type Props = {
  slug: FileSlug;
  options: Options;
  columns: string[][];
  onChange: (value: Options) => void;
};

function Toggle({
  label,
  checked,
  change,
}: {
  label: string;
  checked: boolean;
  change: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center gap-2.5 break-all text-sm text-slate-700">
      <input
        type="checkbox"
        className="checkbox checkbox-primary checkbox-sm shrink-0"
        checked={checked}
        onChange={(event) => change(event.target.checked)}
      />
      {label}
    </label>
  );
}

const fieldLabel =
  "flex min-w-0 flex-col gap-1 text-sm font-medium text-slate-700";
const pair = "grid grid-cols-1 gap-3 sm:grid-cols-2";

export function FileOptions({ slug, options, columns, onChange }: Props) {
  function column(
    key:
      | "longitude"
      | "latitude"
      | "geometry"
      | "left"
      | "right"
      | "labelColumn"
      | "easting"
      | "northing"
      | "zone"
      | "hemisphere",
    label: string,
    index = 0,
    blank?: string,
  ) {
    return (
      <label className={fieldLabel}>
        {label}
        <select
          className="select w-full font-normal"
          value={options[key] ?? ""}
          onChange={(event) => onChange({ [key]: event.target.value })}
        >
          <option value="" disabled={!blank}>
            {blank || "Select column"}
          </option>
          {columns[index]?.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      </label>
    );
  }

  switch (slug) {
    case "bulk-coordinate-converter": {
      if (!columns.length) return null;
      const format = options.projection ?? "decimal";
      const utm = format === "utm";
      return (
        <>
          <label className={fieldLabel}>
            Source coordinates
            <select
              className="select w-full font-normal"
              value={format}
              onChange={(e) =>
                onChange({
                  projection: e.target.value as Options["projection"],
                })
              }
            >
              <option value="decimal">Decimal degrees · WGS 84</option>
              <option value="dms">Degrees, minutes, seconds</option>
              <option value="utm">UTM · WGS 84</option>
              <option value="mercator">Web Mercator · EPSG:3857</option>
            </select>
          </label>
          <div className={pair}>
            {utm || format === "mercator" ? (
              <>
                {column("easting", utm ? "Easting (m)" : "X (m)")}
                {column("northing", utm ? "Northing (m)" : "Y (m)")}
              </>
            ) : (
              <>
                {column("latitude", "Latitude")}
                {column("longitude", "Longitude")}
              </>
            )}
            {utm && (
              <>
                {column("zone", "Zone")}
                {column("hemisphere", "Hemisphere", 0, "Included in zone")}
              </>
            )}
          </div>
          {utm && (
            <p>
              If your zone column contains just a number, select a second column
              for the hemisphere (N or S). A value like 10N gives both.
            </p>
          )}
          {format === "dms" && (
            <p>Use three parts per angle, for example 37° 46′ 15″ N.</p>
          )}
        </>
      );
    }
    case "csv-to-kml":
    case "csv-to-geojson":
      if (!columns.length) return null;
      return (
        <>
          <label className={fieldLabel}>
            Location format
            <select
              className="select w-full font-normal"
              value={options.csvMode ?? "point"}
              onChange={(event) =>
                onChange({
                  csvMode:
                    event.target.value === "geometry" ? "geometry" : "point",
                })
              }
            >
              <option value="point">Latitude and longitude</option>
              <option value="geometry">GeoJSON geometry column</option>
            </select>
          </label>
          {options.csvMode === "geometry" ? (
            column("geometry", "Geometry")
          ) : (
            <div className={pair}>
              {column("latitude", "Latitude")}
              {column("longitude", "Longitude")}
            </div>
          )}
          {slug === "csv-to-kml" &&
            column("labelColumn", "Placemark label", 0, "No label")}
        </>
      );
    case "join-csv-files":
      return columns.length === 2 ? (
        <div className={pair}>
          {column("left", "Main table key")}
          {column("right", "Lookup table key", 1)}
        </div>
      ) : null;
    case "geojson-property-editor": {
      const fields = options.fields ?? [];
      return columns.length > 0 ? (
        <>
          <fieldset className="rounded-lg border border-slate-200 p-3">
            <legend className="px-1 font-medium text-slate-700">
              Fields to keep
            </legend>
            {columns[0].length > 0 ? (
              <>
                <div className="mb-2 flex gap-4">
                  <button
                    type="button"
                    className="cursor-pointer text-sm font-medium text-emerald-700 hover:underline"
                    onClick={() => onChange({ fields: columns[0] })}
                  >
                    Select all
                  </button>
                  <button
                    type="button"
                    className="cursor-pointer text-sm font-medium text-emerald-700 hover:underline"
                    onClick={() => onChange({ fields: [] })}
                  >
                    Clear selection
                  </button>
                </div>
                <div className="max-h-48 space-y-2 overflow-y-auto p-1">
                  {columns[0].map((name) => (
                    <Toggle
                      key={name}
                      label={name || "(unnamed field)"}
                      checked={fields.includes(name)}
                      change={(keep) =>
                        onChange({
                          fields: keep
                            ? [...fields, name]
                            : fields.filter((n) => n !== name),
                        })
                      }
                    />
                  ))}
                </div>
              </>
            ) : (
              <span>No properties found</span>
            )}
          </fieldset>
          <Toggle
            label="Keep feature IDs"
            checked={!!options.keepIds}
            change={(keepIds) => onChange({ keepIds })}
          />
        </>
      ) : null;
    }
    case "geojson-validator":
      return (
        <Toggle
          label="Compact output"
          checked={!!options.compact}
          change={(compact) => onChange({ compact })}
        />
      );
    case "count-points-in-polygons":
      return (
        <Toggle
          label="Include points on boundaries"
          checked={!options.excludeEdge}
          change={(checked) => onChange({ excludeEdge: !checked })}
        />
      );
    case "geojson-simplifier":
      return (
        <label className={fieldLabel}>
          Tolerance in degrees
          <input
            className="input w-full font-normal"
            type="number"
            inputMode="decimal"
            min="0.00000001"
            max="5"
            step="any"
            defaultValue={0.0002}
            onChange={(event) =>
              onChange({ tolerance: event.target.valueAsNumber })
            }
          />
          <span className="font-normal text-slate-500">
            Larger values keep fewer vertices.
          </span>
        </label>
      );
    case "geojson-precision":
      return (
        <label className={fieldLabel}>
          Decimal places
          <select
            className="select w-full font-normal"
            value={options.digits ?? 5}
            onChange={(event) =>
              onChange({ digits: Number(event.target.value) })
            }
          >
            {Array.from({ length: 11 }, (_, i) => (
              <option key={i} value={i}>
                {i}
              </option>
            ))}
          </select>
        </label>
      );
    case "polyline-encoder-decoder":
      return (
        <label className={fieldLabel}>
          Route precision
          <select
            className="select w-full font-normal"
            value={options.precision ?? 5}
            onChange={(event) =>
              onChange({ precision: event.target.value === "6" ? 6 : 5 })
            }
          >
            <option value="5">5 decimal places (polyline)</option>
            <option value="6">6 decimal places (polyline6)</option>
          </select>
        </label>
      );
    case "geojson-measurements":
      return (
        <label className={fieldLabel}>
          Units
          <select
            className="select w-full font-normal"
            value={options.imperial ? "us" : "metric"}
            onChange={(event) =>
              onChange({ imperial: event.target.value === "us" })
            }
          >
            <option value="metric">Meters &amp; square meters</option>
            <option value="us">Miles &amp; acres</option>
          </select>
        </label>
      );
    default:
      return slug.endsWith("to-geojson") || slug === "merge-geojson" ? (
        <Toggle
          label="Compact output"
          checked={!!options.compact}
          change={(compact) => onChange({ compact })}
        />
      ) : null;
  }
}
