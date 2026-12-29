"use client";

import {
  ArrowDownTrayIcon,
  ChevronDownIcon,
  ClockIcon,
  MapIcon,
  TrashIcon,
  XMarkIcon,
} from "@heroicons/react/20/solid";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { nextTools } from "../_lib/handoff";
import {
  type Change,
  type HistorySnapshot,
  maxHistoryBytes,
  maxResults,
  type SavedResult,
} from "../_lib/history";
import { formatSize, maxBytes } from "../_lib/workspace";
import { CopyButton, downloadBlob } from "./Actions";
import { useTransfer } from "./Transfer";

function ImagePreview({ file }: { file: File }) {
  const image = useRef<HTMLImageElement>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [file]);
  return (
    <img
      ref={image}
      alt="Saved result"
      className="mx-auto max-h-64 rounded-lg border border-slate-200 object-contain"
    />
  );
}

function TextPreview({ file }: { file: File }) {
  const [text, setText] = useState<string>();
  useEffect(() => {
    let active = true;
    file
      .slice(0, 6000)
      .text()
      .then(
        (value) => {
          if (active) setText(value);
        },
        () => {
          if (active)
            setText("Preview unavailable. Download the file to open it.");
        },
      );
    return () => {
      active = false;
    };
  }, [file]);
  return (
    <div>
      {file.size > 6000 && (
        <p className="mb-1 text-xs text-slate-600">First 6 KB</p>
      )}
      <pre
        // biome-ignore lint/a11y/noNoninteractiveTabindex: Text preview scrolls independently.
        tabIndex={0}
        className="max-h-44 overflow-auto rounded-lg border border-slate-200 bg-slate-50 p-3 font-mono text-xs whitespace-pre-wrap wrap-anywhere"
      >
        {text}
      </pre>
      {text && file.size <= 6000 && (
        <div className="mt-2">
          <CopyButton text={text} />
        </div>
      )}
    </div>
  );
}

