"use client";

import { useState } from "react";
import {
  Choice,
  calculate,
  Field,
  Highlight,
  Rows,
  Workspace,
} from "../_calculators/Controls";
import { CalculationActions } from "../_components/CalculationActions";
import {
  type Confidence,
  marginOfError,
  responseRate,
  sampleSize,
} from "./stats";

const levels = { "90": "90%", "95": "95%", "99": "99%" } satisfies Record<
  Confidence,
  string
>;
const method = "border-t border-slate-100 pt-4 leading-relaxed";
const summary = "cursor-pointer font-medium text-emerald-800";
const link = "text-emerald-800 underline underline-offset-2";

function count(value: number | bigint) {
  return value.toLocaleString("en-US");
}

function decimal(value: number) {
  return value !== 0 && Math.abs(value) < 0.01
    ? Number(value.toPrecision(2)).toString()
    : value.toLocaleString("en-US", { maximumFractionDigits: 2 });
}

function percentage(value: number) {
  return value < 100 && value > 99.99 ? ">99.99%" : `${decimal(value)}%`;
}

function sampling(population: number | null) {
  return population === null
    ? "Assumes a simple random sample from a large population."
    : `Assumes a simple random sample without replacement from ${count(population)} people.`;
}

function SurveyFields({
  input,
  change,
  observed = false,
}: {
  input: { confidence: Confidence; proportion: string; population: string };
  change: (update: Partial<typeof input>) => void;
  observed?: boolean;
}) {
  return (
    <>
      <Field
        label={observed ? "Observed percentage (%)" : "Expected proportion (%)"}
        value={input.proportion}
        change={(proportion) => change({ proportion })}
      />
      <Choice
        label="Confidence level"
        value={input.confidence}
        options={levels}
        change={(confidence) => change({ confidence })}
      />
      <Field
        mode="numeric"
        label="Population size (optional)"
        placeholder="Large or unknown"
        value={input.population}
        change={(population) => change({ population })}
      />
      <p>
        {observed
          ? "Count only people who answered this question. Enter the percentage of those people who chose the answer you’re interested in."
          : "Use 50% if you’re unsure how people will answer. It gives the largest sample size."}
      </p>
    </>
  );
}

const plan = {
  confidence: "95" as Confidence,
  proportion: "50",
  margin: "5",
  population: "",
};

function SampleSize() {
  const [input, setInput] = useState(plan);
  const { value, error } = calculate(() => sampleSize(input));
  const caveat = value?.sparse
    ? "You may get very few responses for one of the options. Consider a larger sample."
    : "";
  return (
    <Workspace
      title="Survey plan"
      output="Sample size"
      onExample={() => setInput(plan)}
      error={error}
      controls={
        <>
          <Field
            label="Target margin of error (percentage points)"
            value={input.margin}
            change={(margin) => setInput({ ...input, margin })}
          />
          <SurveyFields
            input={input}
            change={(update) => setInput({ ...input, ...update })}
          />
        </>
      }
    >
      {value && (
        <>
          <Highlight
            label="Completed responses needed"
            value={count(value.responses)}
          >
            <CalculationActions
              label="Copy result"
              text={`Aim for ${count(value.responses)} completed responses at ${value.confidence}% confidence, with an expected share of ${percentage(value.proportion)} and a margin of ±${decimal(value.margin)} percentage points. ${sampling(value.population)} ${caveat}`.trim()}
            />
          </Highlight>
          {value.population === value.responses ? (
            <p>You’ll need to hear from everyone in this group.</p>
          ) : (
            <p>{sampling(value.population)}</p>
          )}
          {caveat && (
            <p className="rounded-lg bg-amber-50 p-3 text-amber-900">
              {caveat}
            </p>
          )}
          <div>
            <h3 className="mb-3 font-medium text-slate-900">
              Compare confidence levels
            </h3>
            <Rows
              items={(Object.keys(levels) as Confidence[]).map((confidence) => {
                const result = calculate(() =>
                  sampleSize({ ...input, confidence }),
                ).value;
                return [
                  `${confidence}% confidence`,
                  result ? count(result.responses) : "Too large to estimate",
                ];
              })}
            />
          </div>
          <details className={method}>
            <summary className={summary}>How sample size is calculated</summary>
            <p className="mt-2">
              Start with n₀ = z² × p(1 − p) / e². Here p is the expected share
              and e is the target margin, both written as fractions. At{" "}
              {value.confidence}% confidence, z is about{" "}
              {Number(value.z.toFixed(3))}.
            </p>
            <p className="mt-2">
              For a known population N, use N × n₀ / (N − 1 + n₀). Round the
              final number up to a whole response. See{" "}
              <a
                className={link}
                href="https://online.stat.psu.edu/stat506/Lesson02"
                rel="noreferrer"
              >
                Penn State’s sampling guide
              </a>
              .
            </p>
          </details>
        </>
      )}
    </Workspace>
  );
}

