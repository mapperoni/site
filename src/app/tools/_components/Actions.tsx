"use client";

import {
  ArrowDownTrayIcon,
  CheckIcon,
  ClipboardDocumentIcon,
} from "@heroicons/react/20/solid";
import { useEffect, useRef, useState } from "react";

export function CopyButton({
  text,
  label = "Copy",
  onCopied,
}: {
  text: string;
  label?: string;
  onCopied?: () => void;
}) {
  const [status, setStatus] = useState<"copied" | "failed">();
  const reset = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(reset.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setStatus("copied");
      onCopied?.();
    } catch {
      setStatus("failed");
    }
    window.clearTimeout(reset.current);
    reset.current = window.setTimeout(() => setStatus(undefined), 2600);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className="btn btn-ghost border-slate-200 bg-white text-slate-700"
      aria-live="polite"
    >
      {status === "copied" ? (
        <CheckIcon className="size-4 text-emerald-700" />
      ) : (
        <ClipboardDocumentIcon className="size-4" />
      )}
      {status === "copied"
        ? "Copied"
        : status === "failed"
          ? "Clipboard blocked"
          : label}
    </button>
  );
}

const mimeTypes: Record<string, string> = {
  geojson: "application/geo+json",
  json: "application/json",
  kml: "application/vnd.google-earth.kml+xml",
  csv: "text/csv",
  gpx: "application/gpx+xml",
  zip: "application/zip",
};

export function downloadBlob(blob: Blob, filename: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

export function DownloadButton({
  text,
  filename,
  label,
  onDownload,
}: {
  text: string | Uint8Array<ArrayBuffer>;
  onDownload?: () => void;
  filename: string;
  label?: string;
}) {
  const extension = filename.split(".").at(-1) || "txt";
  function download() {
    const blob = new Blob([text], {
      type: mimeTypes[extension] || "text/plain;charset=utf-8",
    });
    downloadBlob(blob, filename);
    onDownload?.();
  }
  return (
    <button type="button" className="btn btn-primary" onClick={download}>
      <ArrowDownTrayIcon className="size-4" />
      {label ?? "Download"}
    </button>
  );
}