function SavedFile({
  item,
  remove,
  close,
}: {
  item: SavedResult;
  remove: () => void;
  close: () => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [next, setNext] = useState("");
  const send = useTransfer();
  const { file } = item;
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  const canOpen = file.size <= maxBytes;
  const canPreview = !["zip", "tif", "tiff", "kmz"].includes(ext);
  const choices = nextTools(item).filter(
    (step) => step.slug !== "geojson-viewer",
  );
  const target = choices.find((step) => step.slug === next);
  const map = canOpen && ext === "geojson";
  const date = new Date(file.lastModified);
  return (
    <li className="space-y-2 border-b border-slate-200 py-4 last:border-0">
      <div className="flex items-start gap-2">
        <div className="min-w-0 grow">
          <h3
            className="wrap-anywhere font-semibold text-slate-900"
            title={file.name}
          >
            {file.name}
          </h3>
          <p className="text-xs leading-5 text-pretty text-slate-600">
            {item.tool}
            {item.example && " · Example"}{" "}
            <span className="whitespace-nowrap">· {formatSize(file.size)}</span>
          </p>
          <time
            dateTime={date.toISOString()}
            className="text-xs text-slate-500"
          >
            {date.toLocaleString(undefined, {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </time>
        </div>
        <button
          type="button"
          aria-label={`Remove ${file.name}`}
          className="btn btn-square btn-ghost btn-sm text-slate-600 hover:text-rose-800"
          onClick={() => setConfirm(!confirm)}
        >
          <TrashIcon className="size-4" />
        </button>
      </div>
      {confirm ? (
        <div className="flex flex-wrap items-center gap-2 rounded-xl bg-rose-50 p-2">
          <span className="mr-auto text-rose-900">Remove this result?</span>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => setConfirm(false)}
          >
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-sm border-rose-800 bg-rose-800 text-white"
            onClick={() => {
              remove();
              setConfirm(false);
            }}
          >
            Remove
          </button>
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-2">
          {map && (
            <button
              type="button"
              className="btn btn-sm btn-primary"
              onClick={() => {
                send("geojson-viewer", file, item);
                close();
              }}
            >
              <MapIcon className="size-4" /> View map
            </button>
          )}
          <button
            type="button"
            className="btn btn-sm border-slate-200 bg-white"
            onClick={() => downloadBlob(file, file.name)}
          >
            <ArrowDownTrayIcon className="size-4" /> Download
          </button>
          {(canPreview || !!choices.length) && (
            <button
              type="button"
              className="btn btn-sm btn-ghost text-emerald-800"
              aria-expanded={expanded}
              onClick={() => setExpanded(!expanded)}
            >
              {canPreview ? "Preview" : "Use again"}
              <ChevronDownIcon
                className={`size-4 ${expanded ? "rotate-180" : ""}`}
              />
            </button>
          )}
        </div>
      )}
      {expanded && !confirm && (
        <div className="space-y-3 pt-1">
          {choices.length > 0 && (
            <div className="flex items-end gap-2">
              <label className="min-w-0 grow text-xs font-medium text-slate-600">
                Use in another tool
                <select
                  className="select mt-1 w-full font-normal"
                  value={next}
                  onChange={(e) => setNext(e.target.value)}
                >
                  <option value="">Choose a tool</option>
                  {choices.map((step) => (
                    <option key={step.slug} value={step.slug}>
                      {step.name}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                className="btn btn-neutral"
                disabled={!target}
                onClick={() => {
                  if (target) {
                    send(target.slug, file, item);
                    close();
                  }
                }}
              >
                Open
              </button>
            </div>
          )}
          {canPreview &&
            (["png", "jpg", "jpeg"].includes(ext) ? (
              <ImagePreview file={file} />
            ) : (
              <TextPreview file={file} />
            ))}
          {!canOpen && (
            <p className="text-xs text-slate-600">
              This file is over 12 MB, so you can’t open it directly from
              History. Download a copy to use it elsewhere.
            </p>
          )}
        </div>
      )}
    </li>
  );
}

export default function HistoryDialog({
  state,
  dispatch,
  close,
}: {
  state: HistorySnapshot;
  dispatch: (change: Change) => Promise<void>;
  close: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [query, setQuery] = useState("");
  const [confirm, setConfirm] = useState<"clear" | "disable">();
  const [busy, setBusy] = useState(false);
  useLayoutEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  const { items, enabled, error } = state;
  const search = query.toLowerCase().trim();
  const matches = items.filter((item) =>
    `${item.file.name} ${item.tool}`.toLowerCase().includes(search),
  );
  const total = items.reduce((sum, item) => sum + item.file.size, 0);
  async function update(action: Change) {
    setBusy(true);
    await dispatch(action);
    setBusy(false);
    setConfirm(undefined);
    if (action.kind === "disable" || action.kind === "clear") setQuery("");
  }
  return (
    <dialog
      ref={dialog}
      aria-labelledby="history-heading"
      onCancel={close}
      className="m-auto max-h-[92dvh] w-[min(39rem,calc(100%-1.5rem))] max-w-none overflow-y-auto overscroll-contain rounded-2xl border border-slate-200 bg-white text-sm text-slate-700 shadow-2xl backdrop:bg-slate-950/40"
    >
      <div className="sticky top-0 z-10 flex items-center justify-between gap-2 border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
        <h2
          id="history-heading"
          className="flex items-center gap-2 font-display text-xl font-medium text-slate-900"
        >
          <ClockIcon className="size-5 text-emerald-700" />
          Result history
        </h2>
        <button
          type="button"
          aria-label="Close history"
          className="btn btn-ghost btn-square btn-sm"
          onClick={close}
        >
          <XMarkIcon className="size-5" />
        </button>
      </div>
      <div className="p-4 sm:p-6">
        <div className="space-y-2 rounded-xl border border-emerald-100 bg-emerald-50 p-3 text-sm leading-5 text-emerald-950">
          <label className="flex cursor-pointer items-center gap-2 font-semibold">
            <input
              type="checkbox"
              className="checkbox checkbox-sm"
              disabled={busy}
              checked={enabled}
              aria-describedby="storage-detail"
              onChange={() => {
                if (enabled) setConfirm("disable");
                else void update({ kind: "enable" });
              }}
            />
            Remember on this device
          </label>
          <p id="storage-detail">
            {enabled
              ? "This browser keeps your results after you leave the tools."
              : "Reloading the tab or leaving the tools clears your results. Turn this on to keep them in this browser."}{" "}
            Anyone using this browser profile can see saved data.
          </p>
        </div>
        <p className="my-3 text-xs leading-5 text-slate-600">
          Keeps up to {maxResults} results or {formatSize(maxHistoryBytes)}.
          Older results drop off first. Download important files before clearing
          browser data.
        </p>
        {error && (
          <p
            role="alert"
            className="mb-3 rounded-lg bg-amber-50 p-3 text-amber-950"
          >
            {error}
          </p>
        )}
        {confirm ? (
          <div className="mb-3 flex flex-wrap items-center gap-2 rounded-xl bg-rose-50 p-3">
            <p className="w-full text-rose-900">
              {confirm === "disable"
                ? "Turn off saving and delete all Mapperoni tool results from this browser?"
                : "Delete all results in this history?"}{" "}
              Your downloads will stay on your device.
            </p>
            <button
              type="button"
              disabled={busy}
              className="btn btn-sm btn-ghost"
              onClick={() => setConfirm(undefined)}
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={busy}
              className="btn btn-sm border-rose-800 bg-rose-800 text-white"
              onClick={() => update({ kind: confirm })}
            >
              {confirm === "disable" ? "Turn off and clear" : "Delete all"}
            </button>
          </div>
        ) : null}
        {items.length ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-medium text-slate-700">
                {items.length} {items.length === 1 ? "result" : "results"} ·{" "}
                {formatSize(total)}
              </span>
              <button
                type="button"
                className="btn btn-sm btn-ghost text-rose-800"
                disabled={busy || !!confirm}
                onClick={() => setConfirm("clear")}
              >
                Clear history
              </button>
            </div>
            {(items.length > 3 || query) && (
              <input
                type="search"
                className="input mt-2 w-full"
                aria-label="Search history"
                placeholder="Filter by filename or tool"
                autoComplete="off"
                spellCheck={false}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
              />
            )}
            <ul aria-label="Recent results">
              {matches.map((item) => (
                <SavedFile
                  key={item.id}
                  item={item}
                  close={close}
                  remove={() => update({ kind: "remove", id: item.id })}
                />
              ))}
            </ul>
            {!matches.length && (
              <p className="mt-4 text-slate-600">No matching results.</p>
            )}
          </>
        ) : (
          <div className="px-3 py-6 text-center">
            <h3 className="font-medium text-slate-900">No results yet</h3>
            <p className="mx-auto mt-2 max-w-sm leading-6">
              Your results will appear here when you convert a file, save a map
              or copy, save or download a calculation.
            </p>
          </div>
        )}
      </div>
    </dialog>
  );
}
