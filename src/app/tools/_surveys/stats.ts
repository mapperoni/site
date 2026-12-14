// Two-sided standard normal quantiles.
const zScores = {
  "90": 1.6448536269514722,
  "95": 1.959963984540054,
  "99": 2.5758293035489004,
};
export type Confidence = keyof typeof zScores;

type Survey = {
  confidence: Confidence;
  population: string;
  proportion: string;
};

function count(text: string, label: string, allowZero = false) {
  const raw = text.trim();
  const value = Number(raw.replaceAll(",", ""));
  if (
    !/^(?:\d+|\d{1,3}(?:,\d{3})+)$/.test(raw) ||
    !Number.isSafeInteger(value) ||
    (!allowZero && value === 0)
  ) {
    throw new Error(
      `Enter a whole number of at least ${allowZero ? 0 : 1} for ${label}.`,
    );
  }
  return value;
}

function percent(text: string, label: string, allowEndpoints = false) {
  const raw = text.trim().replace(/\s*%$/, "");
  const value = Number(raw);
  if (
    !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(raw) ||
    value > 100 ||
    (!allowEndpoints && (value === 0 || value === 100))
  ) {
    throw new Error(
      allowEndpoints
        ? `Enter ${label} from 0 to 100.`
        : `Enter ${label} greater than 0 and less than 100.`,
    );
  }
  return value;
}

function survey(input: Survey, observed = false) {
  const population = input.population.trim()
    ? count(input.population, "population size")
    : null;
  const proportion = observed
    ? percent(input.proportion, "an observed percentage", true)
    : percent(input.proportion, "an expected percentage");
  const confidence = input.confidence;
  if (!Object.hasOwn(zScores, confidence))
    throw new Error("Choose a confidence level.");
  return { population, proportion, confidence, z: zScores[confidence] };
}

// For simple random sampling without replacement, solve the margin equation
// for n and round up only after the finite population correction.
// https://online.stat.psu.edu/stat506/Lesson02
export function sampleSize(input: Survey & { margin: string }) {
  const settings = survey(input);
  const { population, proportion, z } = settings;
  const margin = percent(input.margin, "a target margin");
  const p = proportion / 100;
  const initial = (z ** 2 * p * (1 - p)) / (margin / 100) ** 2;
  const responses =
    population === null
      ? Math.ceil(initial)
      : Math.min(
          population,
          Math.ceil((population * initial) / (population - 1 + initial)),
        );
  if (!Number.isSafeInteger(responses)) {
    throw new Error("Choose a larger margin or enter a known population size.");
  }
  return {
    ...settings,
    margin,
    responses,
    sparse: responses !== population && sparseSample(responses, proportion),
  };
}

// The normal approximation needs at least ten observations on each side.
// https://online.stat.psu.edu/stat200/Lesson08
function sparseSample(n: number, percentage: number) {
  return n * Math.min(percentage, 100 - percentage) < 1000;
}

export function marginOfError(input: Survey & { responses: string }) {
  const settings = survey(input, true);
  const { population, proportion, z } = settings;
  const responses = count(input.responses, "completed responses");
  if (population !== null && responses > population) {
    throw new Error("Completed responses cannot exceed the population size.");
  }

  const sample = { ...settings, responses };
  if (responses === population) {
    return {
      ...sample,
      method: "census" as const,
      low: proportion,
      high: proportion,
    };
  }

  const correction =
    population === null ? 1 : (population - responses) / (population - 1);
  const p = proportion / 100;
  const t = (z ** 2 * correction) / responses;
  if (sparseSample(responses, proportion)) {
    // The Wilson score interval avoids false zero width at 0% and 100%.
    // https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm
    // Effective sample size for a finite population: https://arxiv.org/abs/2109.12464
    const center = (p + t / 2) / (1 + t);
    const half = Math.sqrt(t * (p * (1 - p) + t / 4)) / (1 + t);
    return {
      ...sample,
      method: "wilson" as const,
      low: p === 0 ? 0 : (center - half) * 100,
      high: p === 1 ? 100 : (center + half) * 100,
    };
  }
  const margin = 100 * Math.sqrt(t * p * (1 - p));
  return {
    ...sample,
    method: "normal" as const,
    low: proportion - margin,
    high: proportion + margin,
  };
}

export function responseRate(input: {
  invited: string;
  completed: string;
  target: string;
}) {
  const invited = count(input.invited, "eligible invitations");
  const completed = count(input.completed, "completed surveys", true);
  if (completed > invited)
    throw new Error("Completed surveys cannot exceed eligible invitations.");
  const target = input.target.trim()
    ? count(input.target, "target completions")
    : null;

  // Round up the exact ratio. Dividing by a rounded rate can change the
  // invitation count even for everyday values like 29 completions in 100.
  const invitations =
    target === null || completed === 0
      ? null
      : (BigInt(target) * BigInt(invited) + BigInt(completed - 1)) /
        BigInt(completed);
  return {
    invited,
    completed,
    rate: (100 * completed) / invited,
    target,
    invitations,
  };
}
