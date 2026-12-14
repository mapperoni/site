import { readNumber } from "./geo.ts";

export const groundUnits = {
  km: "Kilometers",
  m: "Meters",
  mi: "Miles",
  ft: "Feet",
  nmi: "Nautical miles",
};
export const paperUnits = {
  cm: "Centimeters",
  mm: "Millimeters",
  in: "Inches",
};
export const metresPerUnit = {
  km: 1000,
  m: 1,
  mi: 1609.344,
  ft: 0.3048,
  nmi: 1852,
  cm: 0.01,
  mm: 0.001,
  in: 0.0254,
};

export type ScaleFields = {
  find: "ground" | "paper" | "ratio";
  ratio: string;
  paper: string;
  ground: string;
  paperUnit: keyof typeof paperUnits;
  groundUnit: keyof typeof groundUnits;
};

function positive(input: string, label: string) {
  const value = readNumber(input, label);
  if (value <= 0) throw new Error(`Use a positive value for ${label}.`);
  return value;
}

function scaleNumber(input: string) {
  const ratio = input.trim().replace(/^1\s*:\s*/, "");
  const digits = /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(ratio)
    ? ratio.replaceAll(",", "")
    : ratio;
  return positive(digits, "the scale denominator");
}

export function solveScale({
  find,
  ratio,
  paper,
  ground,
  paperUnit,
  groundUnit,
}: ScaleFields) {
  const printed = metresPerUnit[paperUnit];
  const actual = metresPerUnit[groundUnit];
  const paperMetres =
    find === "paper" ? 0 : positive(paper, "the printed distance") * printed;
  const groundMetres =
    find === "ground" ? 0 : positive(ground, "the ground distance") * actual;
  const denominator =
    find === "ratio" ? groundMetres / paperMetres : scaleNumber(ratio);
  if (!(denominator >= 1))
    throw new Error(
      "Use a scale of 1:1 or smaller. The ground distance must be at least as long as the printed distance.",
    );
  const map = find === "paper" ? groundMetres / denominator : paperMetres;
  const real = find === "ground" ? paperMetres * denominator : groundMetres;
  if (
    ![map / printed, real / actual, denominator].every(
      (n) => Number.isFinite(n) && n > 0,
    )
  ) {
    throw new Error(
      "These distances are outside the supported range. Check the units and scale.",
    );
  }
  return { ratio: denominator, paper: map / printed, ground: real / actual };
}
