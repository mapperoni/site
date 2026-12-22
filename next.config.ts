import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  async headers() {
    const mapbox = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.startsWith(
      "pk.",
    )
      ? " https://api.mapbox.com https://events.mapbox.com"
      : "";
    if (process.env.NODE_ENV !== "production") return [];
    return [
      {
        source: "/tools/:path*",
        headers: [
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              `connect-src 'self' blob:${mapbox}`,
              "script-src 'self' 'unsafe-inline'",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob:",
              "worker-src 'self' blob:",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'none'",
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
