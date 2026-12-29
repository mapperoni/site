import type { Affine, Bounds } from "./types.ts";

export type Placement = {
  x: number;
  y: number;
  scale: number;
  angle: number;
};
const radius = 6378137;
const degrees = 180 / Math.PI;
export const world = 2 * Math.PI * radius;

export function mercator(lng: number, lat: number) {
  return {
    x: (radius * lng) / degrees,
    y: radius * Math.asinh(Math.tan(lat / degrees)),
  };
}

// Screen angles increase clockwise. Map Y increases north but pixel Y increases south.
export function placementAffine(
  { x, y, scale, angle }: Placement,
  width: number,
  height: number,
): Affine {
  const cos = Math.cos(angle / degrees) * scale;
  const sin = Math.sin(angle / degrees) * scale;
  return [
    cos,
    -sin,
    x - (width * cos - height * sin) / 2,
    -sin,
    -cos,
    y + (width * sin + height * cos) / 2,
  ];
}

export function placementBounds(
  placement: Placement,
  width: number,
  height: number,
): Bounds {
  const { x, y } = placement;
  const [a, b] = placementAffine(placement, width, height);
  const dx = (Math.abs(a) * width + Math.abs(b) * height) / 2;
  const dy = (Math.abs(b) * width + Math.abs(a) * height) / 2;
  const latitude = (v: number) => degrees * Math.atan(Math.sinh(v / radius));
  return [
    ((x - dx) * degrees) / radius,
    latitude(y - dy),
    ((x + dx) * degrees) / radius,
    latitude(y + dy),
  ];
}
