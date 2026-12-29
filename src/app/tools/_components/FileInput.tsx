import {
  ArrowUpTrayIcon,
  DocumentTextIcon,
  XMarkIcon,
} from "@heroicons/react/20/solid";
import { useState } from "react";
import type { SavedResult } from "../_lib/history";
import { formatSize, type Source, sourceSize } from "../_lib/workspace";

type Props = {
  label: string;
  binaryLimit?: string;
  accept: string;
  multiple: boolean;
  removable: boolean;
  small: boolean;
  source: Source;
  recent: SavedResult[];
  change: (value: Source[]) => void;
  remove: () => void;
};

export function FileInput({
  label,
  binaryLimit,
  accept,
  multiple,
  removable,
  small,
  source,
  recent,
  change,
  remove,
}: Props) {
  const [drag, setDrag] = useState(false);
  const selected = typeof source !== "string";
  const filename = selected
    ? source instanceof ArrayBuffer
      ? "example.zip"
      : source.name
    : "";
  function choose(files: FileList | null) {
    setDrag(false);
    if (files?.length) change(Array.from(files));
  }
  return (
    <div className="min-w-0 space-y-2">
      {small && <p className="text-sm font-medium text-slate-700">{label}</p>}
      <div className="flex min-w-0 items-center gap-2">
        <label
          onDragOver={(event) => {
            event.preventDefault();
            setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(event) => {
            event.preventDefault();
            choose(event.dataTransfer.files);
          }}
          data-drag={drag}
          className={`flex min-w-0 grow cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3 text-center text-sm text-slate-600 transition hover:border-emerald-600 hover:bg-emerald-50 focus-within:ring-2 focus-within:ring-emerald-700 data-[drag=true]:border-emerald-700 data-[drag=true]:bg-emerald-50 ${small || selected ? "py-3" : "flex-col py-6"}`}
        >
          <input
            aria-label={`Choose ${label} file`}
            type="file"
            className="sr-only"
            multiple={multiple}
            accept={accept}
            onChange={(event) => {
              choose(event.target.files);
              event.target.value = "";
            }}
          />
          {selected ? (
            <>
              <DocumentTextIcon className="size-5 shrink-0 text-emerald-700" />
              <span
                className="truncate font-medium text-slate-800"
                title={filename}
              >
                {filename}
              </span>
              <span className="shrink-0 text-xs">
                {formatSize(sourceSize(source))}
              </span>
            </>
          ) : (
            <>
              <ArrowUpTrayIcon
                className={
                  small
                    ? "size-5 shrink-0 text-emerald-700"
                    : "size-6 text-emerald-700"
                }
              />
              <span>
                <span className="font-semibold text-emerald-800">
                  Choose {multiple ? "files" : "file"}
                </span>{" "}
                or drop {multiple ? "files" : "a file"} here
              </span>
              {!small && (
                <span className="text-xs text-slate-500">
                  {label} · Up to {binaryLimit ?? "12 MB"}
                </span>
              )}
            </>
          )}
        </label>
        {(selected || removable) && (
          <button
            type="button"
            className="btn btn-ghost btn-circle btn-sm shrink-0"
            aria-label={`Remove ${filename || label}`}
            onClick={remove}
          >
            <XMarkIcon className="size-4" />
          </button>
        )}
      </div>
      {source === "" && recent.length > 0 && (
        <select
          aria-label={`Choose ${label} from history`}
          className="select w-full text-slate-700"
          value=""
          onChange={(event) => {
            const entry = recent.find((row) => row.id === event.target.value);
            if (entry) change([entry.file]);
          }}
        >
          <option value="" disabled>
            Use a result from history ({recent.length})
          </option>
          {recent.map(({ id, file }) => (
            <option value={id} key={id}>
              {file.name} · {formatSize(file.size)} ·{" "}
              {new Date(file.lastModified).toLocaleString(undefined, {
                dateStyle: "short",
                timeStyle: "medium",
              })}
            </option>
          ))}
        </select>
      )}
      {!selected && !binaryLimit && accept !== ".zip" && (
        <textarea
          className={`textarea w-full resize-y p-3 font-mono leading-6 text-slate-700 placeholder:text-slate-500 ${small ? "h-20" : "h-40"}`}
          aria-label={`Paste ${label}`}
          autoComplete="off"
          autoCorrect="off"
          autoCapitalize="off"
          spellCheck={false}
          placeholder={`Or paste ${label === "KML or KMZ" ? "KML" : label} here…`}
          value={source}
          onChange={(event) => change([event.target.value])}
        />
      )}
    </div>
  );
}
