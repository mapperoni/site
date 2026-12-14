import assert from "node:assert/strict";
import { test } from "node:test";
import {
  marginOfError,
  responseRate,
  sampleSize,
} from "../../src/app/tools/_surveys/stats.ts";

const plan = {
  confidence: "95",
  proportion: "50",
  population: "",
  margin: "5",
} as const;

test("sample sizes use two-sided confidence levels and round up after the finite population correction", () => {
  assert.equal(sampleSize({ ...plan, confidence: "90" }).responses, 271);
  assert.equal(sampleSize(plan).responses, 385);
  assert.equal(sampleSize({ ...plan, confidence: "99" }).responses, 664);
  assert.equal(sampleSize({ ...plan, population: "1,000" }).responses, 278);
  // Rounding 384.14588 up before applying the correction would return 100.
  assert.equal(sampleSize({ ...plan, population: "133" }).responses, 99);
  assert.equal(sampleSize({ ...plan, population: "1" }).responses, 1);
  assert.equal(sampleSize({ ...plan, proportion: "1 %" }).sparse, true);
});

test("the recommended sample meets its target margin while one fewer completion misses it", () => {
  for (const population of ["", "1,000"]) {
    const input = { ...plan, population };
    const n = sampleSize(input).responses;
    const interval = marginOfError({ ...input, responses: String(n) });
    assert.equal(interval.method, "normal");
    assert.ok(interval.low >= 45 && interval.high <= 55);
    assert.ok(marginOfError({ ...input, responses: String(n - 1) }).high > 55);
  }
});

test("the Wilson interval matches the NIST example for 2 successes out of 20", () => {
  const input = { ...plan, responses: "20", proportion: "10%" };
  const bounds = marginOfError(input);
  assert.equal(bounds.method, "wilson");
  assert.ok(Math.abs(bounds.low - 2.78665) < 0.00001);
  assert.ok(Math.abs(bounds.high - 30.1034) < 0.0001);
  const finite = marginOfError({ ...input, population: "40" });
  assert.ok(finite.low > bounds.low && finite.high < bounds.high);
});

test("unanimous answers retain uncertainty except when the entire population answered", () => {
  const input = { ...plan, responses: "100" };
  const none = marginOfError({ ...input, proportion: "0" });
  assert.equal(none.low, 0);
  assert.ok(none.high > 3 && none.high < 4);
  const all = marginOfError({ ...input, proportion: "100" });
  assert.equal(all.high, 100);
  assert.ok(all.low > 96 && all.low < 97);
  const census = marginOfError({ ...input, population: "100" });
  assert.equal(census.method, "census");
  assert.equal(census.low, 50);
  assert.equal(census.high, 50);
});

test("invitation forecasts round up using the original counts and handle zero responses", () => {
  const input = { invited: "800", completed: "180", target: "300" };
  assert.equal(responseRate(input).rate, 22.5);
  assert.equal(responseRate(input).invitations, BigInt(1334));
  assert.equal(responseRate({ ...input, target: "" }).invitations, null);
  const zero = responseRate({ ...input, completed: "0" });
  assert.equal(zero.rate, 0);
  assert.equal(zero.invitations, null);
  const exact = responseRate({ invited: "100", completed: "29", target: "29" });
  assert.equal(exact.invitations, BigInt(100));
});

test("impossible totals, invalid counts and planning percentages produce input errors", () => {
  for (const invalid of [
    "",
    "0",
    "-1",
    "1.5",
    "1,00",
    "1e2",
    "9007199254740992",
  ]) {
    assert.throws(
      () => marginOfError({ ...plan, responses: invalid }),
      /whole number/,
    );
  }
  for (const invalid of ["", "0", "100", "-.5", "105%", "Infinity"]) {
    assert.throws(() => sampleSize({ ...plan, margin: invalid }), /margin/);
    assert.throws(
      () => sampleSize({ ...plan, proportion: invalid }),
      /percentage/,
    );
  }
  assert.throws(
    () => marginOfError({ ...plan, population: "5", responses: "6" }),
    /exceed/,
  );
  assert.throws(
    () => responseRate({ invited: "5", completed: "6", target: "" }),
    /exceed/,
  );
  assert.throws(
    () => responseRate({ invited: "0", completed: "0", target: "" }),
    /eligible invitations/,
  );
});
