import type { Bounds, Header, Options, Preview, Result } from "./types.ts";
export type Job = {
  files: File[];
  options: Options;
  task: "example" | "open" | "export";
};
export type Details = { header: Header; bounds?: Bounds; problem?: string };
export type Response =
  | { files: File[]; details: Details[] }
  | { preview?: Preview; notice?: string }
  | { result: Result }
  | { error: string };
