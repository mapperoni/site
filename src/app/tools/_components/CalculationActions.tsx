"use client";

import { CopyButton } from "./Actions";
import { useSaveCalculation } from "./History";

export function CalculationActions({
  text,
  label,
  compact = false,
  filename,
}: {
  text: string;
  label: string;
  compact?: boolean;
  filename?: string;
}) {
  const { save, control } = useSaveCalculation(text, filename);
  const copy = <CopyButton text={text} label={label} onCopied={save} />;
  if (compact) return copy;
  return (
    <div className="flex flex-wrap items-center gap-2">
      {copy}
      {control}
    </div>
  );
}
