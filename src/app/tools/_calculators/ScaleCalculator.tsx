import { useState } from "react";
import { CalculationActions } from "../_components/CalculationActions";
import {
  Choice,
  calculate,
  Field,
  Highlight,
  pairStyle,
  quantity,
  Rows,
  Workspace,
} from "./Controls";
import {
  groundUnits,
  metresPerUnit,
  paperUnits,
  type ScaleFields,
  solveScale,
} from "./scale";

const sample: ScaleFields = {
  find: "ground",
  paper: "4",
  paperUnit: "cm",
  ratio: "25000",
  ground: "1",
  groundUnit: "km",
};
const findOptions = {
  ground: "Ground distance",
  paper: "Printed distance",
  ratio: "Map scale",
};
const scales = [1000, 10000, 24000, 25000, 50000, 100000];

export function ScaleCalculator() {
  const [fields, setFields] = useState(sample);
  const { find, paper, paperUnit, ground, groundUnit, ratio } = fields;
  const { value, error } = calculate(() => solveScale(fields));

  function update(changes: Partial<ScaleFields>) {
    setFields({ ...fields, ...changes });
  }

  function switchMode(next: ScaleFields["find"]) {
    const current = value?.[find];
    update({
      find: next,
      ...(current
        ? {
            [find]: current.toLocaleString("en-US", {
              useGrouping: false,
              maximumSignificantDigits: 12,
            }),
          }
        : {}),
    });
  }

  const labels = value && {
    ratio: `1:${quantity(value.ratio, "")}`,
    ground: quantity(value.ground, groundUnit),
    paper: quantity(value.paper, paperUnit),
  };

  return (
    <Workspace
      title="Map measurements"
      output="Scale conversion"
      onExample={() => setFields({ ...sample, find })}
      error={error}
      controls={
        <>
          <Choice
            label="Calculate"
            value={find}
            change={switchMode}
            options={findOptions}
          />
          {find !== "ratio" && (
            <div>
              <Field
                label="Scale denominator"
                placeholder="25000 or 1:25,000"
                value={ratio}
                change={(ratio) => update({ ratio })}
              />
              <div className="mt-2 flex flex-wrap gap-1">
                {scales.map((n) => (
                  <button
                    key={n}
                    type="button"
                    className="btn btn-ghost btn-sm border-slate-200 aria-pressed:border-emerald-300 aria-pressed:bg-emerald-50 aria-pressed:text-emerald-900"
                    aria-pressed={value?.ratio === n}
                    onClick={() => update({ ratio: String(n) })}
                  >
                    1:{n.toLocaleString("en-US")}
                  </button>
                ))}
              </div>
            </div>
          )}
          <div className={find !== "paper" ? pairStyle : undefined}>
            {find !== "paper" && (
              <Field
                label="Printed distance"
                value={paper}
                change={(paper) => update({ paper })}
              />
            )}
            <Choice
              label="Print unit"
              options={paperUnits}
              value={paperUnit}
              change={(paperUnit) => update({ paperUnit })}
            />
          </div>
          <div className={find !== "ground" ? pairStyle : undefined}>
            {find !== "ground" && (
              <Field
                label="Ground distance"
                value={ground}
                change={(ground) => update({ ground })}
              />
            )}
            <Choice
              label="Ground unit"
              options={groundUnits}
              value={groundUnit}
              change={(groundUnit) => update({ groundUnit })}
            />
          </div>
        </>
      }
    >
      {value && labels && (
        <>
          <Highlight label={findOptions[find]} value={labels[find]} />
          <p>
            At <strong>{labels.ratio}</strong>, {labels.paper} on paper
            represents {labels.ground} on the ground.
          </p>
          <Rows
            items={[
              ["1 cm on paper", quantity(value.ratio * metresPerUnit.cm, "m")],
              ["1 in on paper", quantity(value.ratio / 12, "ft")],
              ["1 km on the ground", quantity(100000 / value.ratio, "cm")],
              ["1 mi on the ground", quantity(63360 / value.ratio, "in")],
            ]}
          />
          <p>
            Print at actual size. Scaling a map to fit a page changes its ratio.
          </p>
          <CalculationActions
            label="Copy result"
            text={`${labels.ratio} · ${labels.paper} on paper = ${labels.ground} on the ground`}
          />
        </>
      )}
    </Workspace>
  );
}