const poll = {
  confidence: "95" as Confidence,
  responses: "400",
  proportion: "58",
  population: "",
};

function MarginResult({ value }: { value: ReturnType<typeof marginOfError> }) {
  const { confidence, proportion, responses, population, low, high } = value;
  const census = value.method === "census";
  const wilson = value.method === "wilson";
  const interval = `${percentage(low)} to ${percentage(high)}`;
  const margin = `±${decimal(high - proportion)} percentage points`;
  const note = census
    ? "Everyone in the population answered. There is no sampling error, though measurement errors can still affect the result."
    : sampling(population);
  const result = census
    ? `All ${count(responses)} people answered. The observed share is ${percentage(proportion)}.`
    : `Among ${count(responses)} respondents, the observed share is ${percentage(proportion)}. The approximate ${confidence}% ${wilson ? "Wilson " : ""}confidence interval is ${interval}${wilson ? "" : ` (${margin})`}.`;

  return (
    <>
      <Highlight
        label={wilson ? `${confidence}% Wilson interval` : "Margin of error"}
        value={wilson ? interval : margin}
      >
        <CalculationActions text={`${result} ${note}`} label="Copy result" />
      </Highlight>
      <Rows
        items={[
          ["Observed share", percentage(proportion)],
          ["Completed responses", count(responses)],
          ...(census || wilson
            ? []
            : [
                [`${confidence}% confidence interval`, interval] as [
                  string,
                  string,
                ],
              ]),
        ]}
      />
      <p>{note}</p>
      {wilson && (
        <p>
          Fewer than 10 people chose this answer or fewer than 10 chose
          something else. For small counts like these, the calculator uses a
          Wilson interval. It works even when everyone gave the same answer.
        </p>
      )}
      {!census && (
        <details className={method}>
          <summary className={summary}>How the interval is calculated</summary>
          {wilson ? (
            <p className="mt-2">
              The{" "}
              <a
                className={link}
                href="https://www.itl.nist.gov/div898/handbook/prc/section2/prc241.htm"
                rel="noreferrer"
              >
                Wilson score method
              </a>{" "}
              uses the observed share p, sample size n and z ≈{" "}
              {Number(value.z.toFixed(3))}. Set t = z² / n. The bounds are (p +
              t/2 ± √(t × (p(1 − p) + t/4))) / (1 + t).
            </p>
          ) : (
            <p className="mt-2">
              For a sample of n people and a share p written as a fraction, the{" "}
              <a
                className={link}
                href="https://online.stat.psu.edu/stat200/Lesson08"
                rel="noreferrer"
              >
                normal approximation
              </a>{" "}
              gives a margin of z × √(p(1 − p) / n). Here z ≈{" "}
              {Number(value.z.toFixed(3))}.
            </p>
          )}
          {population !== null && (
            <p className="mt-2">
              For a known population N, multiply{" "}
              {wilson ? "t" : "the variance inside the square root"} by (N − n)
              / (N − 1) before calculating the bounds.
              {wilson && (
                <>
                  {" "}
                  See{" "}
                  <a
                    className={link}
                    href="https://arxiv.org/abs/2109.12464"
                    rel="noreferrer"
                  >
                    O’Neill’s finite population correction
                  </a>
                  .
                </>
              )}
            </p>
          )}
        </details>
      )}
    </>
  );
}

