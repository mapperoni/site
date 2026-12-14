import type { extent } from "../_lib/geojson";

// A coordinate diagram remains useful when a graphics context is unavailable
// or when every coordinate lies beyond Web Mercator's latitude limits.
export function ExtentDiagram({ box }: { box: ReturnType<typeof extent> }) {
  const { west, east, south, north } = box;
  const width = east - west,
    height = north - south;
  const scale = Math.min(248 / width, 132 / height);
  const w = width ? Math.max(2, width * scale) : 0;
  const h = height ? Math.max(2, height * scale) : 0;
  const label = (value: number) => Number(value.toFixed(8));
  return (
    <figure className="mx-auto w-full max-w-lg space-y-1 py-4 text-center text-xs text-slate-700 tabular-nums">
      <figcaption className="mb-3 font-semibold text-emerald-900">
        Coordinate extent · degrees
      </figcaption>
      <p>North {label(north)}</p>
      <svg
        aria-hidden="true"
        viewBox="0 0 320 160"
        className="mx-auto w-full max-w-xs text-emerald-700"
      >
        <path d="M160 0v160M0 80h320" stroke="#94a3b8" strokeDasharray="4 4" />
        {w && h ? (
          <rect
            x={160 - w / 2}
            y={80 - h / 2}
            width={w}
            height={h}
            fill="#a7f3d0"
            fillOpacity={0.6}
            stroke="currentColor"
            strokeWidth="2"
          />
        ) : w || h ? (
          <line
            x1={160 - w / 2}
            y1={80 - h / 2}
            x2={160 + w / 2}
            y2={80 + h / 2}
            stroke="currentColor"
            strokeWidth="3"
          />
        ) : (
          <circle cx={160} cy={80} r={6} fill="currentColor" />
        )}
      </svg>
      <div className="flex flex-wrap justify-between gap-1">
        <span>West {label(west)}</span>
        <span>East {label(east)}</span>
      </div>
      <p>South {label(south)}</p>
    </figure>
  );
}
