"use client";

import { useSyncExternalStore } from "react";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

// The directory can suggest a second step. Only accept a tool that the
// current result already supports, and leave the choice editable.
export function useSuggestedTool(choices?: readonly { slug: string }[]) {
  const hash = useSyncExternalStore(
    subscribe,
    () => window.location.hash,
    () => "",
  );
  return choices?.find(({ slug }) => hash === `#next=${slug}`)?.slug ?? "";
}