function MarginOfError() {
  const [input, setInput] = useState(poll);
  const { value, error } = calculate(() => marginOfError(input));
  return (
    <Workspace
      title="Survey results"
      output="Sampling uncertainty"
      onExample={() => setInput(poll)}
      error={error}
      controls={
        <>
          <Field
            mode="numeric"
            label="Completed responses"
            value={input.responses}
            change={(responses) => setInput({ ...input, responses })}
          />
          <SurveyFields
            observed
            input={input}
            change={(update) => setInput({ ...input, ...update })}
          />
        </>
      }
    >
      {value && <MarginResult value={value} />}
    </Workspace>
  );
}

const outreach = { invited: "800", completed: "180", target: "300" };

function ResponseRate() {
  const [input, setInput] = useState(outreach);
  const { value, error } = calculate(() => responseRate(input));
  const forecast = value?.target
    ? value.invitations === null
      ? "You need at least one completed survey to estimate how many people to invite."
      : `At this rate, invite ${count(value.invitations)} people to get about ${count(value.target)} completed surveys.`
    : "";
  return (
    <Workspace
      title="Survey outreach"
      output="Response rate"
      onExample={() => setInput(outreach)}
      error={error}
      controls={
        <>
          <Field
            mode="numeric"
            label="Eligible invitations"
            value={input.invited}
            change={(invited) => setInput({ ...input, invited })}
          />
          <Field
            mode="numeric"
            label="Completed surveys"
            value={input.completed}
            change={(completed) => setInput({ ...input, completed })}
          />
          <Field
            mode="numeric"
            label="Responses you want (optional)"
            placeholder="For a future survey"
            value={input.target}
            change={(target) => setInput({ ...input, target })}
          />
          <p>
            Count each eligible person once, even if you sent reminders. Leave
            partial responses out of the completion count.
          </p>
        </>
      }
    >
      {value && (
        <>
          <Highlight
            label="Share of invitees who finished"
            value={percentage(value.rate)}
          >
            <CalculationActions
              label="Copy result"
              text={`${count(value.completed)} of ${count(value.invited)} eligible invitees completed the survey (${percentage(value.rate)}). ${forecast}`.trim()}
            />
          </Highlight>
          <Rows
            items={[
              ["Completed surveys", count(value.completed)],
              [
                "Didn’t finish or respond",
                count(value.invited - value.completed),
              ],
            ]}
          />
          {forecast && (
            <p className="wrap-anywhere rounded-xl bg-slate-50 p-4 leading-relaxed text-slate-800">
              {forecast}
            </p>
          )}
          <details className={method}>
            <summary className={summary}>How the rate is calculated</summary>
            <p className="mt-2">
              Divide the number of completed surveys by the number of people you
              invited. Multiply by 100 to get a percentage. To plan your next
              survey, divide your target by the original fraction and round up.
            </p>
            <p className="mt-2">
              This simple rate assumes everyone’s eligibility is known. For more
              complex samples, see{" "}
              <a
                className={link}
                href="https://aapor.org/response-rates/"
                rel="noreferrer"
              >
                AAPOR’s response rate guidance
              </a>
              .
            </p>
          </details>
        </>
      )}
    </Workspace>
  );
}

export default function SurveyTool({ slug }: { slug: string }) {
  switch (slug) {
    case "sample-size-calculator":
      return <SampleSize />;
    case "margin-of-error-calculator":
      return <MarginOfError />;
    case "survey-response-rate-calculator":
      return <ResponseRate />;
    default:
      throw new Error("Unknown survey calculator");
  }
}
