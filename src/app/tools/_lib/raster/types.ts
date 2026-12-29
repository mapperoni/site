// Pixel edge coordinates to CRS coordinates: X=a*x+b*y+c, Y=d*x+e*y+f
export type Affine = [number, number, number, number, number, number];
export type Bounds = [number, number, number, number]; // west south east north in WGS84
export type Header = {
  predictor?: number;
  planar?: number;
  subIFDs?: boolean;
  bigTiff?: boolean;
  units?: string;
  palette?: Uint16Array;
  point?: boolean;
  premultiplied?: boolean;
  geographic?: boolean;
  width: number;
  height: number;
  epsg?: number;
  affine?: Affine;
  bands: number;
  bits: number;
  sampleFormat: number;
  photometric: number;
  compression: string;
  mask: boolean;
  noData?: number;
  alpha?: number;
  warnings: string[];
};
export type Raster = Header & {
  validity?: Uint8Array; // Per-pixel internal mask, zero is invalid
  data:
    | Uint8Array
    | Uint16Array
    | Uint32Array
    | Int8Array
    | Int16Array
    | Int32Array
    | Float32Array
    | Float64Array; // interleaved
};
export type Preview = {
  width: number;
  height: number;
  rgba: Uint8ClampedArray;
  bounds?: Bounds;
}; // warped to 3857 except plain images
export type Options = {
  slug: string;
  target: number;
  nearest: boolean;
  crop?: Bounds;
  placement?: Affine;
  jpeg: boolean;
  background: string;
  sidecars: boolean;
  reverse: boolean;
};
export type Result = {
  blob: Blob;
  extension: string;
  width?: number;
  height?: number;
  warnings: string[];
};
