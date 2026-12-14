import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

import { catalog, groups, isTool } from "../../_lib/catalog";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if (!isTool(slug) && slug !== "directory")
    return new Response("Not found", { status: 404 });
  const logo = await readFile(
    path.join(process.cwd(), "public/images/brand/mapperoni-logo.png"),
  );
  const title = isTool(slug) ? catalog[slug].name : "Free GIS & survey tools";
  const label = isTool(slug) ? groups[catalog[slug].group] : "Mapperoni tools";
  return new ImageResponse(
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        width: "100%",
        height: "100%",
        background: "linear-gradient(140deg,#e4f9ef,#effaff)",
        color: "#064e3b",
        padding: 76,
      }}
    >
      <img
        src={`data:image/png;base64,${logo.toString("base64")}`}
        width={295}
        height={60}
        alt="Mapperoni"
      />
      <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
        <div style={{ fontSize: 32, color: "#047857" }}>{label}</div>
        <div
          style={{
            fontSize: 78,
            letterSpacing: "-0.045em",
            lineHeight: 1.04,
            fontWeight: 700,
          }}
        >
          {title}
        </div>
      </div>
      <div style={{ display: "flex", fontSize: 28, color: "#334155" }}>
        Free in your browser · No uploads · No sign-up
      </div>
    </div>,
    {
      width: 1200,
      height: 630,
      headers: { "Cache-Control": "public, max-age=0, s-maxage=86400" },
    },
  );
}
