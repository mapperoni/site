"use client";

import dynamic from "next/dynamic";
import { GeohashConverter, TileCalculator } from "./GridCalculators";
import { DistanceCalculator, RadiusGenerator } from "./Measurements";
import { ScaleCalculator } from "./ScaleCalculator";

// Keep proj4 off the other calculator pages.
const CoordinateConverter = dynamic(() => import("./CoordinateConverter"));

export default function Calculators({ slug }: { slug: string }) {
  switch (slug) {
    case "coordinate-converter":
      return <CoordinateConverter />;
    case "distance-calculator":
      return <DistanceCalculator />;
    case "radius-map-generator":
      return <RadiusGenerator />;
    case "geohash-converter":
      return <GeohashConverter />;
    case "map-tile-calculator":
      return <TileCalculator />;
    case "map-scale-calculator":
      return <ScaleCalculator />;
    default:
      throw new Error("Unknown calculator.");
  }
}
